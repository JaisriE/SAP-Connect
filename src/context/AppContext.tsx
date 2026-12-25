import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { authService } from '../services/authService';
import {
  isGasBackendConfigured,
  isLiveGoogleIntegrationEnabled,
} from '../services/config';
import { callGasApi } from '../services/gasApiClient';
import { normalizeStudentRoster } from '../services/studentService';
import { submissionService } from '../services/submissionService';
import type {
  AuthSession,
  ChangePasswordPayload,
  GoogleLoginPayload,
  PasswordLoginPayload,
} from '../types/auth';
import type { OfficialSAPCategoryId } from '../types/sap';
import type { Student } from '../types/student';
import type {
  StudentSubmission,
  SubmissionAttachment,
  SubmissionFormData,
  VerificationStatus,
} from '../types/submission';

export interface ToastMessage {
  id: string;
  tone: 'success' | 'error' | 'info';
  title: string;
  detail?: string;
}

interface AppContextValue {
  session: AuthSession | null;
  students: Student[];
  submissions: StudentSubmission[];
  isLoadingSubmissions: boolean;
  syncError: string | null;
  isLiveGoogleMode: boolean;
  toasts: ToastMessage[];

  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;

  loginWithGoogle: (payload: GoogleLoginPayload) => Promise<AuthSession>;
  loginWithPassword: (payload: PasswordLoginPayload) => Promise<AuthSession>;
  changePassword: (payload: ChangePasswordPayload) => Promise<AuthSession>;
  logout: () => Promise<void>;

  refreshSubmissions: (options?: { notify?: boolean }) => Promise<void>;

  createSubmission: (
    formData: SubmissionFormData,
    attachments: SubmissionAttachment[]
  ) => Promise<StudentSubmission>;

  verifySubmission: (params: {
    submissionId: string;
    verificationStatus: Exclude<VerificationStatus, 'pending'>;
    approvedPoints: number;
    officialCategoryId: OfficialSAPCategoryId;
    coordinatorRemarks: string;
  }) => Promise<void>;

