import React, { useMemo, useState } from 'react';
import {
  Archive,
  ArrowLeft,
  CalendarRange,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FileDown,
  FileSpreadsheet,
  FileText,
  Filter,
  FolderArchive,
  Layers,
  List,
  RotateCcw,
  Search,
  Trash2,
  User,
  Users,
  XCircle,
} from 'lucide-react';
import { SAPProgressCard } from '../../../components/charts/SAPProgressCard';
import { Badge } from '../../../components/common/Badge';
import { EmptyState } from '../../../components/common/EmptyState';
import { DeleteConfirmDialog } from '../../../components/dialogs/DeleteConfirmDialog';
import { DocumentPreviewModal } from '../../../components/dialogs/DocumentPreviewModal';
import { SubmissionDetailModal } from '../../../components/dialogs/SubmissionDetailModal';
import { SEMESTER_TRACKING_POLICY } from '../../../config/sapPointsConfig';
import { useAppContext } from '../../../context/AppContext';
import { SAP_CATEGORIES } from '../../../data/sapCategories';
import { documentService } from '../../../services/documentService';
import { exportService } from '../../../services/exportService';
import { sapService } from '../../../services/sapService';
import { submissionService } from '../../../services/submissionService';
import type { OfficialSAPCategoryId } from '../../../types/sap';
import type {
  FilterConfiguration,
  StudentSubmission,
  SubmissionAttachment,
  VerificationStatus,
} from '../../../types/submission';
import { doesSubmissionBelongToStudent } from '../../../utils/calculations';
import { formatDate } from '../../../utils/formatters';

interface CoordinatorStudentDetailsPageProps {
  selectedStudentId: string | null;
  onSelectStudentId: (studentId: string | null) => void;
  initialStatusFilter?: VerificationStatus | 'all';
}

type ManagementViewMode = 'table' | 'events' | 'individual';

const DEFAULT_FILTERS: FilterConfiguration = {
  searchQuery: '',
  officialCategoryId: 'all',
  specificActivityType: 'all',
  eventName: '',
  studentName: '',
  registerNumber: '',
  semester: 'all',
  year: 'all',
  achievementPrize: 'all',
  verificationStatus: 'all',
  submittedFrom: '',
  submittedTo: '',
  sortBy: 'submitted-desc',
};

const KNOWN_ACTIVITY_TYPES = [
  'Paper Presentation',
  'Project Presentation',
  'Hackathon',
  'Contest',
  'Techno Managerial Events',
  'Non-formal Course',
  '1-Credit Course',
  'Certification Course',
  'In-Plant Training',
  'Internship',
  'SCI Indexed Journal',
  'Web of Science / Scopus Journal / Conference',
  'Other Journal / Conference',
  'Patent',
  'Copyright',
  'GATE / CAT / GRE',
  'Government Examinations',
  'Placement',
  'Entrepreneurship',
  'Sports & Games',
  'Club / Society Membership',
  'Social Activity (NSS/NCC)',
  'Leadership / Organizing',
];

