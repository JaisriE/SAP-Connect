import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  LayoutDashboard,
  LogOut,
  User,
  Users,
} from 'lucide-react';
import type { AuthUser } from '../../types/auth';

export type StudentNavKey = 'dashboard' | 'sap-details';
export type CoordinatorNavKey = 'dashboard' | 'student-details' | 'sap-details';

interface SidebarProps {
  user: AuthUser;
  activeNav: StudentNavKey | CoordinatorNavKey;
  onSelectNav: (nav: StudentNavKey | CoordinatorNavKey) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onOpenProfile: () => void;
  onLogout: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  user,
  activeNav,
  onSelectNav,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  onOpenProfile,
  onLogout,
}) => {
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setAccountMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const navItems: Array<{
    key: StudentNavKey | CoordinatorNavKey;
    label: string;
    icon: React.FC<{ className?: string }>;
  }> =
    user.role === 'student'
      ? [
          { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
          { key: 'sap-details', label: 'SAP Details', icon: BookOpen },
        ]
      : [
          { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
          { key: 'student-details', label: 'Submission Management', icon: Users },
          { key: 'sap-details', label: 'SAP Details', icon: BookOpen },
        ];

  const firstLetter = user.name.trim().charAt(0).toUpperCase() || 'U';

  const sidebarBody = (
    <div className="flex h-full flex-col justify-between border-r border-[#C5D9D5] bg-[#E8F1EF]">
      <div>
        {/* Brand Header */}
        <div
          className={`flex items-center border-b border-[#CFE0DD] px-4 py-4 ${
            collapsed ? 'justify-center' : 'justify-between'
          }`}
        >
          {!collapsed && (
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-6 items-center justify-center rounded bg-[#0F766E] px-1.5 font-display text-[11px] font-extrabold tracking-wide text-[#FFFFFF]">
                  SAP
                </span>
                <span className="font-display text-sm font-bold tracking-tight text-[#132625]">
                  Student Academic Points
                </span>
              </div>
              <p className="mt-1 truncate text-[11px] text-[#5A7270]">
                Kongu Engineering College · CSE
              </p>
            </div>
          )}
          <button
            type="button"
            onClick={onToggleCollapse}
            className="hidden rounded-md border border-[#CFE0DD] bg-[#F4F7F6] p-1 text-[#5A7270] transition hover:bg-[#E6F0EE] hover:text-[#132625] lg:inline-flex"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? (
              <ChevronRight className="h-3.5 w-3.5" />
            ) : (
              <ChevronLeft className="h-3.5 w-3.5" />
            )}
          </button>
        </div>

        {/* Profile Area + Account Menu */}
        <div className="relative border-b border-[#CFE0DD] p-3" ref={menuRef}>
          <button
            type="button"
            onClick={() => setAccountMenuOpen((prev) => !prev)}
            className={`flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition hover:bg-[#F4F7F6] ${
              collapsed ? 'justify-center' : ''
            }`}
            title="Account menu"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0F766E] font-display text-sm font-bold text-[#FFFFFF] ring-2 ring-[#15803D]/25">
              {firstLetter}
            </div>
            {!collapsed && (
              <>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-[#132625]">{user.name}</p>
                  <p className="truncate font-mono text-[11px] text-[#5A7270]">
                    {user.role === 'student' ? user.registerNumber : 'SAP Coordinator'}
                  </p>
                </div>
                <ChevronDown
                  className={`h-3.5 w-3.5 shrink-0 text-[#5A7270] transition-transform ${
                    accountMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </>
            )}
          </button>

          {accountMenuOpen && (
            <div
              className={`absolute z-30 mt-1.5 rounded-lg border border-[#CFE0DD] bg-[#FFFFFF] py-1.5 shadow-[0_12px_28px_rgba(19,38,37,0.12)] ${
                collapsed ? 'left-14 top-2 w-48' : 'left-3 right-3'
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  setAccountMenuOpen(false);
                  onOpenProfile();
                }}
                className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-xs font-medium text-[#132625] hover:bg-[#F4F7F6]"
              >
                <User className="h-3.5 w-3.5 text-[#5A7270]" />
                View Profile
              </button>
              <div className="my-1 border-t border-[#CFE0DD]" />
              <button
                type="button"
                onClick={() => {
                  setAccountMenuOpen(false);
                  onLogout();
                }}
                className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-xs font-medium text-[#DC2626] hover:bg-[#FDECEC]"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </div>
          )}
        </div>

        {/* Navigation Links */}
        <nav className="space-y-1 p-3" aria-label="Primary Navigation">
          {!collapsed && (
            <p className="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.09em] text-[#5A7270]">
              Navigation
            </p>
          )}
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeNav === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  onSelectNav(item.key);
                  onCloseMobile();
                }}
                title={collapsed ? item.label : undefined}
                className={`relative flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                  collapsed ? 'justify-center' : ''
                } ${
                  isActive
                    ? 'bg-[#0F766E] text-[#FFFFFF] shadow-[0_2px_6px_rgba(15,118,110,0.22)]'
                    : 'text-[#3F5755] hover:bg-[#F4F7F6] hover:text-[#132625]'
                }`}
              >
                {isActive && !collapsed && (
                  <span className="absolute left-1 top-2 bottom-2 w-0.5 rounded-full bg-[#15803D]" />
                )}
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? 'text-[#99F6E4]' : 'text-[#5A7270]'
                  }`}
                />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Logout */}
      <div className="border-t border-[#CFE0DD] p-3">
        <button
          type="button"
          onClick={onLogout}
          title={collapsed ? 'Sign Out' : undefined}
          className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-xs font-medium text-[#3F5755] transition hover:bg-[#FDECEC] hover:text-[#DC2626] ${
            collapsed ? 'justify-center' : ''
          }`}
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {!collapsed && <span>Sign Out</span>}
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside
        className={`hidden shrink-0 transition-all duration-200 lg:block ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        <div className="sticky top-0 h-screen">{sidebarBody}</div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden" onClick={onCloseMobile}>
          <div className="fixed inset-0 bg-[#132625]/40 backdrop-blur-[1px]" />
          <div
            className="relative z-50 h-full w-64 max-w-[82vw]"
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarBody}
          </div>
        </div>
      )}
    </>
  );
};
