import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  Search,
  Users,
  XCircle,
} from 'lucide-react';
import { Badge } from '../../../components/common/Badge';
import { EmptyState } from '../../../components/common/EmptyState';
import { useAppContext } from '../../../context/AppContext';
import { SAP_CATEGORIES } from '../../../data/sapCategories';
import { exportService } from '../../../services/exportService';
import { studentService } from '../../../services/studentService';
import type { VerificationStatus } from '../../../types/submission';

interface CoordinatorDashboardPageProps {
  onOpenStudentDetail: (studentId: string) => void;
  onOpenSubmissionsByStatus: (status: VerificationStatus | 'all') => void;
}

type TargetFilter = 'all' | 'achieved' | 'pending';
type SortMode = 'points-desc' | 'points-asc' | 'reg-asc' | 'name-asc';

export const CoordinatorDashboardPage: React.FC<CoordinatorDashboardPageProps> = ({
  onOpenStudentDetail,
  onOpenSubmissionsByStatus,
}) => {
  const { students, submissions, pushToast } = useAppContext();
  const [searchQuery, setSearchQuery] = useState('');
  const [targetFilter, setTargetFilter] = useState<TargetFilter>('all');
  const [sortBy, setSortBy] = useState<SortMode>('reg-asc');

  const allSummaries = useMemo(
    () => studentService.getAllStudentsWithSAPSummary(submissions, students),
    [submissions, students]
  );

  const achievedCount = useMemo(
    () => allSummaries.filter((item) => item.summary.targetAchieved).length,
    [allSummaries]
  );

  const statusTotals = useMemo(() => {
    let pending = 0;
    let approved = 0;
    let rejected = 0;
    for (const s of submissions) {
      if (s.verificationStatus === 'pending') pending++;
      else if (s.verificationStatus === 'approved') approved++;
      else rejected++;
    }
    return { total: submissions.length, pending, approved, rejected };
  }, [submissions]);

  const categoryStats = useMemo(() => {
    return SAP_CATEGORIES.map((cat) => {
      const catSubs = submissions.filter((s) => s.officialCategoryId === cat.id);
      const pending = catSubs.filter((s) => s.verificationStatus === 'pending').length;
      const approvedPts = catSubs
        .filter((s) => s.verificationStatus === 'approved')
        .reduce((acc, item) => acc + item.approvedPoints, 0);
      return {
        id: cat.id,
        slNo: cat.slNo,
        shortName: cat.shortName,
        total: catSubs.length,
        pending,
        approvedPts,
      };
    });
  }, [submissions]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = allSummaries.filter(({ student, summary }) => {
      if (q) {
        const matches =
          student.name.toLowerCase().includes(q) ||
          student.registerNumber.toLowerCase().includes(q);
        if (!matches) return false;
      }
      if (targetFilter === 'achieved' && !summary.targetAchieved) return false;
      if (targetFilter === 'pending' && summary.targetAchieved) return false;
      return true;
    });

    return [...list].sort((a, b) => {
      switch (sortBy) {
        case 'points-desc':
          return b.summary.earnedPoints - a.summary.earnedPoints;
        case 'points-asc':
          return a.summary.earnedPoints - b.summary.earnedPoints;
        case 'name-asc':
          return a.student.name.localeCompare(b.student.name);
        case 'reg-asc':
        default:
          return a.student.registerNumber.localeCompare(b.student.registerNumber);
      }
    });
  }, [allSummaries, searchQuery, targetFilter, sortBy]);

  const handleExportProgress = () => {
    exportService.exportStudentSAPSummaryToExcel(
      filteredRows.map(({ student, summary }) => ({
        registerNumber: student.registerNumber,
        studentName: student.name,
        earnedPoints: summary.earnedPoints,
        historicalOptionalApprovedPoints: summary.historicalOptionalApprovedPoints,
        approvedCount: summary.approvedCount,
        pendingCount: summary.pendingCount,
        rejectedCount: summary.rejectedCount,
        targetPoints: summary.targetPoints,
        remainingPoints: summary.remainingPoints,
        achievementPercentage: summary.achievementPercentage,
        totalSubmissions: summary.totalSubmissions,
      }))
    );
    pushToast({
      tone: 'success',
      title: 'Class progress exported',
      detail: `Exported ${filteredRows.length} student records to Excel (.xlsx).`,
    });
  };

  return (
    <div className="space-y-5">
      {/* KPI Overview Strip */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <div className="rounded-xl border border-[#CFE0DD] bg-[#FFFFFF] p-4">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#5A7270]">
            <Users className="h-3.5 w-3.5 text-[#0F766E]" />
            Total Students
          </p>
          <p className="mt-1 font-display tabular-nums text-2xl font-bold text-[#132625]">
            {students.length}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onOpenSubmissionsByStatus('all')}
          className="rounded-xl border border-[#CFE0DD] bg-[#FFFFFF] p-4 text-left transition hover:border-[#0F766E]"
        >
          <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#5A7270]">
            <FileText className="h-3.5 w-3.5 text-[#0F766E]" />
            Total Submissions
          </p>
          <p className="mt-1 font-display tabular-nums text-2xl font-bold text-[#132625]">
            {statusTotals.total}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onOpenSubmissionsByStatus('pending')}
          className="rounded-xl border border-[#FCD9A8] bg-[#FEF4E6]/60 p-4 text-left transition hover:border-[#D97706]"
        >
          <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#B45309]">
            <Clock className="h-3.5 w-3.5" />
            Pending Verification
          </p>
          <p className="mt-1 font-display tabular-nums text-2xl font-bold text-[#B45309]">
            {statusTotals.pending}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onOpenSubmissionsByStatus('approved')}
          className="rounded-xl border border-[#A7DFB9] bg-[#EAF7EE]/65 p-4 text-left transition hover:border-[#15803D]"
        >
          <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#15803D]">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Approved
          </p>
          <p className="mt-1 font-display tabular-nums text-2xl font-bold text-[#15803D]">
            {statusTotals.approved}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onOpenSubmissionsByStatus('rejected')}
          className="col-span-2 rounded-xl border border-[#F8C7C7] bg-[#FDECEC]/65 p-4 text-left transition hover:border-[#DC2626] sm:col-span-1"
        >
          <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#DC2626]">
            <XCircle className="h-3.5 w-3.5" />
            Rejected
          </p>
          <p className="mt-1 font-display tabular-nums text-2xl font-bold text-[#DC2626]">
            {statusTotals.rejected}
          </p>
        </button>
      </section>

      {/* Category-Wise Submission Statistics */}
      <section className="rounded-xl border border-[#CFE0DD] bg-[#FFFFFF] p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-sm font-bold text-[#132625]">
            Category-Wise Submission Statistics (All 8 Official SAP Categories)
          </h2>
          <span className="text-xs text-[#5A7270]">
            Sem IV–VIII Cumulative Tracking (150 pts target · Sem I–II N/A · Sem III Optional)
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-8">
          {categoryStats.map((stat) => (
            <div
              key={stat.id}
              className="rounded-lg border border-[#DFECEA] bg-[#F4F7F6]/70 p-2.5"
            >
              <p className="truncate text-[11px] font-semibold text-[#132625]" title={stat.shortName}>
                Sl.{stat.slNo} {stat.shortName}
              </p>
              <p className="mt-1 font-display tabular-nums text-lg font-bold text-[#0F766E]">
                {stat.total}
              </p>
              <p className="text-[10px] text-[#5A7270]">
                {stat.pending > 0 ? (
                  <span className="font-semibold text-[#B45309]">{stat.pending} pending</span>
                ) : (
                  <span>{stat.approvedPts} pts approved</span>
                )}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Filter & Search Toolbar */}
      <section className="rounded-xl border border-[#CFE0DD] bg-[#FFFFFF] p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setTargetFilter('all')}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                targetFilter === 'all'
                  ? 'bg-[#0F766E] text-[#FFFFFF]'
                  : 'border border-[#CFE0DD] bg-[#F4F7F6] text-[#3F5755] hover:bg-[#E6F0EE]'
              }`}
            >
              All Students ({allSummaries.length})
            </button>
            <button
              type="button"
              onClick={() => setTargetFilter('achieved')}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                targetFilter === 'achieved'
                  ? 'bg-[#0F766E] text-[#FFFFFF]'
                  : 'border border-[#CFE0DD] bg-[#F4F7F6] text-[#3F5755] hover:bg-[#E6F0EE]'
              }`}
            >
              Target Achieved ≥ 150 ({achievedCount})
            </button>
            <button
              type="button"
              onClick={() => setTargetFilter('pending')}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                targetFilter === 'pending'
                  ? 'bg-[#0F766E] text-[#FFFFFF]'
                  : 'border border-[#CFE0DD] bg-[#F4F7F6] text-[#3F5755] hover:bg-[#E6F0EE]'
              }`}
            >
              Below 150 ({allSummaries.length - achievedCount})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 sm:w-64 sm:flex-none">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-[#5A7270]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search roll no or student name..."
                className="w-full rounded-lg border border-[#CFE0DD] bg-[#F4F7F6]/65 py-2 pl-8 pr-3 text-xs text-[#132625] placeholder:text-[#849B99] focus:border-[#0F766E] focus:bg-[#FFFFFF] focus:outline-none"
              />
            </div>

            <div className="relative">
              <ArrowUpDown className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#5A7270]" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortMode)}
                className="rounded-lg border border-[#CFE0DD] bg-[#FFFFFF] py-2 pl-8 pr-3 text-xs font-medium text-[#132625] focus:border-[#0F766E] focus:outline-none"
              >
                <option value="reg-asc">Sort: Roll Number</option>
                <option value="points-desc">Sort: Approved Points (High → Low)</option>
                <option value="points-asc">Sort: Approved Points (Low → High)</option>
                <option value="name-asc">Sort: Student Name (A → Z)</option>
              </select>
            </div>

            <button
              type="button"
              onClick={handleExportProgress}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#CFE0DD] bg-[#F4F7F6] px-3 py-2 text-xs font-medium text-[#132625] transition hover:bg-[#E6F0EE]"
            >
              <Download className="h-3.5 w-3.5 text-[#0F766E]" />
              Export .xlsx
            </button>
          </div>
        </div>
      </section>

      {/* Student-wise Points Table */}
      <section className="overflow-hidden rounded-xl border border-[#CFE0DD] bg-[#FFFFFF] shadow-[0_1px_3px_rgba(19,38,37,0.04)]">
        {filteredRows.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Users}
              title="No matching students"
              description="Try clearing your search query or switching between Achieved and Below 150 filters."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#CFE0DD] bg-[#F4F7F6] text-[11px] font-semibold uppercase tracking-wide text-[#3F5755]">
                  <th className="px-6 py-3">Student Name</th>
                  <th className="px-4 py-3">Roll No</th>
                  <th className="px-4 py-3 text-right">Approved</th>
                  <th className="px-4 py-3 text-right">Pending Review</th>
                  <th className="px-4 py-3 text-right">Remaining</th>
                  <th className="px-4 py-3 text-right">Achievement %</th>
                  <th className="min-w-[160px] px-6 py-3">Progress</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DFECEA]">
                {filteredRows.map(({ student, summary }) => (
                  <tr
                    key={student.id}
                    onClick={() => onOpenStudentDetail(student.id)}
                    className="cursor-pointer transition hover:bg-[#F4F7F6]/80"
                  >
                    <td className="px-6 py-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#99DFD6] bg-[#E6F5F3] font-display text-xs font-bold text-[#0F766E]">
                          {student.avatarInitials}
                        </div>
                        <div>
                          <p className="font-medium text-[#132625]">{student.name}</p>
                          <p className="text-[11px] text-[#5A7270]">
                            {summary.approvedCount} approved · {summary.totalSubmissions} total
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[#3F5755]">
                      {student.registerNumber}
                    </td>
                    <td className="px-4 py-3 text-right font-display tabular-nums font-bold text-[#0F766E]">
                      {summary.earnedPoints} / {summary.targetPoints}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-xs">
                      {summary.pendingCount > 0 ? (
                        <Badge tone="warning">
                          {summary.pendingCount} ({summary.pendingPoints} est.)
                        </Badge>
                      ) : (
                        <span className="text-[#849B99]">0</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-xs font-medium text-[#3F5755]">
                      {summary.remainingPoints}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Badge
                        tone={summary.targetAchieved ? 'success' : 'neutral'}
                        className="tabular-nums"
                      >
                        {summary.achievementPercentage.toFixed(1)}%
                      </Badge>
                    </td>
                    <td className="px-6 py-3">
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[#E6F0EE]">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${Math.min(100, summary.achievementPercentage)}%`,
                            backgroundColor: summary.targetAchieved ? '#15803D' : '#0F766E',
                          }}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