export const CoordinatorStudentDetailsPage: React.FC<CoordinatorStudentDetailsPageProps> = ({
  selectedStudentId,
  onSelectStudentId,
  initialStatusFilter = 'all',
}) => {
  const { session, students, submissions, deleteSubmission, pushToast } = useAppContext();

  const [viewMode, setViewMode] = useState<ManagementViewMode>(
    selectedStudentId ? 'individual' : 'table'
  );
  const [filters, setFilters] = useState<FilterConfiguration>({
    ...DEFAULT_FILTERS,
    verificationStatus: initialStatusFilter,
  });
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(true);
  const [activeStudentId, setActiveStudentId] = useState<string>(
    selectedStudentId || students[0]?.id || ''
  );

  const [detailSubmission, setDetailSubmission] = useState<StudentSubmission | null>(null);
  const [previewState, setPreviewState] = useState<{
    attachment: SubmissionAttachment;
    submissionId?: string;
  } | null>(null);
  const [pendingDelete, setPendingDelete] = useState<StudentSubmission | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [zipActionLabel, setZipActionLabel] = useState<string | null>(null);

  React.useEffect(() => {
    if (selectedStudentId) {
      setActiveStudentId(selectedStudentId);
      setViewMode('individual');
    } else {
      setFilters((prev) => ({ ...prev, verificationStatus: initialStatusFilter }));
    }
  }, [selectedStudentId, initialStatusFilter]);

  React.useEffect(() => {
    if (!activeStudentId && students.length > 0) {
      setActiveStudentId(students[0].id);
    }
  }, [activeStudentId, students]);

  const activityTypeOptions = useMemo(() => {
    const set = new Set<string>(KNOWN_ACTIVITY_TYPES);
    for (const s of submissions) {
      if (s.specificActivityType) set.add(s.specificActivityType);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [submissions]);

  const distinctEventNames = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of submissions) {
      const key = s.activityTitle.trim().toLowerCase();
      if (key && !map.has(key)) {
        map.set(key, s.activityTitle.trim());
      }
    }
    return Array.from(map.values()).sort((a, b) => a.localeCompare(b));
  }, [submissions]);

  const filteredSubmissions = useMemo(
    () => submissionService.filterSubmissions(submissions, filters),
    [submissions, filters]
  );

  // Requirement F: Event-Wise Grouping of filtered submissions
  const eventGroups = useMemo(() => {
    const groups = new Map<
      string,
      {
        key: string;
        eventName: string;
        submissions: StudentSubmission[];
        approvedCount: number;
        pendingCount: number;
        categories: Set<string>;
      }
    >();

    for (const sub of filteredSubmissions) {
      const normKey = sub.activityTitle.trim().toLowerCase();
      let group = groups.get(normKey);
      if (!group) {
        group = {
          key: normKey,
          eventName: sub.activityTitle.trim(),
          submissions: [],
          approvedCount: 0,
          pendingCount: 0,
          categories: new Set<string>(),
        };
        groups.set(normKey, group);
      }
      group.submissions.push(sub);
      if (sub.verificationStatus === 'approved') group.approvedCount++;
      if (sub.verificationStatus === 'pending') group.pendingCount++;
      group.categories.add(sub.specificActivityType);
    }

    return Array.from(groups.values()).sort(
      (a, b) => b.submissions.length - a.submissions.length || a.eventName.localeCompare(b.eventName)
    );
  }, [filteredSubmissions]);

  const activeStudent = useMemo(
    () => students.find((s) => s.id === activeStudentId) ?? students[0],
    [students, activeStudentId]
  );

  const activeStudentSubmissions = useMemo(() => {
    if (!activeStudent) return [];
    return submissions
      .filter((s) => doesSubmissionBelongToStudent(s, activeStudent))
      .sort((a, b) => (b.submittedAt ?? '').localeCompare(a.submittedAt ?? ''));
  }, [submissions, activeStudent]);

  const activeStudentSummary = useMemo(
    () =>
      activeStudent
        ? sapService.calculateStudentSummary(activeStudent.id, submissions, {
            registerNumber: activeStudent.registerNumber,
            email: activeStudent.email,
          })
        : null,
    [activeStudent, submissions]
  );

  const getCategoryShort = (catId: string) =>
    SAP_CATEGORIES.find((c) => c.id === catId)?.shortName ?? catId;

  const getExportScope = () => {
    if (viewMode === 'individual' && activeStudent) {
      return {
        records: activeStudentSubmissions,
        prefix: `SAP_${activeStudent.registerNumber}_${activeStudent.name.replace(/\s+/g, '_')}`,
      };
    }
    return {
      records: filteredSubmissions,
      prefix: 'SAP_CSE_Filtered_Submissions',
    };
  };

  // Requirement E.1: Export filtered records to Excel
  const handleExcelExport = () => {
    const { records, prefix } = getExportScope();
    exportService.exportSubmissionsToExcel(records, prefix);
    pushToast({
      tone: 'success',
      title: 'Excel (.xlsx) exported',
      detail: `Exported ${records.length} matching submission records.`,
    });
  };

  // Requirement E.2: Export filtered records to CSV
  const handleCsvExport = () => {
    const { records, prefix } = getExportScope();
    exportService.exportSubmissionsToCsv(records, prefix);
    pushToast({
      tone: 'success',
      title: 'CSV (.csv) exported',
      detail: `Exported ${records.length} matching submission records.`,
    });
  };

  // Requirement E.4 / E.5 / E.6: Download documents ZIP (filtered, event, category, or student)
  const handleFilteredZipDownload = async () => {
    const { records, prefix } = getExportScope();
    setZipActionLabel('filtered');
    try {
      const { fileCount } = await exportService.exportDocumentsAsZip(
        records,
        `${prefix}_Documents`,
        session?.idToken,
        session?.user.role
      );
      pushToast({
        tone: 'success',
        title: 'ZIP archive downloaded',
        detail: `Bundled ${fileCount} supporting files across ${records.length} records.`,
      });
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'ZIP export failed',
        detail: err instanceof Error ? err.message : 'Unable to package Drive documents.',
      });
    } finally {
      setZipActionLabel(null);
    }
  };

  const handleEventZipDownload = async (eventName: string, records?: StudentSubmission[]) => {
    const target = records ?? filteredSubmissions;
    setZipActionLabel(`event:${eventName}`);
    try {
      const { fileCount } = await exportService.exportEventCertificatesAsZip(
        target,
        eventName,
        session?.idToken,
        session?.user.role
      );
      pushToast({
        tone: 'success',
        title: 'Event certificates downloaded',
        detail: `Bundled ${fileCount} files for "${eventName}".`,
      });
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Event ZIP export failed',
        detail: err instanceof Error ? err.message : 'Unable to package event certificates.',
      });
    } finally {
      setZipActionLabel(null);
    }
  };

  const handleCategoryZipDownload = async (categoryId: OfficialSAPCategoryId) => {
    setZipActionLabel(`cat:${categoryId}`);
    try {
      const { fileCount } = await exportService.exportCategoryDocumentsAsZip(
        submissions,
        categoryId,
        session?.idToken,
        session?.user.role
      );
      const catName = getCategoryShort(categoryId);
      pushToast({
        tone: 'success',
        title: 'Category documents downloaded',
        detail: `Bundled ${fileCount} supporting files for ${catName}.`,
      });
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Category ZIP export failed',
        detail: err instanceof Error ? err.message : 'Unable to package category documents.',
      });
    } finally {
      setZipActionLabel(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    setIsDeleting(true);
    try {
      await deleteSubmission(pendingDelete.id);
      if (detailSubmission?.id === pendingDelete.id) {
        setDetailSubmission(null);
      }
      pushToast({
        tone: 'info',
        title: 'Submission deleted',
        detail: `Removed "${pendingDelete.activityTitle}" and recalculated ${pendingDelete.studentName}'s SAP points.`,
      });
      setPendingDelete(null);
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Delete failed',
        detail: err instanceof Error ? err.message : 'Unable to remove submission.',
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const clearAllFilters = () => {
    setFilters(DEFAULT_FILTERS);
  };

  return (
    <div className="space-y-5">
      {/* Top View Mode Switcher & Working Download/Export Bar */}
      <section className="flex flex-col gap-3 rounded-xl border border-[#CFE0DD] bg-[#FFFFFF] p-4 lg:flex-row lg:items-center lg:justify-between lg:px-5">
        <div className="inline-flex flex-wrap rounded-lg border border-[#CFE0DD] bg-[#F4F7F6] p-1">
          <button
            type="button"
            onClick={() => {
              setViewMode('table');
              onSelectStudentId(null);
            }}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
              viewMode === 'table'
                ? 'bg-[#FFFFFF] text-[#0F766E] shadow-xs'
                : 'text-[#5A7270] hover:text-[#132625]'
            }`}
          >
            <List className="h-3.5 w-3.5" />
            Table View ({filteredSubmissions.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setViewMode('events');
              onSelectStudentId(null);
            }}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
              viewMode === 'events'
                ? 'bg-[#FFFFFF] text-[#0F766E] shadow-xs'
                : 'text-[#5A7270] hover:text-[#132625]'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            Event-Wise ({eventGroups.length})
          </button>
          <button
            type="button"
            onClick={() => setViewMode('individual')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
              viewMode === 'individual'
                ? 'bg-[#FFFFFF] text-[#0F766E] shadow-xs'
                : 'text-[#5A7270] hover:text-[#132625]'
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            Individual Student
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExcelExport}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#CFE0DD] bg-[#FFFFFF] px-3 py-2 text-xs font-medium text-[#132625] hover:bg-[#F4F7F6]"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-[#0F766E]" />
            Export Excel (.xlsx)
          </button>
          <button
            type="button"
            onClick={handleCsvExport}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#CFE0DD] bg-[#FFFFFF] px-3 py-2 text-xs font-medium text-[#132625] hover:bg-[#F4F7F6]"
          >
            <FileDown className="h-3.5 w-3.5 text-[#0F766E]" />
            Export CSV (.csv)
          </button>

          {viewMode !== 'individual' && filters.officialCategoryId !== 'all' && (
            <button
              type="button"
              disabled={zipActionLabel !== null}
              onClick={() =>
                void handleCategoryZipDownload(
                  filters.officialCategoryId as OfficialSAPCategoryId
                )
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#99DFD6] bg-[#E6F5F3] px-3 py-2 text-xs font-semibold text-[#0F766E] hover:bg-[#D2ECE8] disabled:opacity-60"
            >
              <FolderArchive className="h-3.5 w-3.5" />
              {zipActionLabel === `cat:${filters.officialCategoryId}`
                ? 'Bundling Category...'
                : `Category Docs ZIP`}
            </button>
          )}

          {viewMode !== 'individual' && filters.eventName.trim().length > 0 && (
            <button
              type="button"
              disabled={zipActionLabel !== null}
              onClick={() =>
                void handleEventZipDownload(filters.eventName.trim(), filteredSubmissions)
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#A7DFB9] bg-[#EAF7EE] px-3 py-2 text-xs font-semibold text-[#15803D] hover:bg-[#D2F0DC] disabled:opacity-60"
            >
              <Archive className="h-3.5 w-3.5" />
              {zipActionLabel?.startsWith('event:')
                ? 'Packaging Event...'
                : 'Event Certs ZIP'}
            </button>
          )}

          <button
            type="button"
            disabled={zipActionLabel !== null}
            onClick={() => void handleFilteredZipDownload()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F766E] px-3.5 py-2 text-xs font-medium text-[#FFFFFF] hover:bg-[#115E59] disabled:opacity-60"
          >
            <Archive className="h-3.5 w-3.5" />
            {zipActionLabel === 'filtered' ? 'Packaging ZIP...' : 'Download Docs ZIP'}
          </button>
        </div>
      </section>

      {viewMode !== 'individual' ? (
        <>
          {/* Requirement D: Combined Multi-Criteria Filter Panel (All 10 Filters) */}
          <section className="rounded-xl border border-[#CFE0DD] bg-[#FFFFFF] p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative min-w-[240px] flex-1">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#5A7270]" />
                <input
                  type="text"
                  value={filters.searchQuery}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, searchQuery: e.target.value }))
                  }
                  placeholder="Quick search across submission ID, student, roll no, event, prize, or remarks..."
                  className="w-full rounded-lg border border-[#CFE0DD] bg-[#F4F7F6]/65 py-2 pl-9 pr-3 text-xs text-[#132625] placeholder:text-[#849B99] focus:border-[#0F766E] focus:bg-[#FFFFFF] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="forest" className="tabular-nums">
                  {filteredSubmissions.length} matching{' '}
                  {filteredSubmissions.length === 1 ? 'record' : 'records'}
                </Badge>
                <button
                  type="button"
                  onClick={() => setShowAdvancedFilters((s) => !s)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#CFE0DD] bg-[#F4F7F6] px-3 py-2 text-xs font-medium text-[#132625] hover:bg-[#E6F0EE]"
                >
                  <Filter className="h-3.5 w-3.5 text-[#0F766E]" />
                  {showAdvancedFilters ? 'Hide Combined Filters' : 'Show Combined Filters'}
                </button>
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#CFE0DD] bg-[#FFFFFF] px-2.5 py-2 text-xs font-medium text-[#5A7270] hover:text-[#132625]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Clear All
                </button>
              </div>
            </div>

            {showAdvancedFilters && (
              <div className="mt-4 grid grid-cols-1 gap-3 border-t border-[#CFE0DD] pt-4 sm:grid-cols-2 lg:grid-cols-4">
                {/* 1. SAP Category */}
                <div>
                  <label className="block text-[11px] font-medium text-[#5A7270]">
                    1. SAP Category
                  </label>
                  <select
                    value={filters.officialCategoryId}
                    onChange={(e) =>
                      setFilters((prev) => ({
                        ...prev,
                        officialCategoryId: e.target.value as OfficialSAPCategoryId | 'all',
                      }))
                    }
                    className="mt-1 w-full rounded-lg border border-[#CFE0DD] bg-[#FFFFFF] px-2.5 py-1.5 text-xs text-[#132625] focus:border-[#0F766E] focus:outline-none"
                  >
                    <option value="all">All 8 Official Categories</option>
                    {SAP_CATEGORIES.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        Sl. {cat.slNo} — {cat.shortName}
                      </option>
                    ))}
                  </select>
                </div>

                {/* 2. Specific Activity Type */}
                <div>
                  <label className="block text-[11px] font-medium text-[#5A7270]">
                    2. Specific Activity Type
                  </label>
                  <select
                    value={filters.specificActivityType}
                    onChange={(e) =>
                      setFilters((prev) => ({
                        ...prev,
                        specificActivityType: e.target.value,
                      }))
                    }
                    className="mt-1 w-full rounded-lg border border-[#CFE0DD] bg-[#FFFFFF] px-2.5 py-1.5 text-xs text-[#132625] focus:border-[#0F766E] focus:outline-none"
                  >
                    <option value="all">All Activity Types</option>
                    {activityTypeOptions.map((typeOpt) => (
                      <option key={typeOpt} value={typeOpt}>
                        {typeOpt}
                      </option>
                    ))}
                  </select>
                </div>

                {/* 3. Event Name (with datalist of existing event names) */}
                <div>
                  <label className="block text-[11px] font-medium text-[#5A7270]">
                    3. Event Name
                  </label>
                  <input
                    type="text"
                    list="sap-event-names"
                    value={filters.eventName}
                    onChange={(e) =>
                      setFilters((prev) => ({ ...prev, eventName: e.target.value }))
                    }
                    placeholder="e.g. National Technical Symposium"
                    className="mt-1 w-full rounded-lg border border-[#CFE0DD] bg-[#FFFFFF] px-2.5 py-1.5 text-xs text-[#132625] focus:border-[#0F766E] focus:outline-none"
                  />
                  <datalist id="sap-event-names">
                    {distinctEventNames.map((ev) => (
                      <option key={ev} value={ev} />
                    ))}
                  </datalist>
                </div>

                {/* 4. Verification Status */}
                <div>
                  <label className="block text-[11px] font-medium text-[#5A7270]">
                    4. Verification Status
                  </label>
                  <select
                    value={filters.verificationStatus}
                    onChange={(e) =>
                      setFilters((prev) => ({
                        ...prev,
                        verificationStatus: e.target.value as VerificationStatus | 'all',
                      }))
                    }
                    className="mt-1 w-full rounded-lg border border-[#CFE0DD] bg-[#FFFFFF] px-2.5 py-1.5 text-xs text-[#132625] focus:border-[#0F766E] focus:outline-none"
                  >
                    <option value="all">All Statuses</option>
                    <option value="pending">Pending Verification</option>
                    <option value="approved">Approved</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>

                {/* 5. Student Name */}
                <div>
                  <label className="block text-[11px] font-medium text-[#5A7270]">
                    5. Student Name
                  </label>
                  <input
                    type="text"
                    value={filters.studentName}
                    onChange={(e) =>
                      setFilters((prev) => ({ ...prev, studentName: e.target.value }))
                    }
                    placeholder="e.g. DHIVAGAR"
                    className="mt-1 w-full rounded-lg border border-[#CFE0DD] bg-[#FFFFFF] px-2.5 py-1.5 text-xs text-[#132625] focus:border-[#0F766E] focus:outline-none"
                  />
                </div>

                {/* 6. Register Number */}
                <div>
                  <label className="block text-[11px] font-medium text-[#5A7270]">
                    6. Register Number
                  </label>
                  <input
                    type="text"
                    value={filters.registerNumber}
                    onChange={(e) =>
                      setFilters((prev) => ({ ...prev, registerNumber: e.target.value }))
                    }
                    placeholder="Enter register number"
                    className="mt-1 w-full rounded-lg border border-[#CFE0DD] bg-[#FFFFFF] px-2.5 py-1.5 text-xs text-[#132625] focus:border-[#0F766E] focus:outline-none"
                  />
                </div>

                {/* 7 & 8. Semester & Academic Year */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-medium text-[#5A7270]">
                      7. Semester
                    </label>
                    <select
                      value={filters.semester}
                      onChange={(e) =>
                        setFilters((prev) => ({
                          ...prev,
                          semester:
                            e.target.value === 'all' ? 'all' : Number(e.target.value),
                        }))
                      }
                      className="mt-1 w-full rounded-lg border border-[#CFE0DD] bg-[#FFFFFF] px-2 py-1.5 text-xs text-[#132625] focus:border-[#0F766E] focus:outline-none"
                    >
                      <option value="all">All Sem</option>
                      {SEMESTER_TRACKING_POLICY.map((sem) => (
                        <option key={sem.semester} value={sem.semester}>
                          Sem {sem.roman} ({sem.shortTag})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-[#5A7270]">
                      8. Academic Year
                    </label>
                    <select
                      value={filters.year}
                      onChange={(e) =>
                        setFilters((prev) => ({ ...prev, year: e.target.value }))
                      }
                      className="mt-1 w-full rounded-lg border border-[#CFE0DD] bg-[#FFFFFF] px-2 py-1.5 text-xs text-[#132625] focus:border-[#0F766E] focus:outline-none"
                    >
                      <option value="all">All Years</option>
                      <option value="I">Year I</option>
                      <option value="II">Year II</option>
                      <option value="III">Year III</option>
                      <option value="IV">Year IV</option>
                    </select>
                  </div>
                </div>

                {/* 9. Achievement / Prize */}
                <div>
                  <label className="block text-[11px] font-medium text-[#5A7270]">
                    9. Achievement / Prize
                  </label>
                  <select
                    value={filters.achievementPrize}
                    onChange={(e) =>
                      setFilters((prev) => ({ ...prev, achievementPrize: e.target.value }))
                    }
                    className="mt-1 w-full rounded-lg border border-[#CFE0DD] bg-[#FFFFFF] px-2.5 py-1.5 text-xs text-[#132625] focus:border-[#0F766E] focus:outline-none"
                  >
                    <option value="all">All Achievements</option>
                    <option value="any-prize">Any Prize Won (Ist / 2nd / 3rd)</option>
                    <option value="Ist Prize">Ist Prize</option>
                    <option value="2nd Prize">2nd Prize</option>
                    <option value="3rd Prize">3rd Prize</option>
                    <option value="participated">Participated Only</option>
                    <option value="qualified">Qualified (GATE/CAT/GRE)</option>
                    <option value="placed">Placed / Placed with Internship</option>
                    <option value="published">Published</option>
                    <option value="obtained">Obtained (Patent / Copyright)</option>
                  </select>
                </div>

                {/* 10. Submission Date Range */}
                <div className="grid grid-cols-2 gap-2 sm:col-span-2">
                  <div>
                    <label className="flex items-center gap-1 text-[11px] font-medium text-[#5A7270]">
                      <CalendarRange className="h-3 w-3" />
                      10. Submitted From
                    </label>
                    <input
                      type="date"
                      value={filters.submittedFrom}
                      onChange={(e) =>
                        setFilters((prev) => ({ ...prev, submittedFrom: e.target.value }))
                      }
                      className="mt-1 w-full rounded-lg border border-[#CFE0DD] bg-[#FFFFFF] px-2 py-1.5 text-xs text-[#132625] focus:border-[#0F766E] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-[#5A7270]">
                      Submitted To
                    </label>
                    <input
                      type="date"
                      value={filters.submittedTo}
                      onChange={(e) =>
                        setFilters((prev) => ({ ...prev, submittedTo: e.target.value }))
                      }
                      className="mt-1 w-full rounded-lg border border-[#CFE0DD] bg-[#FFFFFF] px-2 py-1.5 text-xs text-[#132625] focus:border-[#0F766E] focus:outline-none"
                    />
                  </div>
                </div>

                {/* Sort Order */}
                <div>
                  <label className="block text-[11px] font-medium text-[#5A7270]">Sort By</label>
                  <select
                    value={filters.sortBy}
                    onChange={(e) =>
                      setFilters((prev) => ({
                        ...prev,
                        sortBy: e.target.value as FilterConfiguration['sortBy'],
                      }))
                    }
                    className="mt-1 w-full rounded-lg border border-[#CFE0DD] bg-[#FFFFFF] px-2.5 py-1.5 text-xs text-[#132625] focus:border-[#0F766E] focus:outline-none"
                  >
                    <option value="submitted-desc">Newest Submitted</option>
                    <option value="submitted-asc">Oldest Submitted</option>
                    <option value="date-desc">Newest Activity Date</option>
                    <option value="date-asc">Oldest Activity Date</option>
                    <option value="points-desc">Approved Points (High–Low)</option>
                    <option value="points-asc">Approved Points (Low–High)</option>
                    <option value="name-asc">Student Name (A–Z)</option>
                  </select>
                </div>

                {/* Quick Category Document Export Picker */}
                <div>
                  <label className="block text-[11px] font-medium text-[#5A7270]">
                    Download Category Docs ZIP
                  </label>
                  <select
                    value=""
                    onChange={(e) => {
                      const val = e.target.value as OfficialSAPCategoryId;
                      if (val) void handleCategoryZipDownload(val);
                    }}
                    className="mt-1 w-full rounded-lg border border-[#99DFD6] bg-[#E6F5F3]/60 px-2.5 py-1.5 text-xs font-medium text-[#0F766E] focus:border-[#0F766E] focus:outline-none"
                  >
                    <option value="">Choose SAP Category to ZIP...</option>
                    {SAP_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        Sl. {c.slNo} — {c.shortName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}
          </section>

          {viewMode === 'table' ? (
            /* Table View */
            <section className="overflow-hidden rounded-xl border border-[#CFE0DD] bg-[#FFFFFF] shadow-[0_1px_3px_rgba(19,38,37,0.04)]">
              {filteredSubmissions.length === 0 ? (
                <div className="p-6">
                  <EmptyState
                    icon={FileText}
                    title="No submissions match the combined filters"
                    description="Adjust or clear your active filter criteria to view matching student submissions."
                    action={
                      <button
                        type="button"
                        onClick={clearAllFilters}
                        className="rounded-lg border border-[#CFE0DD] bg-[#F4F7F6] px-4 py-2 text-xs font-medium text-[#132625] hover:bg-[#E6F0EE]"
                      >
                        Reset Filters
                      </button>
                    }
                  />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-[#CFE0DD] bg-[#F4F7F6] text-[11px] font-semibold uppercase tracking-wide text-[#3F5755]">
                        <th className="px-5 py-3">Student</th>
                        <th className="px-4 py-3">Event / Activity &amp; Type</th>
                        <th className="px-4 py-3">Submitted</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3 text-right">Points</th>
                        <th className="px-4 py-3">Documents</th>
                        <th className="px-5 py-3 text-right">Verify / Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#DFECEA]">
                      {filteredSubmissions.map((sub) => (
                        <tr key={sub.id} className="transition hover:bg-[#F4F7F6]/75">
                          <td className="px-5 py-3">
                            <button
                              type="button"
                              onClick={() => {
                                setActiveStudentId(sub.studentId);
                                setViewMode('individual');
                              }}
                              className="text-left hover:underline"
                            >
                              <p className="font-medium text-[#132625]">{sub.studentName}</p>
                              <p className="font-mono text-[11px] text-[#5A7270]">
                                {sub.registerNumber} · Sem {sub.semester} · Yr {sub.year}
                              </p>
                            </button>
                          </td>
                          <td className="max-w-xs px-4 py-3">
                            <p
                              className="truncate font-medium text-[#132625]"
                              title={sub.activityTitle}
                            >
                              {sub.activityTitle}
                            </p>
                            <div className="mt-1 flex flex-wrap items-center gap-1.5">
                              <Badge tone="neutral">{getCategoryShort(sub.officialCategoryId)}</Badge>
                              <span className="text-[11px] text-[#5A7270]">
                                {sub.specificActivityType}
                                {sub.prizeLabel && sub.prizeLabel !== 'Participated'
                                  ? ` · ${sub.prizeLabel}`
                                  : ''}
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-xs text-[#3F5755]">
                            {formatDate(sub.submittedAt)}
                          </td>
                          <td className="px-4 py-3">
                            {sub.verificationStatus === 'approved' && (
                              <Badge tone="success">
                                <CheckCircle2 className="h-3 w-3" />
                                Approved
                              </Badge>
                            )}
                            {sub.verificationStatus === 'pending' && (
                              <Badge tone="warning">
                                <Clock className="h-3 w-3" />
                                Pending
                              </Badge>
                            )}
                            {sub.verificationStatus === 'rejected' && (
                              <Badge tone="danger">
                                <XCircle className="h-3 w-3" />
                                Rejected
                              </Badge>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right font-display tabular-nums font-bold">
                            {sub.verificationStatus === 'approved' ? (
                              <span className="text-[#15803D]">+{sub.approvedPoints}</span>
                            ) : (
                              <span className="text-xs font-medium text-[#5A7270]">
                                Est. {sub.recommendedPoints}
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            {sub.attachments.length > 0 ? (
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPreviewState({
                                      attachment: sub.attachments[0],
                                      submissionId: sub.id,
                                    })
                                  }
                                  className="inline-flex items-center gap-1 rounded border border-[#A7DFB9] bg-[#EAF7EE] px-2 py-1 text-[11px] font-medium text-[#15803D] hover:bg-[#D2F0DC]"
                                >
                                  <FileText className="h-3 w-3" />
                                  {sub.attachments.length}{' '}
                                  {sub.attachments.length === 1 ? 'File' : 'Files'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    void documentService.downloadAttachment(
                                      sub.attachments[0],
                                      sub.id,
                                      session?.idToken,
                                      session?.user.role
                                    )
                                  }
                                  title="Download primary document"
                                  className="rounded border border-[#CFE0DD] bg-[#FFFFFF] p-1 text-[#3F5755] hover:bg-[#E6F0EE]"
                                >
                                  <Download className="h-3 w-3" />
                                </button>
                              </div>
                            ) : (
                              <span className="text-xs text-[#849B99]">None</span>
                            )}
                          </td>
                          <td className="px-5 py-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setDetailSubmission(sub)}
                                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold ${
                                  sub.verificationStatus === 'pending'
                                    ? 'bg-[#0F766E] text-[#FFFFFF] hover:bg-[#115E59]'
                                    : 'border border-[#CFE0DD] bg-[#FFFFFF] text-[#132625] hover:bg-[#E6F0EE]/60'
                                }`}
                              >
                                <Eye className="h-3.5 w-3.5" />
                                {sub.verificationStatus === 'pending' ? 'Verify' : 'Review'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setPendingDelete(sub)}
                                title="Delete submission"
                                className="rounded-md border border-[#F8C7C7] bg-[#FDECEC] p-1.5 text-[#DC2626] hover:bg-[#FAD8D8]"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          ) : (
            /* Requirement F: Event-Wise Grouped View */
            <div className="space-y-4">
              {eventGroups.length === 0 ? (
                <div className="rounded-xl border border-[#CFE0DD] bg-[#FFFFFF] p-6">
                  <EmptyState
                    icon={Layers}
                    title="No events match your active filters"
                    description="Adjust or clear your combined filters to browse event groups."
                  />
                </div>
              ) : (
                eventGroups.map((group) => (
                  <section
                    key={group.key}
                    className="overflow-hidden rounded-xl border border-[#CFE0DD] bg-[#FFFFFF] shadow-[0_1px_3px_rgba(19,38,37,0.04)]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#CFE0DD] bg-[#F4F7F6] px-5 py-3.5">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-display text-sm font-bold text-[#132625]">
                            {group.eventName}
                          </h3>
                          <Badge tone="forest" className="tabular-nums">
                            {group.submissions.length}{' '}
                            {group.submissions.length === 1 ? 'Student' : 'Students'}
                          </Badge>
                          {group.approvedCount > 0 && (
                            <Badge tone="success" className="tabular-nums">
                              {group.approvedCount} Approved
                            </Badge>
                          )}
                          {group.pendingCount > 0 && (
                            <Badge tone="warning" className="tabular-nums">
                              {group.pendingCount} Pending
                            </Badge>
                          )}
                        </div>
                        <p className="mt-0.5 text-[11px] text-[#5A7270]">
                          Activity Types: {Array.from(group.categories).join(', ')}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            exportService.exportSubmissionsToExcel(
                              group.submissions,
                              `SAP_Event_${group.eventName.slice(0, 24).replace(/\s+/g, '_')}`
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-[#CFE0DD] bg-[#FFFFFF] px-2.5 py-1.5 text-xs font-medium text-[#132625] hover:bg-[#E6F0EE]"
                        >
                          <FileSpreadsheet className="h-3.5 w-3.5 text-[#0F766E]" />
                          Event Excel
                        </button>
                        <button
                          type="button"
                          disabled={zipActionLabel !== null}
                          onClick={() =>
                            void handleEventZipDownload(group.eventName, group.submissions)
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F766E] px-3 py-1.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#115E59] disabled:opacity-60"
                        >
                          <Archive className="h-3.5 w-3.5" />
                          {zipActionLabel === `event:${group.eventName}`
                            ? 'Packaging...'
                            : 'Download Event Certificates (ZIP)'}
                        </button>
                      </div>
                    </div>

                    <div className="divide-y divide-[#DFECEA]">
                      {group.submissions.map((sub) => (
                        <div
                          key={sub.id}
                          className="flex flex-col gap-3 px-5 py-3 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-xs font-semibold text-[#0F766E]">
                                {sub.registerNumber}
                              </span>
                              <span className="text-sm font-medium text-[#132625]">
                                {sub.studentName}
                              </span>
                              {sub.prizeLabel && (
                                <Badge tone="neutral">{sub.prizeLabel}</Badge>
                              )}
                              {sub.verificationStatus === 'approved' && (
                                <Badge tone="success">+{sub.approvedPoints} pts</Badge>
                              )}
                              {sub.verificationStatus === 'pending' && (
                                <Badge tone="warning">Pending</Badge>
                              )}
                              {sub.verificationStatus === 'rejected' && (
                                <Badge tone="danger">Rejected</Badge>
                              )}
                            </div>
                            <p className="mt-0.5 text-xs text-[#5A7270]">
                              {sub.participationLevelLabel} · {formatDate(sub.participationDate)}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            {sub.attachments.map((att) => (
                              <div
                                key={att.id}
                                className="inline-flex items-center gap-1 rounded border border-[#CFE0DD] bg-[#F4F7F6] px-2 py-1 text-[11px]"
                              >
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPreviewState({ attachment: att, submissionId: sub.id })
                                  }
                                  className="font-medium text-[#0F766E] hover:underline"
                                >
                                  {att.attachmentRole}: {att.fileName.slice(0, 20)}
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    void documentService.downloadAttachment(
                                      att,
                                      sub.id,
                                      session?.idToken,
                                      session?.user.role
                                    )
                                  }
                                  title="Download certificate/document"
                                  className="text-[#3F5755] hover:text-[#132625]"
                                >
                                  <Download className="h-3 w-3" />
                                </button>
                              </div>
                            ))}
                            <button
                              type="button"
                              onClick={() => setDetailSubmission(sub)}
                              className="inline-flex items-center gap-1 rounded-md border border-[#CFE0DD] bg-[#FFFFFF] px-2.5 py-1 text-xs font-medium text-[#132625] hover:bg-[#E6F0EE]"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              {sub.verificationStatus === 'pending' ? 'Verify' : 'Details'}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                ))
              )}
            </div>
          )}
        </>
      ) : (
        /* Individual Student Records & Retrieval View */
        activeStudent &&
        activeStudentSummary && (
          <div className="space-y-5">
            <section className="rounded-xl border border-[#CFE0DD] bg-[#FFFFFF] p-5">
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div className="flex items-center gap-3.5">
                  <button
                    type="button"
                    onClick={() => setViewMode('table')}
                    className="rounded-lg border border-[#CFE0DD] bg-[#F4F7F6] p-2 text-[#132625] hover:bg-[#E6F0EE]"
                    title="Back to Table View"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#0F766E] font-display text-base font-bold text-[#FFFFFF] ring-2 ring-[#15803D]/25">
                    {activeStudent.avatarInitials}
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#132625]">
                      {activeStudent.name}
                    </h3>
                    <p className="text-xs text-[#5A7270]">
                      <span className="font-mono font-medium text-[#3F5755]">
                        {activeStudent.registerNumber}
                      </span>{' '}
                      · {activeStudent.email} · Year {activeStudent.year} / Sem{' '}
                      {activeStudent.semester} / Sec {activeStudent.section}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-[#5A7270]" />
                  <select
                    value={activeStudent.id}
                    onChange={(e) => setActiveStudentId(e.target.value)}
                    className="rounded-lg border border-[#CFE0DD] bg-[#F4F7F6]/65 px-3 py-2 text-xs font-medium text-[#132625] focus:border-[#0F766E] focus:outline-none"
                  >
                    {students.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.registerNumber} — {st.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </section>

            <SAPProgressCard summary={activeStudentSummary} />

            <section className="overflow-hidden rounded-xl border border-[#CFE0DD] bg-[#FFFFFF]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#CFE0DD] px-6 py-4">
                <div>
                  <h3 className="font-display text-base font-bold text-[#132625]">
                    All Records &amp; Documents for {activeStudent.name}
                  </h3>
                  <p className="text-xs text-[#5A7270]">
                    Certificates, geotagged photographs, and signed reports retrieved from Google Drive / SAP records
                  </p>
                </div>
                <Badge tone="neutral" className="tabular-nums">
                  {activeStudentSubmissions.length} Submissions
                </Badge>
              </div>

              {activeStudentSubmissions.length === 0 ? (
                <div className="p-6">
                  <EmptyState
                    icon={FileText}
                    title="No submissions recorded for this student"
                    description="Submissions created by this student will appear here for verification and document retrieval."
                  />
                </div>
              ) : (
                <div className="divide-y divide-[#DFECEA]">
                  {activeStudentSubmissions.map((sub) => (
                    <div
                      key={sub.id}
                      className="flex flex-col gap-3 px-6 py-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge tone="neutral">
                            {getCategoryShort(sub.officialCategoryId)}
                          </Badge>
                          {sub.verificationStatus === 'approved' && (
                            <Badge tone="success" className="tabular-nums">
                              Approved · +{sub.approvedPoints} pts
                            </Badge>
                          )}
                          {sub.verificationStatus === 'pending' && (
                            <Badge tone="warning" className="tabular-nums">
                              Pending · Est. {sub.recommendedPoints} pts
                            </Badge>
                          )}
                          {sub.verificationStatus === 'rejected' && (
                            <Badge tone="danger">Rejected · 0 pts</Badge>
                          )}
                          <span className="font-mono text-[11px] text-[#5A7270]">
                            {sub.uniqueSubmissionCode}
                          </span>
                          <span className="text-xs text-[#5A7270]">
                            {formatDate(sub.participationDate)}
                          </span>
                        </div>
                        <p className="mt-1.5 font-medium text-[#132625]">{sub.activityTitle}</p>
                        {sub.coordinatorRemarks && (
                          <p className="mt-0.5 text-xs text-[#5A7270]">
                            Remarks: {sub.coordinatorRemarks}
                          </p>
                        )}

                        {sub.attachments.length > 0 && (
                          <div className="mt-2.5 flex flex-wrap gap-2">
                            {sub.attachments.map((att) => (
                              <div
                                key={att.id}
                                className="inline-flex items-center gap-1.5 rounded-md border border-[#CFE0DD] bg-[#F4F7F6]/65 px-2.5 py-1 text-[11px]"
                              >
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPreviewState({ attachment: att, submissionId: sub.id })
                                  }
                                  className="font-medium text-[#0F766E] hover:underline"
                                >
                                  Preview {att.attachmentRole}: {att.fileName.slice(0, 24)}
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    void documentService.downloadAttachment(
                                      att,
                                      sub.id,
                                      session?.idToken,
                                      session?.user.role
                                    )
                                  }
                                  className="text-[#3F5755] hover:text-[#132625]"
                                  title="Download file"
                                >
                                  <Download className="h-3 w-3" />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setDetailSubmission(sub)}
                          className={`inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-xs font-semibold ${
                            sub.verificationStatus === 'pending'
                              ? 'bg-[#0F766E] text-[#FFFFFF] hover:bg-[#115E59]'
                              : 'border border-[#CFE0DD] bg-[#FFFFFF] text-[#132625] hover:bg-[#E6F0EE]/60'
                          }`}
                        >
                          <Eye className="h-3.5 w-3.5" />
                          {sub.verificationStatus === 'pending' ? 'Verify' : 'Review'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingDelete(sub)}
                          className="inline-flex items-center gap-1 rounded-md border border-[#F8C7C7] bg-[#FDECEC] px-3 py-1.5 text-xs font-medium text-[#DC2626] hover:bg-[#FAD8D8]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )
      )}

      <SubmissionDetailModal
        submission={detailSubmission}
        onClose={() => setDetailSubmission(null)}
        onPreviewAttachment={(att, submissionId) =>
          setPreviewState({ attachment: att, submissionId })
        }
        canVerify
        canDelete
        onRequestDelete={(sub) => setPendingDelete(sub)}
      />

      <DocumentPreviewModal
        attachment={previewState?.attachment ?? null}
        submissionId={previewState?.submissionId}
        onClose={() => setPreviewState(null)}
      />

      <DeleteConfirmDialog
        submission={pendingDelete}
        isDeleting={isDeleting}
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
};
