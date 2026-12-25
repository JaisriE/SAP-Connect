import type {
  AuthSession,
  AuthUser,
  ChangePasswordPayload,
  GoogleLoginPayload,
  PasswordLoginPayload,
  UserRole,
} from '../types/auth';
import type { Student } from '../types/student';
import { isGasBackendConfigured } from './config';
import { callGasApi } from './gasApiClient';
import { normalizeStudentRoster } from './studentService';

const SESSION_STORAGE_KEY = 'sap_portal_auth_session';

function isTokenExpired(token: string): boolean {
  try {
    const parts = token.split('.');
    if (parts.length < 2) return false;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const claims = JSON.parse(atob(padded)) as { exp?: unknown };
    const expSec = Number(claims.exp);
    if (!Number.isFinite(expSec) || expSec <= 0) return false;
    return Date.now() / 1000 >= expSec - 30;
  } catch {
    return false;
  }
}

function saveSession(session: AuthSession): void {
  sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
}

function normalizeUser(user: AuthUser): AuthUser {
  return {
    ...user,
    email: String(user.email || '').trim().toLowerCase(),
    role: user.role as UserRole,
  };
}

export interface IAuthService {
  loginWithGoogle(
    payload: GoogleLoginPayload
  ): Promise<{ session: AuthSession; students?: Student[] }>;
  loginWithPassword(payload: PasswordLoginPayload): Promise<AuthSession>;
  changePassword(
    session: AuthSession,
    payload: ChangePasswordPayload
  ): Promise<AuthSession>;
  logout(): Promise<void>;
  getCurrentSession(): AuthSession | null;
}

export const authService: IAuthService = {
  async loginWithGoogle(payload: GoogleLoginPayload) {
    if (!isGasBackendConfigured()) {
      throw new Error(
        'SAP authentication service is not configured. Please contact the SAP coordinator.'
      );
    }

    if (!payload.idToken) {
      throw new Error('Google authentication token is missing. Please sign in again.');
    }

    if (
      payload.preferredRole !== 'student' &&
      payload.preferredRole !== 'coordinator'
    ) {
      throw new Error('Please select Student or Coordinator login.');
    }

    const serverAuth = await callGasApi<{
      user: AuthUser;
      students?: unknown[];
    }>(
      'authVerify',
      {
        preferredRole: payload.preferredRole,
      },
      payload.idToken
    );

    if (!serverAuth || !serverAuth.user) {
      throw new Error('Authentication failed. No authorized user was returned.');
    }

    if (serverAuth.user.role !== payload.preferredRole) {
      throw new Error('Your account does not have permission for this login role.');
    }

    const session: AuthSession = {
      user: normalizeUser(serverAuth.user),
      idToken: payload.idToken,
      authMode: 'google',
      loggedInAt: new Date().toISOString(),
    };

    saveSession(session);

    return {
      session,
      students: Array.isArray(serverAuth.students)
        ? normalizeStudentRoster(serverAuth.students)
        : undefined,
    };
  },

  async loginWithPassword(payload: PasswordLoginPayload): Promise<AuthSession> {
    if (!isGasBackendConfigured()) {
      throw new Error(
        'SAP authentication service is not configured. Please contact the SAP coordinator.'
      );
    }

    const email = payload.email.trim().toLowerCase();
    if (!email) {
      throw new Error('Please enter your registered institutional email address.');
    }
    if (!payload.password) {
      throw new Error('Please enter your password.');
    }
    if (payload.preferredRole !== 'student') {
      throw new Error(
        'Authorized coordinators must sign in with Institutional Google Sign-In.'
      );
    }

    const res = await callGasApi<{
      user: AuthUser;
      sessionToken: string;
      expiresAt: string;
    }>('passwordLogin', {
      email,
      password: payload.password,
      preferredRole: payload.preferredRole,
    });

    if (!res?.sessionToken || !res?.user) {
      throw new Error('Authentication failed: no session token issued.');
    }

    if (res.user.role !== 'student') {
      throw new Error('Your account does not have permission for this login role.');
    }

    const session: AuthSession = {
      user: normalizeUser(res.user),
      idToken: res.sessionToken,
      authMode: 'password',
      loggedInAt: new Date().toISOString(),
    };
    saveSession(session);
    return session;
  },

  async changePassword(
    session: AuthSession,
    payload: ChangePasswordPayload
  ): Promise<AuthSession> {
    if (!isGasBackendConfigured()) {
      throw new Error('SAP backend is not configured.');
    }

    const res = await callGasApi<{
      user: AuthUser;
      sessionToken?: string;
      expiresAt?: string;
    }>(
      'changePassword',
      {
        preferredRole: session.user.role,
        currentPassword: payload.currentPassword,
        newPassword: payload.newPassword,
      },
      session.idToken
    );

    const updatedSession: AuthSession = {
      user: normalizeUser(res.user ?? session.user),
      idToken: res.sessionToken ?? session.idToken,
      authMode: res.sessionToken ? 'password' : session.authMode,
      loggedInAt: session.loggedInAt,
    };
    saveSession(updatedSession);
    return updatedSession;
  },

  async logout(): Promise<void> {
    try {
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
      window.google?.accounts?.id?.disableAutoSelect();
    } catch {
      // Ignore browser storage errors during logout.
    }
  },

  getCurrentSession(): AuthSession | null {
    try {
      const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
      if (!raw) {
        return null;
      }

      const session = JSON.parse(raw) as AuthSession;

      if (
        (session.authMode !== 'google' && session.authMode !== 'password') ||
        !session.idToken ||
        !session.user ||
        (session.user.role !== 'student' && session.user.role !== 'coordinator') ||
        isTokenExpired(session.idToken)
      ) {
        sessionStorage.removeItem(SESSION_STORAGE_KEY);
        return null;
      }

      return session;
    } catch {
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
      return null;
    }
  },
};
