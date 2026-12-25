import React, { useEffect, useState } from 'react';
import { FormSection, inputClass, labelClass, PrefilledStudentSection } from './FormFieldHelpers';
import { FileUploadZone } from '../upload/FileUploadZone';
import type { Student } from '../../types/student';
import type {
  Form4MembershipData,
  SubmissionAttachment,
  SubmissionFormData,
} from '../../types/submission';
import { UPLOAD_RULES } from '../../utils/validators';

interface Form4MembershipProps {
  student: Student;
  onSubmit: (formData: SubmissionFormData, attachments: SubmissionAttachment[]) => Promise<void>;
  onPreviewAttachment: (att: SubmissionAttachment) => void;
  onLivePreviewChange: (formData: SubmissionFormData) => void;
  submitting: boolean;
}

export const Form4Membership: React.FC<Form4MembershipProps> = ({
  student,
  onSubmit,
  onPreviewAttachment,
  onLivePreviewChange,
  submitting,
}) => {
  const [organizationName, setOrganizationName] = useState('');
  const [position, setPosition] = useState<Form4MembershipData['position']>('Member');
  const [leadershipPositionDetail, setLeadershipPositionDetail] = useState('');
  const [socialActivityDetails, setSocialActivityDetails] = useState('');
  const [certificates, setCertificates] = useState<SubmissionAttachment[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const buildPayload = (): Form4MembershipData => ({
    formCategory: 'form-4-membership',
    email: student.email,
    registerNumber: student.registerNumber,
    studentName: student.name,
    semester: student.semester,
    year: student.year,
    section: student.section,
    organizationName,
    position,
    leadershipPositionDetail:
      position === 'Other applicable leadership positions' && leadershipPositionDetail.trim()
        ? leadershipPositionDetail
        : undefined,
    socialActivityDetails: socialActivityDetails.trim() ? socialActivityDetails : undefined,
    date: new Date().toISOString().slice(0, 10),
  });

  useEffect(() => {
    onLivePreviewChange(buildPayload());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [organizationName, position, leadershipPositionDetail, socialActivityDetails]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!organizationName.trim()) {
      nextErrors.organizationName = 'Cell / Club / Society Name / NCC / NSS is required.';
    }
    if (
      position === 'Other applicable leadership positions' &&
      !leadershipPositionDetail.trim()
    ) {
      nextErrors.leadershipDetail =
        'Please specify the leadership / organizing position (e.g., Treasurer, Joint Secretary, EC Member, Class Representative).';
    }
    if (certificates.length === 0) {
      nextErrors.certificate = 'Certificate Upload (PDF, max 1 MB) is required.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    await onSubmit(buildPayload(), certificates);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="rounded-lg border border-[#99DFD6] bg-[#E6F5F3]/70 px-4 py-2.5 text-xs text-[#0F766E]">
        <strong>Official Form:</strong> SAP – 4) Membership / Leadership / Organizing Events / Social Activities
      </div>

      <PrefilledStudentSection student={student} />

      <FormSection title="2. Membership, Leadership & Social Activity Details">
        <div className="sm:col-span-2">
          <label className={labelClass}>Cell / Club / Society Name / NCC / NSS *</label>
          <input
            type="text"
            value={organizationName}
            onChange={(e) => setOrganizationName(e.target.value)}
            placeholder="e.g. CSI, ISTE, Coding Club, Red Ribbon Club, NCC, NSS"
            className={inputClass}
          />
          {errors.organizationName && (
            <p className="mt-1 text-xs text-[#DC2626]">{errors.organizationName}</p>
          )}
        </div>

        <div className="sm:col-span-2">
          <label className={labelClass}>Position *</label>
          <select
            value={position}
            onChange={(e) => setPosition(e.target.value as Form4MembershipData['position'])}
            className={inputClass}
          >
            <option value="Member">Member</option>
            <option value="Chairman">Chairman</option>
            <option value="Secretary">Secretary</option>
            <option value="Other applicable leadership positions">
              Other applicable leadership positions
            </option>
          </select>
          <p className="mt-1.5 rounded-md border border-[#DFECEA] bg-[#FFFFFF] px-3 py-2 text-[11px] leading-relaxed text-[#3F5755]">
            Enter your position appropriately (Chairman, Secretary, Treasurer, Joint Secretary,
            Vice Chairman, EC Member, Class / Placement / Cell / IV / IPT Coordinator, etc.).{' '}
            <strong className="text-[#132625]">
              If you are only a member, you must select Member.
            </strong>
          </p>
        </div>

        {position === 'Other applicable leadership positions' && (
          <div className="sm:col-span-2">
            <label className={labelClass}>Specify Leadership / Organizing Position *</label>
            <input
              type="text"
              value={leadershipPositionDetail}
              onChange={(e) => setLeadershipPositionDetail(e.target.value)}
              placeholder="e.g. Treasurer, Joint Secretary, EC Member, Class Representative, Placement Coordinator, IV Coordinator"
              className={inputClass}
            />
            {errors.leadershipDetail && (
              <p className="mt-1 text-xs text-[#DC2626]">{errors.leadershipDetail}</p>
            )}
          </div>
        )}

        <div className="sm:col-span-2">
          <label className={labelClass}>
            Details of Social Activities carried out through NSS or NCC (Optional)
          </label>
          <textarea
            rows={3}
            value={socialActivityDetails}
            onChange={(e) => setSocialActivityDetails(e.target.value)}
            placeholder="Leave blank if not applicable; otherwise enter NSS/NCC camp, blood donation, or social service details and duration."
            className={inputClass}
          />
        </div>
      </FormSection>

      <FormSection title="3. Certificate Upload">
        <div className="sm:col-span-2">
          <FileUploadZone
            label="Certificate Upload"
            role="certificate"
            rule={UPLOAD_RULES.form4Certificate}
            required
            files={certificates}
            onChange={setCertificates}
            onPreview={onPreviewAttachment}
            error={errors.certificate}
          />
        </div>
      </FormSection>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={submitting}
          className="rounded-lg bg-[#0F766E] px-5 py-2.5 text-sm font-medium text-[#FFFFFF] transition hover:bg-[#115E59] disabled:opacity-60"
        >
          {submitting ? 'Submitting...' : 'Submit Record for Verification'}
        </button>
      </div>
    </form>
  );
};
