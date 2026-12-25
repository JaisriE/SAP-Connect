import React from 'react';
import type { LucideIcon } from 'lucide-react';

export const EmptyState: React.FC<{
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ icon: Icon, title, description, action }) => (
  <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#B3CCC8] bg-[#FFFFFF] px-6 py-12 text-center">
    <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full border border-[#CFE0DD] bg-[#F4F7F6] text-[#5A7270]">
      <Icon className="h-5 w-5 stroke-[1.75]" />
    </div>
    <h3 className="font-display text-base font-semibold text-[#132625]">{title}</h3>
    <p className="mt-1 max-w-md text-sm text-[#5A7270]">{description}</p>
    {action && <div className="mt-4">{action}</div>}
  </div>
);