  deleteSubmission: (submissionId: string) => Promise<void>;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

function isSessionExpiredMessage(message: string): boolean {
  const lower = message.toLowerCase();
  return (
    lower.includes('expired') ||
    lower.includes('invalid or expired google session token') ||
    lower.includes('missing google authentication token') ||
    lower.includes('missing session authentication token') ||
    lower.includes('token audience mismatch') ||
    lower.includes('session invalidated') ||
    lower.includes('invalid sap session') ||
    lower.includes('invalid session signature') ||
    lower.includes('password credentials not active')
  );
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [session, setSession] = useState<AuthSession | null>(() =>
    authService.getCurrentSession()
  );
  const [students, setStudents] = useState<Student[]>([]);
  const [submissions, setSubmissions] = useState<StudentSubmission[]>([]);
  const [isLoadingSubmissions, setIsLoadingSubmissions] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const isLiveGoogleMode = isLiveGoogleIntegrationEnabled();

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast: Omit<ToastMessage, 'id'>) => {
      const id = `toast-${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 6)}`;

      setToasts((prev) => [...prev, { ...toast, id }]);

      setTimeout(() => {
        dismissToast(id);
      }, 4500);
    },
    [dismissToast]
  );

  const loadForSession = useCallback(
    async (activeSession: AuthSession | null, notify = false) => {
      if (!activeSession) {
        setSubmissions([]);
        setStudents([]);
        setSyncError(null);
        return;
      }

      setIsLoadingSubmissions(true);
      setSyncError(null);

      try {
        if (!isGasBackendConfigured()) {
          throw new Error('SAP backend is not configured.');
        }

        if (activeSession.user.role === 'coordinator') {
          const [rosterOutcome, submissionsOutcome] = await Promise.allSettled([
            callGasApi<{ students: unknown[] }>(
              'listStudents',
              { preferredRole: activeSession.user.role },
              activeSession.idToken
            ),
            submissionService.fetchSubmissions(activeSession),
          ]);

          const errors: string[] = [];

          if (rosterOutcome.status === 'fulfilled') {
            if (Array.isArray(rosterOutcome.value?.students)) {
              setStudents(normalizeStudentRoster(rosterOutcome.value.students));
            } else {
              errors.push('Invalid student roster received from SAP backend.');
            }
          } else {
            errors.push(
              rosterOutcome.reason instanceof Error
                ? rosterOutcome.reason.message
                : 'Unable to fetch student roster from Student_Master.'
            );
          }

          if (submissionsOutcome.status === 'fulfilled') {
            setSubmissions(submissionsOutcome.value);
          } else {
            errors.push(
              submissionsOutcome.reason instanceof Error
                ? submissionsOutcome.reason.message
                : 'Unable to fetch student submissions from SAP backend.'
            );
          }

          if (errors.length > 0) {
            const combined = errors.join(' | ');
            if (isSessionExpiredMessage(combined)) {
              await authService.logout();
              setSession(null);
              setStudents([]);
              setSubmissions([]);
              pushToast({
                tone: 'error',
                title: 'Session expired',
                detail: 'Please sign in again with your institutional account.',
              });
              return;
            }
            setSyncError(combined);
            pushToast({
              tone: 'error',
              title: 'SAP data sync warning',
              detail: combined,
            });
          } else if (notify) {
            const loadedStudents =
              rosterOutcome.status === 'fulfilled' && Array.isArray(rosterOutcome.value?.students)
                ? normalizeStudentRoster(rosterOutcome.value.students).length
                : 0;
            const loadedSubs =
              submissionsOutcome.status === 'fulfilled'
                ? submissionsOutcome.value.length
                : 0;
            pushToast({
              tone: 'success',
              title: 'SAP records synchronized',
              detail: `Loaded ${loadedStudents} active students and ${loadedSubs} submissions from Google Sheets.`,
            });
          }
        } else {
          setStudents([]);
          const list = await submissionService.fetchSubmissions(activeSession);
          setSubmissions(list);
          if (notify) {
            pushToast({
              tone: 'success',
              title: 'Records synchronized',
              detail: `Loaded ${list.length} of your SAP submissions from Google Sheets.`,
            });
          }
        }
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'Unable to fetch records from the SAP backend.';
        if (isSessionExpiredMessage(message)) {
          await authService.logout();
          setSession(null);
          setStudents([]);
          setSubmissions([]);
          pushToast({
            tone: 'error',
            title: 'Session expired',
            detail: 'Please sign in again with your institutional account.',
          });
          return;
        }
        setSyncError(message);
        pushToast({
          tone: 'error',
          title: 'Failed to load SAP records',
          detail: message,
        });
      } finally {
        setIsLoadingSubmissions(false);
      }
    },
    [pushToast]
  );

  useEffect(() => {
    void loadForSession(session, false);
  }, [session, loadForSession]);

  const loginWithGoogle = useCallback(
    async (payload: GoogleLoginPayload) => {
      const result = await authService.loginWithGoogle(payload);

      if (result.session.user.role === 'coordinator') {
        setStudents(result.students ?? []);
      } else {
        setStudents([]);
      }

      setSyncError(null);
      setSubmissions([]);
      setSession(result.session);

      return result.session;
    },
    []
  );

  const loginWithPassword = useCallback(async (payload: PasswordLoginPayload) => {
    const nextSession = await authService.loginWithPassword(payload);
    setStudents([]);
    setSyncError(null);
    setSubmissions([]);
    setSession(nextSession);
    return nextSession;
  }, []);

  const changePassword = useCallback(
    async (payload: ChangePasswordPayload) => {
      if (!session) {
        throw new Error('Not authenticated.');
      }
      const updatedSession = await authService.changePassword(session, payload);
      setSession(updatedSession);
      return updatedSession;
    },
    [session]
  );

  const logout = useCallback(async () => {
    await authService.logout();
    setSession(null);
    setStudents([]);
    setSubmissions([]);
    setSyncError(null);
  }, []);

  const refreshSubmissions = useCallback(
    async (options?: { notify?: boolean }) => {
      await loadForSession(session, Boolean(options?.notify));
    },
    [loadForSession, session]
  );

  const createSubmission = useCallback(
    async (
      formData: SubmissionFormData,
      attachments: SubmissionAttachment[]
    ) => {
      if (!session) {
        throw new Error('Not authenticated.');
      }

      if (session.user.role !== 'student') {
        throw new Error('Only students can submit SAP activities.');
      }

      const result = await submissionService.createSubmission({
        session,
        formData,
        attachments,
      });

      setSyncError(null);
      setSubmissions(result.allSubmissions);

      return result.submission;
    },
    [session]
  );

  const verifySubmission = useCallback(
    async (params: {
      submissionId: string;
      verificationStatus: Exclude<VerificationStatus, 'pending'>;
      approvedPoints: number;
      officialCategoryId: OfficialSAPCategoryId;
      coordinatorRemarks: string;
    }) => {
      if (!session) {
        throw new Error('Not authenticated.');
      }

      if (session.user.role !== 'coordinator') {
        throw new Error('Only coordinators can verify SAP submissions.');
      }

      const nextList = await submissionService.verifySubmission({
        session,
        ...params,
      });

      setSyncError(null);
      setSubmissions(nextList);
    },
    [session]
  );

  const deleteSubmission = useCallback(
    async (submissionId: string) => {
      if (!session) {
        throw new Error('Not authenticated.');
      }

      if (session.user.role !== 'coordinator') {
        throw new Error('Only coordinators can delete SAP submissions.');
      }

      const nextList = await submissionService.deleteSubmission(
        submissionId,
        session
      );

      setSyncError(null);
      setSubmissions(nextList);
    },
    [session]
  );

  return (
    <AppContext.Provider
      value={{
        session,
        students,
        submissions,
        isLoadingSubmissions,
        syncError,
        isLiveGoogleMode,
        toasts,
        pushToast,
        dismissToast,
        loginWithGoogle,
        loginWithPassword,
        changePassword,
        logout,
        refreshSubmissions,
        createSubmission,
        verifySubmission,
        deleteSubmission,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useAppContext(): AppContextValue {
  const ctx = useContext(AppContext);

  if (!ctx) {
    throw new Error('useAppContext must be used inside AppProvider');
  }

  return ctx;
}
