import React from 'react';
import { getSemesterTrackingPolicy } from '../../config/sapPointsConfig';
import type { Student } from '../../types/student';

export const inputClass =
  'mt-1.5 w-full rounded-lg border border-[#CFE0DD] bg-[#FFFFFF] px-3 py-2 text-sm text-[#132625] placeholder:text-[#849B99] focus:border-[#0F766E] focus:outline-none disabled:bg-[#F4F7F6] disabled:text-[#3F5755]';

export const labelClass = 'block text-xs font-medium text-[#132625]';

export const FormSection: React.FC<{
  title: string;
  description?: string;
  children: React.ReactNode;
}> = ({ title, description, children }) => (
  <div className="rounded-xl border border-[#CFE0DD] bg-[#F4F7F6]/55 p-4 sm:p-5">
    <div className="mb-3.5 border-b border-[#CFE0DD] pb-2.5">
      <h4 className="font-display text-sm font-semibold text-[#132625]">{title}</h4>
      {description && <p className="mt-0.5 text-xs text-[#5A7270]">{description}</p>}
    </div>
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">{children}</div>
  </div>
);

export const PrefilledStudentSection: React.FC<{
  student: Student;
}> = ({ student }) => {
  const semPolicy = getSemesterTrackingPolicy(student.semester);
  return (
    <FormSection
      title="1. Student Identification (Auto-Captured)"
      description={`Verified from your institutional Google account & Student_Master (${semPolicy.label}: ${semPolicy.shortTag}).`}
    >
      <div className="sm:col-span-2">
        <label className={labelClass}>Email</label>
        <input type="email" value={student.email} disabled className={inputClass} />
      </div>
      <div>
        <label className={labelClass}>Roll No</label>
        <input type="text" value={student.registerNumber} disabled className={inputClass} />
      </div>
      <div>
        <label className={labelClass}>Name</label>
        <input type="text" value={student.name} disabled className={inputClass} />
      </div>
      <div className="grid grid-cols-3 gap-3 sm:col-span-2">
        <div>
          <label className={labelClass}>Activity Semester</label>
          <input
            type="text"
            value={`Sem ${semPolicy.roman} (${semPolicy.shortTag})`}
            disabled
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Year</label>
          <input type="text" value={student.year} disabled className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>Section</label>
          <input type="text" value={student.section} disabled className={inputClass} />
        </div>
      </div>
    </FormSection>
  );
};
