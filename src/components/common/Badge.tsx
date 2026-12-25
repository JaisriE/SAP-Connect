import React from 'react';

type BadgeTone = 'forest' | 'bronze' | 'neutral' | 'success' | 'warning' | 'danger';

const TONE_CLASSES: Record<BadgeTone, string> = {
  forest: 'bg-[#E6F5F3] text-[#0F766E] border-[#99DFD6]',
  bronze: 'bg-[#FEF4E6] text-[#B45309] border-[#FCD9A8]',
  neutral: 'bg-[#F4F7F6] text-[#3F5755] border-[#CFE0DD]',
  success: 'bg-[#EAF7EE] text-[#15803D] border-[#A7DFB9]',
  warning: 'bg-[#FEF5E7] text-[#B45309] border-[#FDE0B0]',
  danger: 'bg-[#FDECEC] text-[#DC2626] border-[#F8C7C7]',
};

export const Badge: React.FC<{
  tone?: BadgeTone;
  children: React.ReactNode;
  className?: string;
}> = ({ tone = 'neutral', children, className = '' }) => (
  <span
    className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium tracking-tight ${TONE_CLASSES[tone]} ${className}`}
  >
    {children}
  </span>
);
