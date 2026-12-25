import React, { useEffect, useState } from 'react';
import { FormSection, inputClass, labelClass, PrefilledStudentSection } from './FormFieldHelpers';
import { FileUploadZone } from '../upload/FileUploadZone';
import type { Student } from '../../types/student';
import type {
  Form5ClassificationType,
  Form5ResearchData,
  SubmissionAttachment,
  SubmissionFormData,
} from '../../types/submission';
import { UPLOAD_RULES } from '../../utils/validators';

interface Form5ResearchProps {
  student: Student;
  onSubmit: (formData: SubmissionFormData, attachments: SubmissionAttachment[]) => Promise<void>;
  onPreviewAttachment: (att: SubmissionAttachment) => void;
  onLivePreviewChange: (formData: SubmissionFormData) => void;
  submitting: boolean;
}

const CLASSIFICATION_OPTIONS: Form5ClassificationType[] = [
  'SCI Indexed Journal',
  'Web of Science / Scopus Journal / Conference',
  'Other Journal / Conference',
  'Patent',
  'Copyright',
];

function getAllowedStages(
  classification: Form5ClassificationType
): Array<Form5ResearchData['stage']> {
  switch (classification) {
    case 'SCI Indexed Journal':
    case 'Web of Science / Scopus Journal / Conference':
    case 'Other Journal / Conference':
      return ['Submitted', 'Published'];
    case 'Patent':
      return ['Applied', 'Published', 'Obtained'];
    case 'Copyright':
      return ['Applied', 'Obtained'];
  }
}

export const Form5Research: React.FC<Form5ResearchProps> = ({
  student,
  onSubmit,
  onPreviewAttachment,
  onLivePreviewChange,
  submitting,
}) => {
  const [classificationType, setClassificationType] =
    useState<Form5ClassificationType>('SCI Indexed Journal');
  const [stage, setStage] = useState<Form5ResearchData['stage']>('Submitted');
  const [title, setTitle] = useState('');
  const [publicationOrRegistryName, setPublicationOrRegistryName] = useState('');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [date, setDate] = useState('');
  const [files, setFiles] = useState<SubmissionAttachment[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const allowedStages = getAllowedStages(classificationType);
  const isIpType = classificationType === 'Patent' || classificationType === 'Copyright';
  const requiresRefNumber = isIpType || stage === 'Published';

  const buildPayload = (): Form5ResearchData => ({
    formCategory: 'form-5-research',
    email: student.email,
    registerNumber: student.registerNumber,
    studentName: student.name,
    semester: student.semester,
    year: student.year,
    section: student.section,
    classificationType,
    stage,
    title,
    publicationOrRegistryName,
    referenceNumber: referenceNumber.trim() ? referenceNumber.trim() : undefined,
    date,
  });

  useEffect(() => {
    onLivePreviewChange(buildPayload());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [classificationType, stage, title]);

  const handleClassificationChange = (nextType: Form5ClassificationType) => {
    setClassificationType(nextType);
    const stages = getAllowedStages(nextType);
    setStage(stages[0]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!title.trim()) {
      nextErrors.title = `Title of ${isIpType ? classificationType : 'Paper'} is required.`;
    }
    if (!publicationOrRegistryName.trim()) {
      nextErrors.pubName = isIpType
        ? 'Patent / Copyright Registry Office (e.g. Indian Patent Office) is required.'
        : 'Journal / Conference Name is required.';
    }
    if (requiresRefNumber && !referenceNumber.trim()) {
      nextErrors.refNum = isIpType
        ? 'Application / Diary / Grant Number is required.'
        : 'DOI / ISSN / Volume reference is required for published papers.';
    }
    if (!date) nextErrors.date = 'Date is required.';
    if (files.length === 0) {
      nextErrors.files = 'Supporting PDF proof (acknowledgement, paper, or grant receipt) is required.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    await onSubmit(buildPayload(), files);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="rounded-lg border border-[#99DFD6] bg-[#E6F5F3]/70 px-4 py-2.5 text-xs text-[#0F766E]">
        <strong>Official Form:</strong> SAP – 5) Research Paper / Patent / Copyright (Category Sl. 2 · Max 100 pts)
      </div>

      <PrefilledStudentSection student={student} />

      <FormSection
        title="2. Research Publication / IP Classification"
        description="Official Sl. 2 Points: SCI (Submitted 10 / Published 50), WOS/Scopus (Submitted 10 / Published 30), Other Journal/Conf (5), Patent (Applied 10 / Published 20 / Obtained 100), Copyright (Applied 5 / Obtained 10)."
      >
        <div>
          <label className={labelClass}>Classification *</label>
          <select
            value={classificationType}
            onChange={(e) =>
              handleClassificationChange(e.target.value as Form5ClassificationType)
            }
            className={inputClass}
          >
            {CLASSIFICATION_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className={labelClass}>Status / Stage *</label>
          <select
            value={stage}
            onChange={(e) => setStage(e.target.value as Form5ResearchData['stage'])}
            className={inputClass}
          >
            {allowedStages.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-2">
          <label className={labelClass}>
            {isIpType
              ? `Title of ${classificationType} *`
              : 'Title of Research Paper *'}
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Enter exact title shown on manuscript / filing receipt"
            className={inputClass}
          />
          {errors.title && <p className="mt-1 text-xs text-[#DC2626]">{errors.title}</p>}
        </div>

        <div>
          <label className={labelClass}>
            {isIpType ? 'Patent / Copyright Office *' : 'Journal / Conference Name *'}
          </label>
          <input
            type="text"
            value={publicationOrRegistryName}
            onChange={(e) => setPublicationOrRegistryName(e.target.value)}
            placeholder={
              isIpType
                ? 'e.g. Intellectual Property India'
                : 'e.g. IEEE Access / Springer LNCS'
            }
            className={inputClass}
          />
          {errors.pubName && <p className="mt-1 text-xs text-[#DC2626]">{errors.pubName}</p>}
        </div>

        <div>
          <label className={labelClass}>
            {isIpType
              ? 'Application / Diary / Patent Number *'
              : `DOI / ISSN / Manuscript ID ${requiresRefNumber ? '*' : '(Optional)'}`}
          </label>
          <input
            type="text"
            value={referenceNumber}
            onChange={(e) => setReferenceNumber(e.target.value)}
            placeholder={
              isIpType ? 'e.g. App No. 202641048219' : 'e.g. 10.1109/ACCESS.2026.12345'
            }
            className={inputClass}
          />
          {errors.refNum && <p className="mt-1 text-xs text-[#DC2626]">{errors.refNum}</p>}
        </div>

        <div>
          <label className={labelClass}>
            {stage === 'Submitted' || stage === 'Applied'
              ? 'Submission / Filing Date *'
              : 'Publication / Grant Date *'}
          </label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className={inputClass}
          />
          {errors.date && <p className="mt-1 text-xs text-[#DC2626]">{errors.date}</p>}
        </div>
      </FormSection>

      <FormSection title="3. Supporting Evidence (PDF)">
        <div className="sm:col-span-2">
          <FileUploadZone
            label="Submission Proof / Published Paper / Patent or Copyright Certificate"
            role="supporting"
            rule={UPLOAD_RULES.form5Research}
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
          {submitting ? 'Submitting...' : 'Submit Research / IP Record for Verification'}
        </button>
      </div>
    </form>
  );
};
