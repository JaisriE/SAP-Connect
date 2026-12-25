import React, { useState } from 'react';
import { AppShell } from '../../components/layout/AppShell';
import type { CoordinatorNavKey } from '../../components/sidebar/Sidebar';
import { useAppContext } from '../../context/AppContext';
import type { VerificationStatus } from '../../types/submission';
import { SAPDetailsPage } from '../Shared/SAPDetailsPage';
import { CoordinatorDashboardPage } from './Dashboard/CoordinatorDashboardPage';
import { CoordinatorStudentDetailsPage } from './StudentDetails/CoordinatorStudentDetailsPage';

export const CoordinatorPortal: React.FC = () => {
  const { session, students, refreshSubmissions } = useAppContext();
  const [activeNav, setActiveNav] = useState<CoordinatorNavKey>('dashboard');
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [initialStatusFilter, setInitialStatusFilter] = useState<VerificationStatus | 'all'>('all');

  if (!session || session.user.role !== 'coordinator') return null;

  const handleOpenStudentDetail = (studentId: string) => {
    setSelectedStudentId(studentId);
    setInitialStatusFilter('all');
    setActiveNav('student-details');
  };

  const handleOpenSubmissionsByStatus = (status: VerificationStatus | 'all') => {
    setSelectedStudentId(null);
    setInitialStatusFilter(status);
    setActiveNav('student-details');
    void refreshSubmissions();
  };

  const handleSelectNav = (nav: CoordinatorNavKey) => {
    setActiveNav(nav);
    if (nav === 'dashboard' || nav === 'student-details') {
      void refreshSubmissions();
    }
  };

  const titleMap: Record<CoordinatorNavKey, string> = {
    dashboard: 'Coordinator SAP Dashboard',
    'student-details': 'Submission Management',
    'sap-details': 'SAP Guidelines & Rules',
  };

  const subtitleMap: Record<CoordinatorNavKey, string> = {
    dashboard: `Kongu Engineering College · CSE (${students.length} Students · Target 150 Approved Points)`,
    'student-details':
      'Combined multi-criteria filtering, event-wise grouping, verification, and private Drive downloads',
    'sap-details': 'Official Kongu Engineering College SAP Point Allocation (w.e.f. 2025–26)',
  };

  return (
    <AppShell
      activeNav={activeNav}
      onSelectNav={(nav) => handleSelectNav(nav as CoordinatorNavKey)}
      pageTitle={titleMap[activeNav]}
      pageSubtitle={subtitleMap[activeNav]}
    >
      {activeNav === 'dashboard' && (
        <CoordinatorDashboardPage
          onOpenStudentDetail={handleOpenStudentDetail}
          onOpenSubmissionsByStatus={handleOpenSubmissionsByStatus}
        />
      )}
      {activeNav === 'student-details' && (
        <CoordinatorStudentDetailsPage
          selectedStudentId={selectedStudentId}
          onSelectStudentId={setSelectedStudentId}
          initialStatusFilter={initialStatusFilter}
        />
      )}
      {activeNav === 'sap-details' && <SAPDetailsPage />}
    </AppShell>
  );
};
