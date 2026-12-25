import React, { useState } from 'react';
import { Check, Eye, EyeOff } from 'lucide-react';
import type { PasswordStrengthEvaluation } from '../../utils/validators';

interface PasswordInputProps {
  id?: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  autoComplete?: string;
  disabled?: boolean;
  required?: boolean;
  hint?: string;
}

export const PasswordInput: React.FC<PasswordInputProps> = ({
  id,
  label,
  value,
  onChange,
  placeholder,
  autoComplete,
  disabled,
  required,
  hint,
}) => {
  const [visible, setVisible] = useState(false);

  return (
    <div>
      <label
        htmlFor={id}
        className="block text-xs font-semibold text-[#132625]"
      >
        {label}
      </label>
      <div className="relative mt-1.5">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          disabled={disabled}
          required={required}
          className="w-full rounded-lg border border-[#CFE0DD] bg-[#FFFFFF] py-2 pl-3 pr-10 text-sm text-[#132625] placeholder-[#8CA3A0] outline-none transition focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15 disabled:cursor-not-allowed disabled:bg-[#F4F7F6]"
        />
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          disabled={disabled}
          aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          className="absolute inset-y-0 right-0 flex items-center px-3 text-[#5A7270] hover:text-[#0F766E] disabled:opacity-50"
        >
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
      {hint && <p className="mt-1 text-[11px] text-[#5A7270]">{hint}</p>}
    </div>
  );
};

interface PasswordStrengthMeterProps {
  evaluation: PasswordStrengthEvaluation;
}

const SCORE_COLORS: Record<PasswordStrengthEvaluation['score'], string> = {
  0: 'bg-[#DFECEA]',
  1: 'bg-[#DC2626]',
  2: 'bg-[#D97706]',
  3: 'bg-[#0F766E]',
  4: 'bg-[#15803D]',
};

const LABEL_COLORS: Record<PasswordStrengthEvaluation['score'], string> = {
  0: 'text-[#5A7270]',
  1: 'text-[#DC2626]',
  2: 'text-[#D97706]',
  3: 'text-[#0F766E]',
  4: 'text-[#15803D]',
};

export const PasswordStrengthMeter: React.FC<PasswordStrengthMeterProps> = ({
  evaluation,
}) => {
  return (
    <div className="rounded-lg border border-[#CFE0DD] bg-[#F4F7F6]/70 p-3">
      <div className="flex items-center justify-between text-[11px]">
        <span className="font-medium text-[#3F5755]">Password strength</span>
        <span className={`font-semibold ${LABEL_COLORS[evaluation.score]}`}>
          {evaluation.label}
        </span>
      </div>

      <div className="mt-1.5 grid grid-cols-4 gap-1.5">
        {[1, 2, 3, 4].map((step) => (
          <div
            key={step}
            className={`h-1.5 rounded-full transition-colors ${
              evaluation.score >= step
                ? SCORE_COLORS[evaluation.score]
                : 'bg-[#DFECEA]'
            }`}
          />
        ))}
      </div>

      <ul className="mt-2.5 grid grid-cols-1 gap-1 sm:grid-cols-2">
        {evaluation.checks.map((check) => (
          <li
            key={check.key}
            className={`flex items-start gap-1.5 text-[11px] leading-tight ${
              check.passed ? 'text-[#15803D]' : 'text-[#5A7270]'
            }`}
          >
            <span
              className={`mt-0.5 inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full ${
                check.passed
                  ? 'bg-[#15803D]/15 text-[#15803D]'
                  : 'bg-[#DFECEA] text-[#5A7270]'
              }`}
            >
              {check.passed ? (
                <Check className="h-2.5 w-2.5 stroke-[2.5]" />
              ) : (
                <span className="h-1 w-1 rounded-full bg-[#5A7270]" />
              )}
            </span>
            <span>{check.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
};
