import React from 'react';
import { Award, CalendarClock, CheckCircle2, Clock } from 'lucide-react';
import type { StudentSAPSummary } from '../../types/sap';
import { Badge } from '../common/Badge';

interface SAPProgressCardProps {
  summary: StudentSAPSummary;
  compact?: boolean;
}

export const SAPProgressCard: React.FC<SAPProgressCardProps> = ({ summary, compact = false }) => {
  const {
    earnedPoints,
    pendingPoints,
    targetPoints,
    remainingPoints,
    achievementPercentage,
    targetAchieved,
    historicalOptionalApprovedPoints,
    historicalOptionalCount,
    categoryBreakdown,
    semesterBreakdown,
  } = summary;

  return (
    <section className="rounded-xl border border-[#CFE0DD] bg-[#FFFFFF] p-6 shadow-[0_1px_3px_rgba(19,38,37,0.04)]">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-[0.08em] text-[#5A7270]">
              Approved SAP Progress (Sem IV Onwards)
            </span>
            {targetAchieved ? (
              <Badge tone="success">
                <CheckCircle2 className="h-3 w-3" />
                Target Achieved
              </Badge>
            ) : (
              <Badge tone="bronze">
                <Award className="h-3 w-3" />
                In Progress
              </Badge>
            )}
            {pendingPoints > 0 && (
              <Badge tone="warning" className="tabular-nums">
                <Clock className="h-3 w-3" />+{pendingPoints} Pending Verification
              </Badge>
            )}
            {historicalOptionalApprovedPoints > 0 && (
              <Badge tone="neutral" className="tabular-nums">
                Sem III Optional Historical: +{historicalOptionalApprovedPoints} pts
              </Badge>
            )}
          </div>
          <div className="mt-2 flex items-baseline gap-2.5">
            <span className="font-display tabular-nums text-3xl font-bold text-[#132625] sm:text-4xl">
              {earnedPoints}
            </span>
            <span className="font-display tabular-nums text-lg font-medium text-[#5A7270]">
              / {targetPoints} Approved Points
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-6 border-t border-[#CFE0DD] pt-3 sm:border-t-0 sm:pt-0">
          <div>
            <p className="text-xs text-[#5A7270]">Achievement</p>
            <p className="font-display tabular-nums text-lg font-semibold text-[#0F766E]">
              {achievementPercentage.toFixed(2)}% Completed
            </p>
          </div>
          <div className="hidden h-8 w-px bg-[#CFE0DD] sm:block" />
          <div>
            <p className="text-xs text-[#5A7270]">Remaining</p>
            <p className="font-display tabular-nums text-lg font-semibold text-[#132625]">
              {remainingPoints} Points Remaining
            </p>
          </div>
        </div>
      </div>

      {/* Primary Progress Bar */}
      <div className="mt-5">
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#E6F0EE]">
          <div
            className="h-full rounded-full transition-all duration-500 ease-out"
            style={{
              width: `${Math.min(100, achievementPercentage)}%`,
              background: targetAchieved
                ? '#15803D'
                : 'linear-gradient(90deg, #0F766E 0%, #0D9488 55%, #16A34A 100%)',
            }}
          />
        </div>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#5A7270]">
          <span>0 pts (Starts Sem IV)</span>
          <span>
            150 approved points accumulated from Semester IV onwards without resetting in Sem V–VIII.
          </span>
        </div>
      </div>

      {/* Semester-Wise Continuity Strip (Sem I–VIII) */}
      {!compact && semesterBreakdown && semesterBreakdown.length > 0 && (
        <div className="mt-6 border-t border-[#CFE0DD] pt-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.07em] text-[#5A7270]">
              <CalendarClock className="h-3.5 w-3.5 text-[#0F766E]" />
              Semester-Wise Academic Tracking (Official Start: Sem IV)
            </p>
            {historicalOptionalCount > 0 && (
              <span className="text-[11px] text-[#5A7270]">
                {historicalOptionalCount} Sem III optional historical{' '}
                {historicalOptionalCount === 1 ? 'record' : 'records'} preserved separately
              </span>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-8">
            {semesterBreakdown.map((sem) => {
              const isNA = sem.status === 'not-applicable';
              const isOptional = sem.status === 'optional-historical';
              const isStart = sem.status === 'active-start';

              return (
                <div
                  key={sem.semester}
                  className={`rounded-lg border px-3 py-2.5 ${
                    isNA
                      ? 'border-[#DFECEA] bg-[#F4F7F6]/60 opacity-80'
                      : isOptional
                        ? 'border-[#FCD9A8] bg-[#FEF4E6]/45'
                        : isStart
                          ? 'border-[#99DFD6] bg-[#E6F5F3]/75'
                          : 'border-[#CFE0DD] bg-[#FFFFFF]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-display text-xs font-bold text-[#132625]">
                      Sem {sem.roman}
                    </span>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[9px] font-semibold uppercase ${
                        isNA
                          ? 'bg-[#E6F0EE] text-[#5A7270]'
                          : isOptional
                            ? 'bg-[#FEF4E6] text-[#B45309]'
                            : isStart
                              ? 'bg-[#0F766E] text-[#FFFFFF]'
                              : 'bg-[#EAF7EE] text-[#15803D]'
                      }`}
                    >
                      {isNA
                        ? 'N/A'
                        : isOptional
                          ? 'Optional'
                          : isStart
                            ? 'Start'
                            : 'Active'}
                    </span>
                  </div>
                  <p className="mt-1.5 font-display tabular-nums text-sm font-bold text-[#0F766E]">
                    {isNA ? '—' : `+${sem.semesterApprovedPoints} pts`}
                  </p>
                  <p className="mt-0.5 text-[10px] text-[#5A7270]">
                    {isNA
                      ? 'Not Applicable'
                      : isOptional
                        ? `${sem.submissionCount} historical`
                        : `${sem.approvedCount} appr · Cum ${sem.cumulativeTargetPoints}`}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 8-Category Breakdown */}
      {!compact && (
        <div className="mt-6 border-t border-[#CFE0DD] pt-5">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.07em] text-[#5A7270]">
            Approved Points by Official SAP Category (Sem IV Onwards · Subject to Ceilings)
          </p>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {categoryBreakdown.map((cat, idx) => {
              const pct = Math.min(100, (cat.cappedPoints / cat.maxPoints) * 100);
              const barPalette = ['#0F766E', '#15803D', '#D97706', '#0284C7'];
              const barColor = barPalette[idx % barPalette.length];
              return (
                <div
                  key={cat.categoryId}
                  className="rounded-lg border border-[#CFE0DD] bg-[#F4F7F6]/75 px-3.5 py-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="truncate text-xs font-medium text-[#132625]"
                      title={cat.categoryName}
                    >
                      {cat.shortName}
                    </span>
                    <span className="tabular-nums text-xs font-semibold text-[#0F766E]">
                      {cat.cappedPoints}/{cat.maxPoints}
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#D8E7E4]">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${pct}%`, backgroundColor: barColor }}
                    />
                  </div>
                  {cat.pendingCount > 0 && (
                    <p className="mt-1.5 text-[10px] font-medium text-[#B45309]">
                      {cat.pendingCount} pending (+{cat.pendingPoints} est. pts)
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};
