export type UserRole = 'student' | 'coordinator';
export type AuthMode = 'google' | 'password';

export interface AuthUser {
  id: string;
  role: UserRole;
  name: string;
  email: string;

  registerNumber?: string;
  semester?: number;
  year?: string;
  section?: string;
  designation?: string;
  department: string;
  batch?: string;

  // Supports accounts with both Student and Coordinator roles.
  availableRoles?: UserRole[];
  isDualRole?: boolean;

  // Student identity available when a coordinator is also a student.
  studentIdentity?: AuthUser;
}

export interface GoogleLoginPayload {
  idToken: string;
  preferredRole?: UserRole;
}

export interface PasswordLoginPayload {
  email: string;
  password: string;
  preferredRole: UserRole;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
}

export interface AuthSession {
  user: AuthUser;
  idToken: string;
  authMode: AuthMode;
  loggedInAt: string;
}
