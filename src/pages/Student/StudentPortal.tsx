import React, { useState } from 'react';
import { AppShell } from '../../components/layout/AppShell';
import type { StudentNavKey } from '../../components/sidebar/Sidebar';
import { useAppContext } from '../../context/AppContext';
import { SAPDetailsPage } from '../Shared/SAPDetailsPage';
import { StudentDashboardPage } from './Dashboard/StudentDashboardPage';

export const StudentPortal: React.FC = () => {
  const { session } = useAppContext();
  const [activeNav, setActiveNav] = useState<StudentNavKey>('dashboard');

  if (!session || session.user.role !== 'student') return null;

  return (
    <AppShell
      activeNav={activeNav}
      onSelectNav={(nav) => setActiveNav(nav as StudentNavKey)}
      pageTitle={activeNav === 'dashboard' ? 'Student SAP Dashboard' : 'SAP Guidelines & Rules'}
      pageSubtitle={
        activeNav === 'dashboard'
          ? `${session.user.name} · ${session.user.registerNumber} · ${session.user.department}`
          : 'Official Kongu Engineering College SAP Point Allocation (w.e.f. 2025–26)'
      }
    >
      {activeNav === 'dashboard' ? <StudentDashboardPage /> : <SAPDetailsPage />}
    </AppShell>
  );
};
