import React, { useEffect, useState } from 'react';
import { FormSection, inputClass, labelClass, PrefilledStudentSection } from './FormFieldHelpers';
import { FileUploadZone } from '../upload/FileUploadZone';
import type { Student } from '../../types/student';
import type {
  Form2CourseData,
  SubmissionAttachment,
  SubmissionFormData,
} from '../../types/submission';
import { calculateDaysBetween } from '../../utils/formatters';
import { UPLOAD_RULES } from '../../utils/validators';

interface Form2CoursesProps {
  student: Student;
  onSubmit: (formData: SubmissionFormData, attachments: SubmissionAttachment[]) => Promise<void>;
  onPreviewAttachment: (att: SubmissionAttachment) => void;
  onLivePreviewChange: (formData: SubmissionFormData) => void;
  submitting: boolean;
}

export const Form2Courses: React.FC<Form2CoursesProps> = ({
  student,
  onSubmit,
  onPreviewAttachment,
  onLivePreviewChange,
  submitting,
}) => {
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [totalDays, setTotalDays] = useState<number>(10);
  const [courseType, setCourseType] =
    useState<Form2CourseData['courseType']>('Non-formal Course');
  const [otherCourseType, setOtherCourseType] = useState('');
  const [courseTitle, setCourseTitle] = useState('');
  const [facultyIncharges, setFacultyIncharges] = useState('');
  const [industryName, setIndustryName] = useState('');
  const [externalResourcePerson, setExternalResourcePerson] = useState('');
  const [certificates, setCertificates] = useState<SubmissionAttachment[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (fromDate && toDate) {
      const calc = calculateDaysBetween(fromDate, toDate);
      if (calc > 0) setTotalDays(calc);
    }
  }, [fromDate, toDate]);

  const showIndustryFields =
    courseType === '1-Credit Course' || courseType === 'Certification Course';

  const buildPayload = (): Form2CourseData => ({
    formCategory: 'form-2-courses',
    email: student.email,
    registerNumber: student.registerNumber,
    studentName: student.name,
    semester: student.semester,
    year: student.year,
    section: student.section,
    fromDate,
    toDate,
    totalDays,
    courseType,
    otherCourseType: courseType === 'Other' && otherCourseType.trim() ? otherCourseType : undefined,
    courseTitle,
    facultyIncharges,
    industryName: showIndustryFields ? industryName : undefined,
    externalResourcePerson: showIndustryFields ? externalResourcePerson : undefined,
  });

  useEffect(() => {
    onLivePreviewChange(buildPayload());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [totalDays, courseType]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!fromDate) nextErrors.fromDate = 'From Date is required.';
    if (!toDate) nextErrors.toDate = 'To Date is required.';
    if (fromDate && toDate && toDate < fromDate) {
      nextErrors.toDate = 'To Date must be on or after From Date.';
    }
    if (!totalDays || totalDays < 1) {
      nextErrors.totalDays = 'Total Number of Days must be at least 1.';
    }
    if (!courseTitle.trim()) nextErrors.courseTitle = 'Title of Course is required.';
    if (!facultyIncharges.trim()) {
      nextErrors.facultyIncharges = 'Name of Faculty In-charges is required.';
    }
    if (showIndustryFields && !industryName.trim()) {
      nextErrors.industryName = 'Name of Industry is required for 1-Credit / Certification courses.';
    }
    if (showIndustryFields && !externalResourcePerson.trim()) {
      nextErrors.externalResourcePerson =
        'External Resource Person Name is required for 1-Credit / Certification courses.';
    }
    if (certificates.length === 0) {
      nextErrors.certificate = 'Certificate Upload (PDF, up to 5 files, max 1 MB each) is required.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    await onSubmit(buildPayload(), certificates);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="rounded-lg border border-[#99DFD6] bg-[#E6F5F3]/70 px-4 py-2.5 text-xs text-[#0F766E]">
        <strong>Official Form:</strong> SAP – 2) Non-formal / 1-Credit / Certification Courses Attended
      </div>

      <PrefilledStudentSection student={student} />

      <FormSection
        title="2. Course Duration & Particulars"
        description="Per SAP Sl. 3 rules, Non-Credit VAC / Non-Formal Courses require minimum 10 physical days (25 pts upon coordinator verification)."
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
          {errors.totalDays && <p className="mt-1 text-xs text-[#DC2626]">{errors.totalDays}</p>}
        </div>

        <div>
          <label className={labelClass}>Type of Course *</label>
          <select
            value={courseType}
            onChange={(e) => setCourseType(e.target.value as Form2CourseData['courseType'])}
            className={inputClass}
          >
            <option value="Non-formal Course">Non-formal Course</option>
            <option value="1-Credit Course">1-Credit Course</option>
            <option value="Certification Course">Certification Course</option>
            <option value="Other">Other</option>
          </select>
        </div>

        {courseType === 'Other' && (
          <div className="sm:col-span-2">
            <label className={labelClass}>Specify Other Course Type (Optional)</label>
            <input
              type="text"
              value={otherCourseType}
              onChange={(e) => setOtherCourseType(e.target.value)}
              placeholder="Specify course category if Other"
              className={inputClass}
            />
          </div>
        )}

        <div className="sm:col-span-2">
          <label className={labelClass}>Title of Course *</label>
          <input
            type="text"
            value={courseTitle}
            onChange={(e) => setCourseTitle(e.target.value)}
            placeholder="e.g. MACHINE LEARNING AND DEEP LEARNING USING PYTHON"
            className={inputClass}
          />
          {errors.courseTitle && (
            <p className="mt-1 text-xs text-[#DC2626]">{errors.courseTitle}</p>
          )}
        </div>

        <div className="sm:col-span-2">
          <label className={labelClass}>Name of Faculty In-charges *</label>
          <input
            type="text"
            value={facultyIncharges}
            onChange={(e) => setFacultyIncharges(e.target.value)}
            placeholder="e.g. Dr. S. Malliga, Dr. P. S. Nandhini"
            className={inputClass}
          />
          {errors.facultyIncharges && (
            <p className="mt-1 text-xs text-[#DC2626]">{errors.facultyIncharges}</p>
          )}
        </div>

        {showIndustryFields && (
          <>
            <div>
              <label className={labelClass}>
                Name of Industry (for 1-Credit &amp; Certification courses) *
              </label>
              <input
                type="text"
                value={industryName}
                onChange={(e) => setIndustryName(e.target.value)}
                placeholder="e.g. Zoho Corporation / Durga Infotech"
                className={inputClass}
              />
              {errors.industryName && (
                <p className="mt-1 text-xs text-[#DC2626]">{errors.industryName}</p>
              )}
            </div>

            <div>
              <label className={labelClass}>
                External Resource Person Name (for 1-Credit &amp; Certification courses) *
              </label>
              <input
                type="text"
                value={externalResourcePerson}
                onChange={(e) => setExternalResourcePerson(e.target.value)}
                placeholder="e.g. Mr. Arunkumar M"
                className={inputClass}
              />
              {errors.externalResourcePerson && (
                <p className="mt-1 text-xs text-[#DC2626]">{errors.externalResourcePerson}</p>
              )}
            </div>
          </>
        )}
      </FormSection>

      <FormSection title="3. Certificate Upload">
        <div className="sm:col-span-2">
          <FileUploadZone
            label="Certificate Upload"
            role="certificate"
            rule={UPLOAD_RULES.form2Certificates}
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
          {submitting ? 'Submitting...' : 'Submit Course Certificate for Verification'}
        </button>
      </div>
    </form>
  );
};
