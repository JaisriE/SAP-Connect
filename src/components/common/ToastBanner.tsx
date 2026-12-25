import React from 'react';
import { CheckCircle2, Info, AlertCircle, X } from 'lucide-react';
import { useAppContext } from '../../context/AppContext';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useAppContext();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-5 right-5 z-50 flex max-w-sm flex-col gap-2.5">
      {toasts.map((toast) => {
        const Icon =
          toast.tone === 'success'
            ? CheckCircle2
            : toast.tone === 'error'
              ? AlertCircle
              : Info;
        const borderClass =
          toast.tone === 'success'
            ? 'border-[#15803D]/35 bg-[#FFFFFF]'
            : toast.tone === 'error'
              ? 'border-[#DC2626]/40 bg-[#FFFFFF]'
              : 'border-[#15803D]/40 bg-[#FFFFFF]';
        const iconColor =
          toast.tone === 'success'
            ? 'text-[#15803D]'
            : toast.tone === 'error'
              ? 'text-[#DC2626]'
              : 'text-[#0F766E]';

        return (
          <div
            key={toast.id}
            role="status"
            className={`flex items-start gap-3 rounded-lg border p-3.5 shadow-[0_8px_24px_rgba(19,38,37,0.1)] ${borderClass}`}
          >
            <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${iconColor}`} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-[#132625]">{toast.title}</p>
              {toast.detail && (
                <p className="mt-0.5 text-xs leading-relaxed text-[#5A7270]">{toast.detail}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="rounded p-0.5 text-[#5A7270] hover:bg-[#E6F0EE] hover:text-[#132625]"
              aria-label="Dismiss notification"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
