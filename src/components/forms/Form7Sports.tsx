import React, { useEffect, useState } from 'react';
import { FormSection, inputClass, labelClass, PrefilledStudentSection } from './FormFieldHelpers';
import { FileUploadZone } from '../upload/FileUploadZone';
import type { Student } from '../../types/student';
import type {
  Form7SportsData,
  SubmissionAttachment,
  SubmissionFormData,
} from '../../types/submission';
import { UPLOAD_RULES } from '../../utils/validators';

interface Form7SportsProps {
  student: Student;
  onSubmit: (formData: SubmissionFormData, attachments: SubmissionAttachment[]) => Promise<void>;
  onPreviewAttachment: (att: SubmissionAttachment) => void;
  onLivePreviewChange: (formData: SubmissionFormData) => void;
  submitting: boolean;
}

export const Form7Sports: React.FC<Form7SportsProps> = ({
  student,
  onSubmit,
  onPreviewAttachment,
  onLivePreviewChange,
  submitting,
}) => {
  const [sportName, setSportName] = useState('');
  const [tournamentName, setTournamentName] = useState('');
  const [date, setDate] = useState('');
  const [venue, setVenue] = useState('');
  const [teamOrIndividual, setTeamOrIndividual] = useState<'Individual' | 'Team'>('Individual');
  const [participationLevel, setParticipationLevel] =
    useState<Form7SportsData['participationLevel']>('Inside');
  const [prizeWon, setPrizeWon] = useState<Form7SportsData['prizeWon']>('Participated');
  const [prizeDetails, setPrizeDetails] = useState('');
  const [certificates, setCertificates] = useState<SubmissionAttachment[]>([]);
  const [supporting, setSupporting] = useState<SubmissionAttachment[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const buildPayload = (): Form7SportsData => ({
    formCategory: 'form-7-sports',
    email: student.email,
    registerNumber: student.registerNumber,
    studentName: student.name,
    semester: student.semester,
    year: student.year,
    section: student.section,
    sportName,
    tournamentName,
    date,
    venue,
    teamOrIndividual,
    participationLevel,
    prizeWon,
    prizeDetails: prizeWon !== 'Participated' && prizeDetails.trim() ? prizeDetails.trim() : undefined,
  });

  useEffect(() => {
    onLivePreviewChange(buildPayload());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [participationLevel, prizeWon]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!sportName.trim()) nextErrors.sportName = 'Sport / Game name is required.';
    if (!tournamentName.trim()) nextErrors.tournament = 'Tournament / Meet name is required.';
    if (!date) nextErrors.date = 'Tournament date is required.';
    if (!venue.trim()) nextErrors.venue = 'Venue / Organizing Body is required.';
    if (prizeWon !== 'Participated' && !prizeDetails.trim()) {
      nextErrors.prizeDetails = 'Please specify prize / medal / podium details.';
    }
    if (certificates.length === 0) {
      nextErrors.certificate = 'Sports Certificate Upload (PDF, max 1 MB) is required.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    await onSubmit(buildPayload(), [...certificates, ...supporting]);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="rounded-lg border border-[#99DFD6] bg-[#E6F5F3]/70 px-4 py-2.5 text-xs text-[#0F766E]">
        <strong>Official Form:</strong> SAP – 7) Sports &amp; Games (Category Sl. 6 · Max 100 pts)
      </div>

      <PrefilledStudentSection student={student} />

      <FormSection
        title="2. Sports & Games Participation Details"
        description="Official Sl. 6 Points: Participated (Inside 2, Zone/Outside 10, State/Inter-Zone 20, National/International 50/100) · Prizes (Inside 5, Zone/Outside 20, State/Inter-Zone 40, National/International 100). Prizes replace participation points."
      >
        <div>
          <label className={labelClass}>Sport / Game Name *</label>
          <input
            type="text"
            value={sportName}
            onChange={(e) => setSportName(e.target.value)}
            placeholder="e.g. Badminton Singles / Athletics 400m / Chess"
            className={inputClass}
          />
          {errors.sportName && <p className="mt-1 text-xs text-[#DC2626]">{errors.sportName}</p>}
        </div>

        <div>
          <label className={labelClass}>Tournament / Event Name *</label>
          <input
            type="text"
            value={tournamentName}
            onChange={(e) => setTournamentName(e.target.value)}
            placeholder="e.g. Anna University Zone-XI Sports Meet"
            className={inputClass}
          />
          {errors.tournament && (
            <p className="mt-1 text-xs text-[#DC2626]">{errors.tournament}</p>
          )}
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
          <label className={labelClass}>Venue / Organizing Authority *</label>
          <input
            type="text"
            value={venue}
            onChange={(e) => setVenue(e.target.value)}
            placeholder="e.g. KEC Sports Complex / Anna University"
            className={inputClass}
          />
          {errors.venue && <p className="mt-1 text-xs text-[#DC2626]">{errors.venue}</p>}
        </div>

        <div>
          <label className={labelClass}>Participation Format *</label>
          <select
            value={teamOrIndividual}
            onChange={(e) => setTeamOrIndividual(e.target.value as 'Individual' | 'Team')}
            className={inputClass}
          >
            <option value="Individual">Individual Event</option>
            <option value="Team">Team Event</option>
          </select>
        </div>

        <div>
          <label className={labelClass}>Participation Level *</label>
          <select
            value={participationLevel}
            onChange={(e) =>
              setParticipationLevel(e.target.value as Form7SportsData['participationLevel'])
            }
            className={inputClass}
          >
            <option value="Inside">Inside</option>
            <option value="Zone / Outside">Zone / Outside</option>
            <option value="State / Inter-Zone">State / Inter-Zone</option>
            <option value="National">National</option>
            <option value="International">International</option>
          </select>
        </div>

        <div className="sm:col-span-2">
          <label className={labelClass}>Prize won, if any *</label>
          <select
            value={prizeWon}
            onChange={(e) => setPrizeWon(e.target.value as Form7SportsData['prizeWon'])}
            className={inputClass}
          >
            <option value="Participated">Participated</option>
            <option value="Ist Prize">Ist Prize</option>
            <option value="2nd Prize">2nd Prize</option>
            <option value="3rd Prize">3rd Prize</option>
          </select>
        </div>

        {prizeWon !== 'Participated' && (
          <div className="sm:col-span-2">
            <label className={labelClass}>Prize / Medal Details *</label>
            <input
              type="text"
              value={prizeDetails}
              onChange={(e) => setPrizeDetails(e.target.value)}
              placeholder="e.g. Gold Medal / Winner Trophy in Men Doubles"
              className={inputClass}
            />
            {errors.prizeDetails && (
              <p className="mt-1 text-xs text-[#DC2626]">{errors.prizeDetails}</p>
            )}
          </div>
        )}
      </FormSection>

      <FormSection title="3. Certificate & Supporting Evidence">
        <div className="sm:col-span-2">
          <FileUploadZone
            label="Certificate Upload"
            role="certificate"
            rule={UPLOAD_RULES.form7Certificate}
            required
            files={certificates}
            onChange={setCertificates}
            onPreview={onPreviewAttachment}
            error={errors.certificate}
          />
        </div>
        <div className="sm:col-span-2">
          <FileUploadZone
            label="Supporting Match Photo / Score Sheet (Optional)"
            role="supporting"
            rule={UPLOAD_RULES.form7Supporting}
            files={supporting}
            onChange={setSupporting}
            onPreview={onPreviewAttachment}
          />
        </div>
      </FormSection>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={submitting}
          className="rounded-lg bg-[#0F766E] px-5 py-2.5 text-sm font-medium text-[#FFFFFF] transition hover:bg-[#115E59] disabled:opacity-60"
        >
          {submitting ? 'Submitting...' : 'Submit Sports Record for Verification'}
        </button>
      </div>
    </form>
  );
};
