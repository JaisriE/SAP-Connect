import React, { useEffect, useState } from 'react';
import { FormSection, inputClass, labelClass, PrefilledStudentSection } from './FormFieldHelpers';
import { FileUploadZone } from '../upload/FileUploadZone';
import type { Student } from '../../types/student';
import type {
  Form6CareerData,
  Form6CareerTrack,
  SubmissionAttachment,
  SubmissionFormData,
} from '../../types/submission';
import { UPLOAD_RULES } from '../../utils/validators';

interface Form6CareerProps {
  student: Student;
  onSubmit: (formData: SubmissionFormData, attachments: SubmissionAttachment[]) => Promise<void>;
  onPreviewAttachment: (att: SubmissionAttachment) => void;
  onLivePreviewChange: (formData: SubmissionFormData) => void;
  submitting: boolean;
}

const TRACK_OPTIONS: Form6CareerTrack[] = [
  'GATE / CAT / GRE',
  'Government Examinations',
  'Placement',
  'Internship',
  'Entrepreneurship',
];

export const Form6Career: React.FC<Form6CareerProps> = ({
  student,
  onSubmit,
  onPreviewAttachment,
  onLivePreviewChange,
  submitting,
}) => {
  const [track, setTrack] = useState<Form6CareerTrack>('GATE / CAT / GRE');
  const [date, setDate] = useState('');

  // GATE / CAT / GRE
  const [examType, setExamType] = useState<'GATE' | 'CAT' | 'GRE'>('GATE');
  const [examStatus, setExamStatus] = useState<'Appeared' | 'Qualified'>('Appeared');
  const [examRollNumber, setExamRollNumber] = useState('');
  const [examScoreOrRank, setExamScoreOrRank] = useState('');

  // Govt Exams
  const [govtExamName, setGovtExamName] = useState('');
  const [govtSelectionDetails, setGovtSelectionDetails] = useState('');

  // Placement & Internship
  const [companyName, setCompanyName] = useState('');
  const [roleOrOfferDetails, setRoleOrOfferDetails] = useState('');
  const [internshipCategory, setInternshipCategory] = useState<
    'Placed with Internship' | 'Internship without Placement (Min. 1 month)'
  >('Placed with Internship');
  const [internshipDurationMonths, setInternshipDurationMonths] = useState<number>(1);
  const [stipend, setStipend] = useState('');

  // Entrepreneurship
  const [entrepreneurshipMilestone, setEntrepreneurshipMilestone] = useState<
    'Workshop Attended' | 'Startup Registered' | 'Product Released'
  >('Workshop Attended');
  const [workshopDetails, setWorkshopDetails] = useState('');
  const [startupEntityAndRegNo, setStartupEntityAndRegNo] = useState('');
  const [productNameAndUrl, setProductNameAndUrl] = useState('');

  const [files, setFiles] = useState<SubmissionAttachment[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const buildPayload = (): Form6CareerData => ({
    formCategory: 'form-6-career',
    email: student.email,
    registerNumber: student.registerNumber,
    studentName: student.name,
    semester: student.semester,
    year: student.year,
    section: student.section,
    track,
    examType: track === 'GATE / CAT / GRE' ? examType : undefined,
    examStatus: track === 'GATE / CAT / GRE' ? examStatus : undefined,
    examRollNumber: track === 'GATE / CAT / GRE' ? examRollNumber.trim() : undefined,
    examScoreOrRank:
      track === 'GATE / CAT / GRE' && examStatus === 'Qualified'
        ? examScoreOrRank.trim()
        : undefined,
    govtExamName: track === 'Government Examinations' ? govtExamName.trim() : undefined,
    govtSelectionDetails:
      track === 'Government Examinations' ? govtSelectionDetails.trim() : undefined,
    companyName:
      track === 'Placement' || track === 'Internship' ? companyName.trim() : undefined,
    roleOrOfferDetails: track === 'Placement' ? roleOrOfferDetails.trim() : undefined,
    internshipCategory: track === 'Internship' ? internshipCategory : undefined,
    internshipDurationMonths: track === 'Internship' ? internshipDurationMonths : undefined,
    stipend:
      track === 'Internship' && stipend.trim() ? stipend.trim() : undefined,
    entrepreneurshipMilestone:
      track === 'Entrepreneurship' ? entrepreneurshipMilestone : undefined,
    workshopDetails:
      track === 'Entrepreneurship' && entrepreneurshipMilestone === 'Workshop Attended'
        ? workshopDetails.trim()
        : undefined,
    startupEntityAndRegNo:
      track === 'Entrepreneurship' && entrepreneurshipMilestone === 'Startup Registered'
        ? startupEntityAndRegNo.trim()
        : undefined,
    productNameAndUrl:
      track === 'Entrepreneurship' && entrepreneurshipMilestone === 'Product Released'
        ? productNameAndUrl.trim()
        : undefined,
    date,
  });

  useEffect(() => {
    onLivePreviewChange(buildPayload());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    track,
    examType,
    examStatus,
    internshipCategory,
    internshipDurationMonths,
    entrepreneurshipMilestone,
  ]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!date) nextErrors.date = 'Date is required.';

    if (track === 'GATE / CAT / GRE') {
      if (!examRollNumber.trim()) nextErrors.examRoll = 'Exam Registration / Roll Number is required.';
      if (examStatus === 'Qualified' && !examScoreOrRank.trim()) {
        nextErrors.examScore = 'Qualified Score / Percentile / All-India Rank is required.';
      }
    } else if (track === 'Government Examinations') {
      if (!govtExamName.trim()) nextErrors.govtExam = 'Government Examination name is required.';
      if (!govtSelectionDetails.trim()) {
        nextErrors.govtDetails = 'Selection / Result reference details are required.';
      }
    } else if (track === 'Placement') {
      if (!companyName.trim()) nextErrors.company = 'Company Name is required.';
      if (!roleOrOfferDetails.trim()) nextErrors.role = 'Role / Offer Letter reference is required.';
    } else if (track === 'Internship') {
      if (!companyName.trim()) nextErrors.company = 'Company Name is required.';
      if (!internshipDurationMonths || internshipDurationMonths < 1) {
        nextErrors.duration = 'Internship duration must be at least 1 month.';
      }
    } else if (track === 'Entrepreneurship') {
      if (entrepreneurshipMilestone === 'Workshop Attended' && !workshopDetails.trim()) {
        nextErrors.workshop = 'Workshop title & organizing body are required.';
      }
      if (entrepreneurshipMilestone === 'Startup Registered' && !startupEntityAndRegNo.trim()) {
        nextErrors.startup = 'Startup entity name & DPIIT / MSME / CIN registration number are required.';
      }
      if (entrepreneurshipMilestone === 'Product Released' && !productNameAndUrl.trim()) {
        nextErrors.product = 'Released product name & launch/deployment details are required.';
      }
    }

    if (files.length === 0) {
      nextErrors.files = 'Supporting PDF proof (scorecard, offer letter, or registration) is required.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    await onSubmit(buildPayload(), files);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="rounded-lg border border-[#99DFD6] bg-[#E6F5F3]/70 px-4 py-2.5 text-xs text-[#0F766E]">
        <strong>Official Form:</strong> SAP – 6) GATE / CAT / GRE / Government Exams / Placement / Internship / Entrepreneurship (Category Sl. 4 · Max 150 pts)
      </div>

      <PrefilledStudentSection student={student} />

      <FormSection
        title="2. Career, Exam & Entrepreneurship Particulars"
        description="Official Sl. 4 Points: GATE/CAT/GRE (Appeared 25, Qualified 100), Cleared Govt Exams (100), Placed (100), Placed with Internship (100), Internship ≥1 Month without Placement (25), Entrepreneurship (Workshop 10, Startup Registered 50, Product Released 100)."
      >
        <div>
          <label className={labelClass}>Category Track *</label>
          <select
            value={track}
            onChange={(e) => setTrack(e.target.value as Form6CareerTrack)}
            className={inputClass}
          >
            {TRACK_OPTIONS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className={labelClass}>Exam / Offer / Milestone Date *</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className={inputClass}
          />
          {errors.date && <p className="mt-1 text-xs text-[#DC2626]">{errors.date}</p>}
        </div>

        {track === 'GATE / CAT / GRE' && (
          <>
            <div>
              <label className={labelClass}>Examination *</label>
              <select
                value={examType}
                onChange={(e) => setExamType(e.target.value as 'GATE' | 'CAT' | 'GRE')}
                className={inputClass}
              >
                <option value="GATE">GATE</option>
                <option value="CAT">CAT</option>
                <option value="GRE">GRE</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Status *</label>
              <select
                value={examStatus}
                onChange={(e) => setExamStatus(e.target.value as 'Appeared' | 'Qualified')}
                className={inputClass}
              >
                <option value="Appeared">Appeared (25 pts)</option>
                <option value="Qualified">Qualified (100 pts)</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Exam Registration / Roll Number *</label>
              <input
                type="text"
                value={examRollNumber}
                onChange={(e) => setExamRollNumber(e.target.value)}
                placeholder="e.g. CS26S1234567"
                className={inputClass}
              />
              {errors.examRoll && (
                <p className="mt-1 text-xs text-[#DC2626]">{errors.examRoll}</p>
              )}
            </div>
            {examStatus === 'Qualified' && (
              <div>
                <label className={labelClass}>Qualified Score / Percentile / Rank *</label>
                <input
                  type="text"
                  value={examScoreOrRank}
                  onChange={(e) => setExamScoreOrRank(e.target.value)}
                  placeholder="e.g. Score 640 / AIR 1420"
                  className={inputClass}
                />
                {errors.examScore && (
                  <p className="mt-1 text-xs text-[#DC2626]">{errors.examScore}</p>
                )}
              </div>
            )}
          </>
        )}

        {track === 'Government Examinations' && (
          <>
            <div>
              <label className={labelClass}>Government Examination Name *</label>
              <input
                type="text"
                value={govtExamName}
                onChange={(e) => setGovtExamName(e.target.value)}
                placeholder="e.g. TNPSC Group II / SSC CGL / UPSC / RRB"
                className={inputClass}
              />
              {errors.govtExam && (
                <p className="mt-1 text-xs text-[#DC2626]">{errors.govtExam}</p>
              )}
            </div>
            <div>
              <label className={labelClass}>Cleared Stage &amp; Roll / Selection Ref *</label>
              <input
                type="text"
                value={govtSelectionDetails}
                onChange={(e) => setGovtSelectionDetails(e.target.value)}
                placeholder="e.g. Final Merit List / Reg No."
                className={inputClass}
              />
              {errors.govtDetails && (
                <p className="mt-1 text-xs text-[#DC2626]">{errors.govtDetails}</p>
              )}
            </div>
          </>
        )}

        {track === 'Placement' && (
          <>
            <div>
              <label className={labelClass}>Company Name *</label>
              <input
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="e.g. Zoho Corporation / TCS / Infosys"
                className={inputClass}
              />
              {errors.company && <p className="mt-1 text-xs text-[#DC2626]">{errors.company}</p>}
            </div>
            <div>
              <label className={labelClass}>Role &amp; Offer Reference *</label>
              <input
                type="text"
                value={roleOrOfferDetails}
                onChange={(e) => setRoleOrOfferDetails(e.target.value)}
                placeholder="e.g. Software Engineer · Campus Offer Ref #1234"
                className={inputClass}
              />
              {errors.role && <p className="mt-1 text-xs text-[#DC2626]">{errors.role}</p>}
            </div>
          </>
        )}

        {track === 'Internship' && (
          <>
            <div>
              <label className={labelClass}>Internship Classification *</label>
              <select
                value={internshipCategory}
                onChange={(e) =>
                  setInternshipCategory(
                    e.target.value as
                      | 'Placed with Internship'
                      | 'Internship without Placement (Min. 1 month)'
                  )
                }
                className={inputClass}
              >
                <option value="Placed with Internship">Placed with Internship (100 pts)</option>
                <option value="Internship without Placement (Min. 1 month)">
                  Internship without Placement (Min. 1 month) (25 pts)
                </option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Company Name *</label>
              <input
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Company name"
                className={inputClass}
              />
              {errors.company && <p className="mt-1 text-xs text-[#DC2626]">{errors.company}</p>}
            </div>
            <div>
              <label className={labelClass}>Duration (Months) *</label>
              <input
                type="number"
                min={1}
                value={internshipDurationMonths}
                onChange={(e) => setInternshipDurationMonths(Number(e.target.value))}
                className={inputClass}
              />
              {errors.duration && (
                <p className="mt-1 text-xs text-[#DC2626]">{errors.duration}</p>
              )}
            </div>
            <div>
              <label className={labelClass}>Stipend (Optional)</label>
              <input
                type="text"
                value={stipend}
                onChange={(e) => setStipend(e.target.value)}
                placeholder="e.g. ₹15,000 / month"
                className={inputClass}
              />
            </div>
          </>
        )}

        {track === 'Entrepreneurship' && (
          <>
            <div className="sm:col-span-2">
              <label className={labelClass}>Entrepreneurship Milestone *</label>
              <select
                value={entrepreneurshipMilestone}
                onChange={(e) =>
                  setEntrepreneurshipMilestone(
                    e.target.value as
                      | 'Workshop Attended'
                      | 'Startup Registered'
                      | 'Product Released'
                  )
                }
                className={inputClass}
              >
                <option value="Workshop Attended">Workshop Attended (10 pts)</option>
                <option value="Startup Registered">Startup Registered (50 pts)</option>
                <option value="Product Released">Product Released (100 pts)</option>
              </select>
            </div>

            {entrepreneurshipMilestone === 'Workshop Attended' && (
              <div className="sm:col-span-2">
                <label className={labelClass}>Workshop Title &amp; Organizer *</label>
                <input
                  type="text"
                  value={workshopDetails}
                  onChange={(e) => setWorkshopDetails(e.target.value)}
                  placeholder="e.g. Entrepreneurship Bootcamp — KEC TBI"
                  className={inputClass}
                />
                {errors.workshop && (
                  <p className="mt-1 text-xs text-[#DC2626]">{errors.workshop}</p>
                )}
              </div>
            )}

            {entrepreneurshipMilestone === 'Startup Registered' && (
              <div className="sm:col-span-2">
                <label className={labelClass}>
                  Startup Name &amp; Registration Number (DPIIT / MSME / CIN) *
                </label>
                <input
                  type="text"
                  value={startupEntityAndRegNo}
                  onChange={(e) => setStartupEntityAndRegNo(e.target.value)}
                  placeholder="Registered entity name and registration identifier"
                  className={inputClass}
                />
                {errors.startup && (
                  <p className="mt-1 text-xs text-[#DC2626]">{errors.startup}</p>
                )}
              </div>
            )}

            {entrepreneurshipMilestone === 'Product Released' && (
              <div className="sm:col-span-2">
                <label className={labelClass}>Released Product Name &amp; Public URL / Info *</label>
                <input
                  type="text"
                  value={productNameAndUrl}
                  onChange={(e) => setProductNameAndUrl(e.target.value)}
                  placeholder="Product name, release link, and customer/public adoption summary"
                  className={inputClass}
                />
                {errors.product && (
                  <p className="mt-1 text-xs text-[#DC2626]">{errors.product}</p>
                )}
              </div>
            )}
          </>
        )}
      </FormSection>

      <FormSection title="3. Supporting Documents (PDF)">
        <div className="sm:col-span-2">
          <FileUploadZone
            label="Admit Card / Scorecard / Offer Letter / Startup or Product Proof"
            role="supporting"
            rule={UPLOAD_RULES.form6Career}
            required
            files={files}
            onChange={setFiles}
            onPreview={onPreviewAttachment}
            error={errors.files}
          />
        </div>
      </FormSection>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={submitting}
          className="rounded-lg bg-[#0F766E] px-5 py-2.5 text-sm font-medium text-[#FFFFFF] transition hover:bg-[#115E59] disabled:opacity-60"
        >
          {submitting ? 'Submitting...' : 'Submit Career / Exam Record for Verification'}
        </button>
      </div>
    </form>
  );
};
