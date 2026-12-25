import React, { useState } from 'react';
import { AlertCircle, LogOut, Menu, RefreshCw } from 'lucide-react';
import { useAppContext } from '../../context/AppContext';
import { isGasBackendConfigured } from '../../services/config';
import { ProfileModal } from '../dialogs/ProfileModal';
import { Sidebar, type CoordinatorNavKey, type StudentNavKey } from '../sidebar/Sidebar';

interface AppShellProps {
  activeNav: StudentNavKey | CoordinatorNavKey;
  onSelectNav: (nav: StudentNavKey | CoordinatorNavKey) => void;
  pageTitle: string;
  pageSubtitle?: string;
  headerActions?: React.ReactNode;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({
  activeNav,
  onSelectNav,
  pageTitle,
  pageSubtitle,
  headerActions,
  children,
}) => {
  const { session, isLoadingSubmissions, syncError, logout, refreshSubmissions } = useAppContext();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  if (!session) return null;

  const gasLive = isGasBackendConfigured();

  return (
    <div className="flex min-h-screen bg-[#F4F7F6] text-[#132625]">
      <Sidebar
        user={session.user}
        activeNav={activeNav}
        onSelectNav={onSelectNav}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((c) => !c)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        onOpenProfile={() => setProfileOpen(true)}
        onLogout={() => void logout()}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Utility Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#CFE0DD] bg-[#E6F0EE]/80 px-4 py-1.5 text-[11px] text-[#3F5755] sm:px-8">
          <div className="flex items-center gap-2">
            <span
              className={`inline-block h-1.5 w-1.5 rounded-full ${
                syncError ? 'bg-[#DC2626]' : gasLive ? 'bg-[#15803D]' : 'bg-[#D97706]'
              }`}
            />
            <span>
              {gasLive
                ? 'SAP · Connected to Google Sheets & Private Google Drive (Apps Script)'
                : 'SAP · Live Storage Pending — Set VITE_GAS_WEBAPP_URL & VITE_GOOGLE_CLIENT_ID in .env'}
            </span>
          </div>

          {gasLive && (
            <button
              type="button"
              disabled={isLoadingSubmissions}
              onClick={() => void refreshSubmissions({ notify: true })}
              className="inline-flex items-center gap-1 rounded border border-[#B3CCC8] bg-[#FFFFFF] px-2.5 py-0.5 text-[11px] font-medium text-[#132625] transition hover:bg-[#F4F7F6] disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3 w-3 text-[#0F766E] ${isLoadingSubmissions ? 'animate-spin' : ''}`}
              />
              {isLoadingSubmissions ? 'Syncing...' : 'Sync Records'}
            </button>
          )}
        </div>

        {/* Persistent Sync Error Alert Banner (never silently show 0s on backend error) */}
        {syncError && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F8C7C7] bg-[#FDECEC] px-4 py-2.5 text-xs text-[#DC2626] sm:px-8">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>
                <strong>Backend Sync Issue:</strong> {syncError}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isLoadingSubmissions}
                onClick={() => void refreshSubmissions({ notify: true })}
                className="rounded border border-[#F8C7C7] bg-[#FFFFFF] px-2.5 py-1 text-[11px] font-semibold text-[#DC2626] hover:bg-[#FDECEC]"
              >
                Retry Sync
              </button>
              <button
                type="button"
                onClick={() => void logout()}
                className="inline-flex items-center gap-1 rounded bg-[#DC2626] px-2.5 py-1 text-[11px] font-semibold text-[#FFFFFF] hover:bg-[#B91C1C]"
              >
                <LogOut className="h-3 w-3" />
                Sign In Again
              </button>
            </div>
          </div>
        )}

        {/* Page Header */}
        <header className="border-b border-[#CFE0DD] bg-[#FFFFFF] px-4 py-4 sm:px-8">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="rounded-lg border border-[#CFE0DD] bg-[#F4F7F6] p-2 text-[#132625] lg:hidden"
                aria-label="Open navigation menu"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div>
                <h1 className="font-display text-xl font-bold text-[#132625] sm:text-2xl">
                  {pageTitle}
                </h1>
                {pageSubtitle && (
                  <p className="mt-0.5 text-xs text-[#5A7270] sm:text-sm">{pageSubtitle}</p>
                )}
              </div>
            </div>
            {headerActions && <div className="flex items-center gap-2.5">{headerActions}</div>}
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 px-4 py-6 sm:px-8 sm:py-7">
          <div className="mx-auto max-w-6xl space-y-6">{children}</div>
        </main>
      </div>

      <ProfileModal
        user={session.user}
        authMode={session.authMode}
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
      />
    </div>
  );
};
