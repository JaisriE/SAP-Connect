import React, { useEffect, useState } from 'react';
import { FormSection, inputClass, labelClass, PrefilledStudentSection } from './FormFieldHelpers';
import { FileUploadZone } from '../upload/FileUploadZone';
import type { Student } from '../../types/student';
import type {
  Form1EventData,
  SubmissionAttachment,
  SubmissionFormData,
} from '../../types/submission';
import { UPLOAD_RULES } from '../../utils/validators';

interface Form1EventsProps {
  student: Student;
  onSubmit: (formData: SubmissionFormData, attachments: SubmissionAttachment[]) => Promise<void>;
  onPreviewAttachment: (att: SubmissionAttachment) => void;
  onLivePreviewChange: (formData: SubmissionFormData) => void;
  submitting: boolean;
}

export const Form1Events: React.FC<Form1EventsProps> = ({
  student,
  onSubmit,
  onPreviewAttachment,
  onLivePreviewChange,
  submitting,
}) => {
  const [eventType, setEventType] =
    useState<Form1EventData['eventType']>('Paper Presentation');
  const [date, setDate] = useState('');
  const [insideOutside, setInsideOutside] = useState<'Inside' | 'Outside'>('Outside');
  const [level, setLevel] = useState<'National Level' | 'International Level'>('National Level');
  const [institutionType, setInstitutionType] = useState<
    'Premier Institution' | 'Non-Premier Institution'
  >('Non-Premier Institution');
  const [collegeName, setCollegeName] = useState('');
  const [title, setTitle] = useState('');
  const [prizeWon, setPrizeWon] = useState<Form1EventData['prizeWon']>('Participated');
  const [certificates, setCertificates] = useState<SubmissionAttachment[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const buildPayload = (): Form1EventData => ({
    formCategory: 'form-1-events',
    email: student.email,
    registerNumber: student.registerNumber,
    studentName: student.name,
    semester: student.semester,
    year: student.year,
    section: student.section,
    eventType,
    date,
    insideOutside,
    level,
    institutionType,
    collegeName:
      insideOutside === 'Inside' && !collegeName.trim()
        ? 'Kongu Engineering College'
        : collegeName,
    title,
    prizeWon,
  });

  useEffect(() => {
    onLivePreviewChange(buildPayload());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventType, insideOutside, level, institutionType, prizeWon]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!date) nextErrors.date = 'Date is required.';
    if (insideOutside === 'Outside' && !collegeName.trim()) {
      nextErrors.collegeName = 'Name of the College is required.';
    }
    if (!title.trim()) {
      nextErrors.title = 'Title of Paper / Project / Hackathon / Contest / Event Name is required.';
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
        <strong>Official Form:</strong> SAP – 1) Paper/Project/Hackathon/Contest/Techno Managerial Events
      </div>

      <PrefilledStudentSection student={student} />

      <FormSection title="2. Event Particulars">
        <div>
          <label className={labelClass}>Type *</label>
          <select
            value={eventType}
            onChange={(e) => setEventType(e.target.value as Form1EventData['eventType'])}
            className={inputClass}
          >
            <option value="Paper Presentation">Paper Presentation</option>
            <option value="Project Presentation">Project Presentation</option>
            <option value="Hackathon">Hackathon</option>
            <option value="Contest">Contest</option>
            <option value="Techno Managerial Events">Techno Managerial Events</option>
          </select>
        </div>

        <div>
          <label className={labelClass}>Date *</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className={inputClass}
          />
          {errors.date && <p className="mt-1 text-xs text-[#DC2626]">{errors.date}</p>}
        </div>

        <div>
          <label className={labelClass}>Inside / Outside *</label>
          <select
            value={insideOutside}
            onChange={(e) => {
              const val = e.target.value as 'Inside' | 'Outside';
              setInsideOutside(val);
              if (val === 'Inside') {
                setCollegeName('Kongu Engineering College');
              } else if (collegeName === 'Kongu Engineering College') {
                setCollegeName('');
              }
            }}
            className={inputClass}
          >
            <option value="Inside">Inside</option>
            <option value="Outside">Outside</option>
          </select>
        </div>

        <div>
          <label className={labelClass}>National Level / International Level *</label>
          <select
            value={level}
            onChange={(e) =>
              setLevel(e.target.value as 'National Level' | 'International Level')
            }
            className={inputClass}
          >
            <option value="National Level">National Level</option>
            <option value="International Level">International Level</option>
          </select>
        </div>

        <div className="sm:col-span-2">
          <label className={labelClass}>Premier Institution / Non-Premier Institution *</label>
          <select
            value={institutionType}
            onChange={(e) =>
              setInstitutionType(
                e.target.value as 'Premier Institution' | 'Non-Premier Institution'
              )
            }
            className={inputClass}
          >
            <option value="Premier Institution">Premier Institution</option>
            <option value="Non-Premier Institution">Non-Premier Institution</option>
          </select>
          <p className="mt-1.5 rounded-md border border-[#DFECEA] bg-[#FFFFFF] px-3 py-2 text-[11px] leading-relaxed text-[#3F5755]">
            Premier institutions include IITs, NITs, Government Colleges, PSG, etc.
            <br />
            Non-Premier institutions include other colleges.
          </p>
        </div>

        <div className="sm:col-span-2">
          <label className={labelClass}>Name of the College *</label>
          <input
            type="text"
            value={insideOutside === 'Inside' ? 'Kongu Engineering College' : collegeName}
            onChange={(e) => setCollegeName(e.target.value)}
            disabled={insideOutside === 'Inside'}
            placeholder="Enter college / institution name"
            className={inputClass}
          />
          {errors.collegeName && (
            <p className="mt-1 text-xs text-[#DC2626]">{errors.collegeName}</p>
          )}
        </div>

        <div className="sm:col-span-2">
          <label className={labelClass}>
            Title of Paper / Project / Hackathon / Contest / Event Name *
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Enter exact title shown on certificate"
            className={inputClass}
          />
          {errors.title && <p className="mt-1 text-xs text-[#DC2626]">{errors.title}</p>}
        </div>

        <div className="sm:col-span-2">
          <label className={labelClass}>Prize won, if any *</label>
          <select
            value={prizeWon}
            onChange={(e) => setPrizeWon(e.target.value as Form1EventData['prizeWon'])}
            className={inputClass}
          >
            <option value="Participated">Participated</option>
            <option value="Ist Prize">Ist Prize</option>
            <option value="2nd Prize">2nd Prize</option>
            <option value="3rd Prize">3rd Prize</option>
          </select>
        </div>
      </FormSection>

      <FormSection title="3. Certificate Upload">
        <div className="sm:col-span-2">
          <FileUploadZone
            label="Certificate Upload"
            role="certificate"
            rule={UPLOAD_RULES.form1Certificate}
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
          {submitting ? 'Submitting...' : 'Submit Activity for Verification'}
        </button>
      </div>
    </form>
  );
};
