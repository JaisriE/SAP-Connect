import React, { useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { FormSection, inputClass, labelClass, PrefilledStudentSection } from './FormFieldHelpers';
import { FileUploadZone } from '../upload/FileUploadZone';
import type { Student } from '../../types/student';
import type {
  Form3IndustryType,
  Form3IPTData,
  SubmissionAttachment,
  SubmissionFormData,
} from '../../types/submission';
import { calculateDaysBetween } from '../../utils/formatters';
import { UPLOAD_RULES } from '../../utils/validators';

interface Form3IPTProps {
  student: Student;
  onSubmit: (formData: SubmissionFormData, attachments: SubmissionAttachment[]) => Promise<void>;
  onPreviewAttachment: (att: SubmissionAttachment) => void;
  onLivePreviewChange: (formData: SubmissionFormData) => void;
  submitting: boolean;
}

const INDUSTRY_TYPES: Form3IndustryType[] = [
  'IT – Product',
  'IT – Service',
  'Designing',
  'Hardware Engineering',
  'Data Science',
  'E-commerce',
  'Software Development',
  'Machine Learning',
  'Other',
];

export const Form3IPT: React.FC<Form3IPTProps> = ({
  student,
  onSubmit,
  onPreviewAttachment,
  onLivePreviewChange,
  submitting,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [totalDays, setTotalDays] = useState<number>(7);
  const [trainingType, setTrainingType] =
    useState<Form3IPTData['trainingType']>('In-Plant Training');
  const [otherTrainingType, setOtherTrainingType] = useState('');

  const [companyName, setCompanyName] = useState('');
  const [place, setPlace] = useState('');
  const [companyAddress, setCompanyAddress] = useState('');
  const [industryType, setIndustryType] = useState<Form3IndustryType>('IT – Product');
  const [otherIndustryType, setOtherIndustryType] = useState('');
  const [contactPersonName, setContactPersonName] = useState('');
  const [contactPersonPhone, setContactPersonPhone] = useState('');

  const [skillsAcquired, setSkillsAcquired] = useState('');
  const [stipend, setStipend] = useState('');
  const [internshipEmploymentType, setInternshipEmploymentType] = useState<
    'Only Internship' | 'Internship with Job'
  >('Only Internship');

  const [photos, setPhotos] = useState<SubmissionAttachment[]>([]);
  const [certificates, setCertificates] = useState<SubmissionAttachment[]>([]);
  const [reports, setReports] = useState<SubmissionAttachment[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (fromDate && toDate) {
      const calc = calculateDaysBetween(fromDate, toDate);
      if (calc > 0) setTotalDays(calc);
    }
  }, [fromDate, toDate]);

  const buildPayload = (): Form3IPTData => ({
    formCategory: 'form-3-ipt',
    email: student.email,
    registerNumber: student.registerNumber,
    studentName: student.name,
    semester: student.semester,
    year: student.year,
    section: student.section,
    fromDate,
    toDate,
    totalDays,
    trainingType,
    otherTrainingType:
      trainingType === 'Other' && otherTrainingType.trim() ? otherTrainingType : undefined,
    companyName,
    place,
    companyAddress,
    industryType,
    otherIndustryType:
      industryType === 'Other' && otherIndustryType.trim() ? otherIndustryType : undefined,
    contactPersonName,
    contactPersonPhone,
    skillsAcquired,
    stipend: trainingType === 'Internship' && stipend.trim() ? stipend : undefined,
    internshipEmploymentType:
      trainingType === 'Internship' ? internshipEmploymentType : undefined,
  });

  useEffect(() => {
    onLivePreviewChange(buildPayload());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [totalDays, trainingType, internshipEmploymentType]);

  const validateStep1 = () => {
    const next: Record<string, string> = {};
    if (!fromDate) next.fromDate = 'From Date is required.';
    if (!toDate) next.toDate = 'To Date is required.';
    if (fromDate && toDate && toDate < fromDate) next.toDate = 'To Date must be after From Date.';
    if (!totalDays || totalDays < 1) next.totalDays = 'Valid Total Number of Days is required.';
    if (!companyName.trim()) next.companyName = 'Name of Company / Industry is required.';
    if (!place.trim()) next.place = 'Place is required.';
    if (!companyAddress.trim()) next.companyAddress = 'Address of Company is required.';
    if (!contactPersonName.trim()) {
      next.contactPersonName = 'Company Contact Person Name is required.';
    }
    if (!contactPersonPhone.trim()) {
      next.contactPersonPhone = 'Company Contact Person Contact Number is required.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const validateStep2 = () => {
    const next: Record<string, string> = {};
    if (!skillsAcquired.trim()) next.skillsAcquired = 'Skills Acquired is required.';
    if (photos.length < 2) {
      next.photos = 'Minimum 2 to 3 geotagged photographs are required.';
    }
    if (certificates.length === 0) {
      next.certificates = 'Certificate (PDF, max 1 MB) is required.';
    }
    if (reports.length === 0) {
      next.reports =
        'Signed report PDF (with company, faculty & HOD signatures, max 10 MB) is required.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleFinalSubmit = async () => {
    await onSubmit(buildPayload(), [...photos, ...certificates, ...reports]);
  };

  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-[#99DFD6] bg-[#E6F5F3]/70 px-4 py-2.5 text-xs text-[#0F766E]">
        <strong>Official Form:</strong> SAP – 3) In-Plant Training / Internship Attended
      </div>

      {/* Multi-step Indicator */}
      <div className="flex items-center gap-2 rounded-lg border border-[#CFE0DD] bg-[#F4F7F6] p-2 text-xs">
        {[
          { num: 1, label: 'Training & Company' },
          { num: 2, label: 'Skills & Documents' },
          { num: 3, label: 'Review & Submit' },
        ].map((item) => (
          <div
            key={item.num}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-md px-2 py-1.5 font-medium ${
              step === item.num
                ? 'bg-[#0F766E] text-[#FFFFFF]'
                : step > item.num
                  ? 'bg-[#E6F5F3] text-[#0F766E]'
                  : 'text-[#5A7270]'
            }`}
          >
            <span>{item.num}.</span>
            <span className="truncate">{item.label}</span>
          </div>
        ))}
      </div>

      {step === 1 && (
        <div className="space-y-5">
          <PrefilledStudentSection student={student} />

          <FormSection
            title="2. Training Duration & Type"
            description="Official Sl. 3 Points: 5–9 physical days = 10 pts; ≥ 10 physical days = 25 pts (Max 50 pts). Internship with Job maps to Sl. 4 (100 pts)."
          >
            <div>
              <label className={labelClass}>From Date *</label>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className={inputClass}
              />
              {errors.fromDate && <p className="mt-1 text-xs text-[#DC2626]">{errors.fromDate}</p>}
            </div>

            <div>
              <label className={labelClass}>To Date *</label>
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className={inputClass}
              />
              {errors.toDate && <p className="mt-1 text-xs text-[#DC2626]">{errors.toDate}</p>}
            </div>

            <div>
              <label className={labelClass}>Total Number of Days *</label>
              <input
                type="number"
                min={1}
                value={totalDays}
                onChange={(e) => setTotalDays(Number(e.target.value))}
                className={inputClass}
              />
              {errors.totalDays && (
                <p className="mt-1 text-xs text-[#DC2626]">{errors.totalDays}</p>
              )}
            </div>

            <div>
              <label className={labelClass}>Type *</label>
              <select
                value={trainingType}
                onChange={(e) => setTrainingType(e.target.value as Form3IPTData['trainingType'])}
                className={inputClass}
              >
                <option value="In-Plant Training">In-Plant Training</option>
                <option value="Internship">Internship</option>
                <option value="Other">Other</option>
              </select>
            </div>

            {trainingType === 'Other' && (
              <div className="sm:col-span-2">
                <label className={labelClass}>Specify Other Training Type (Optional)</label>
                <input
                  type="text"
                  value={otherTrainingType}
                  onChange={(e) => setOtherTrainingType(e.target.value)}
                  placeholder="Specify training type if Other"
                  className={inputClass}
                />
              </div>
            )}
          </FormSection>

          <FormSection title="3. Company / Industry Details">
            <div>
              <label className={labelClass}>Name of Company / Industry *</label>
              <input
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="e.g. CODEBIND TECHNOLOGIES"
                className={inputClass}
              />
              {errors.companyName && (
                <p className="mt-1 text-xs text-[#DC2626]">{errors.companyName}</p>
              )}
            </div>

            <div>
              <label className={labelClass}>Place *</label>
              <input
                type="text"
                value={place}
                onChange={(e) => setPlace(e.target.value)}
                placeholder="e.g. Chennai / Coimbatore / Erode"
                className={inputClass}
              />
              {errors.place && <p className="mt-1 text-xs text-[#DC2626]">{errors.place}</p>}
            </div>

            <div className="sm:col-span-2">
              <label className={labelClass}>Address of Company *</label>
              <input
                type="text"
                value={companyAddress}
                onChange={(e) => setCompanyAddress(e.target.value)}
                placeholder="Complete postal address of the company"
                className={inputClass}
              />
              {errors.companyAddress && (
                <p className="mt-1 text-xs text-[#DC2626]">{errors.companyAddress}</p>
              )}
            </div>

            <div>
              <label className={labelClass}>Type of Industry *</label>
              <select
                value={industryType}
                onChange={(e) => setIndustryType(e.target.value as Form3IndustryType)}
                className={inputClass}
              >
                {INDUSTRY_TYPES.map((ind) => (
                  <option key={ind} value={ind}>
                    {ind}
                  </option>
                ))}
              </select>
            </div>

            {industryType === 'Other' && (
              <div>
                <label className={labelClass}>Specify Industry Type (Optional)</label>
                <input
                  type="text"
                  value={otherIndustryType}
                  onChange={(e) => setOtherIndustryType(e.target.value)}
                  placeholder="Specify industry sector"
                  className={inputClass}
                />
              </div>
            )}

            <div>
              <label className={labelClass}>Company Contact Person Name *</label>
              <input
                type="text"
                value={contactPersonName}
                onChange={(e) => setContactPersonName(e.target.value)}
                placeholder="Mentor / HR Name"
                className={inputClass}
              />
              {errors.contactPersonName && (
                <p className="mt-1 text-xs text-[#DC2626]">{errors.contactPersonName}</p>
              )}
            </div>

            <div>
              <label className={labelClass}>Company Contact Person Contact Number *</label>
              <input
                type="tel"
                value={contactPersonPhone}
                onChange={(e) => setContactPersonPhone(e.target.value)}
                placeholder="Contact phone number"
                className={inputClass}
              />
              {errors.contactPersonPhone && (
                <p className="mt-1 text-xs text-[#DC2626]">{errors.contactPersonPhone}</p>
              )}
            </div>
          </FormSection>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                if (validateStep1()) setStep(2);
              }}
              className="rounded-lg bg-[#0F766E] px-5 py-2.5 text-sm font-medium text-[#FFFFFF] hover:bg-[#115E59]"
            >
              Continue to Skills &amp; Documents
            </button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-5">
          <FormSection title="4. Skills & Internship Particulars">
            <div className="sm:col-span-2">
              <label className={labelClass}>Skills Acquired *</label>
              <input
                type="text"
                value={skillsAcquired}
                onChange={(e) => setSkillsAcquired(e.target.value)}
                placeholder="e.g. Full Stack Development, React, SQL"
                className={inputClass}
              />
              {errors.skillsAcquired && (
                <p className="mt-1 text-xs text-[#DC2626]">{errors.skillsAcquired}</p>
              )}
            </div>

            {trainingType === 'Internship' && (
              <>
                <div>
                  <label className={labelClass}>Stipend (for Internship alone — Optional)</label>
                  <input
                    type="text"
                    value={stipend}
                    onChange={(e) => setStipend(e.target.value)}
                    placeholder="e.g. ₹8,000 / month or Unpaid"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Only Internship / Internship with Job *</label>
                  <select
                    value={internshipEmploymentType}
                    onChange={(e) =>
                      setInternshipEmploymentType(
                        e.target.value as 'Only Internship' | 'Internship with Job'
                      )
                    }
                    className={inputClass}
                  >
                    <option value="Only Internship">Only Internship</option>
                    <option value="Internship with Job">Internship with Job</option>
                  </select>
                </div>
              </>
            )}
          </FormSection>

          <FormSection title="5. Document Uploads">
            <div className="sm:col-span-2">
              <FileUploadZone
                label="Geotagged Photos"
                helperText="Upload minimum 2 to 3 original workplace geotagged photographs (EXIF geolocation metadata is preserved)."
                role="photo"
                rule={UPLOAD_RULES.form3GeotaggedPhotos}
                required
                files={photos}
                onChange={setPhotos}
                onPreview={onPreviewAttachment}
                error={errors.photos}
              />
            </div>

            <div className="sm:col-span-2">
              <FileUploadZone
                label="Certificate"
                role="certificate"
                rule={UPLOAD_RULES.form3Certificate}
                required
                files={certificates}
                onChange={setCertificates}
                onPreview={onPreviewAttachment}
                error={errors.certificates}
              />
            </div>

            <div className="sm:col-span-2">
              <FileUploadZone
                label="Report Upload"
                helperText="Upload the signed report after obtaining the required company, faculty and HOD signatures."
                role="report"
                rule={UPLOAD_RULES.form3SignedReport}
                required
                files={reports}
                onChange={setReports}
                onPreview={onPreviewAttachment}
                error={errors.reports}
              />
            </div>
          </FormSection>

          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="rounded-lg border border-[#CFE0DD] bg-[#FFFFFF] px-4 py-2 text-xs font-medium text-[#132625] hover:bg-[#E6F0EE]"
            >
              Back
            </button>
            <button
              type="button"
              onClick={() => {
                if (validateStep2()) setStep(3);
              }}
              className="rounded-lg bg-[#0F766E] px-5 py-2.5 text-sm font-medium text-[#FFFFFF] hover:bg-[#115E59]"
            >
              Review Before Submit
            </button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-5">
          <div className="rounded-xl border border-[#99DFD6] bg-[#E6F5F3]/55 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#0F766E]">
              <CheckCircle2 className="h-4 w-4" />
              Review Your {trainingType} Submission
            </div>
            <dl className="mt-3 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
              <div>
                <dt className="text-[#5A7270]">Company / Industry</dt>
                <dd className="font-semibold text-[#132625]">
                  {companyName} ({place}) — {industryType}
                </dd>
              </div>
              <div>
                <dt className="text-[#5A7270]">Duration</dt>
                <dd className="font-semibold text-[#132625]">
                  {fromDate} to {toDate} ({totalDays} days)
                </dd>
              </div>
              <div>
                <dt className="text-[#5A7270]">Skills Acquired</dt>
                <dd className="font-semibold text-[#132625]">{skillsAcquired}</dd>
              </div>
              <div>
                <dt className="text-[#5A7270]">Attached Documents</dt>
                <dd className="font-semibold text-[#132625]">
                  {photos.length} Geotagged Photos · {certificates.length} Certificate PDF ·{' '}
                  {reports.length} Signed Report PDF
                </dd>
              </div>
            </dl>
          </div>

          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="rounded-lg border border-[#CFE0DD] bg-[#FFFFFF] px-4 py-2 text-xs font-medium text-[#132625] hover:bg-[#E6F0EE]"
            >
              Edit Details
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleFinalSubmit()}
              className="rounded-lg bg-[#0F766E] px-5 py-2.5 text-sm font-medium text-[#FFFFFF] transition hover:bg-[#115E59] disabled:opacity-60"
            >
              {submitting ? 'Uploading & Submitting...' : 'Confirm & Submit for Verification'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
