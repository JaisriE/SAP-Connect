import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  GraduationCap,
  Info,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { PasswordInput } from '../../components/common/PasswordFields';
import { useAppContext } from '../../context/AppContext';
import {
  APP_ENV,
  isGasBackendConfigured,
  isGoogleAuthConfigured,
} from '../../services/config';
import type { UserRole } from '../../types/auth';

export const LoginPage: React.FC = () => {
  const { loginWithGoogle, loginWithPassword, pushToast } = useAppContext();

  const [role, setRole] = useState<UserRole>('student');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const googleBtnRef = useRef<HTMLDivElement | null>(null);
  const roleRef = useRef<UserRole>(role);
  roleRef.current = role;

  const googleConfigured = isGoogleAuthConfigured();
  const backendConfigured = isGasBackendConfigured();

  useEffect(() => {
    if (!googleConfigured || !googleBtnRef.current) return;

    const initGoogle = () => {
      const gid = window.google?.accounts?.id;
      if (!gid || !googleBtnRef.current) return false;

      gid.initialize({
        client_id: APP_ENV.googleClientId,
        hd: APP_ENV.allowedDomain,
        auto_select: false,
        callback: async (response) => {
          const selectedRole = roleRef.current;
          setError('');
          setIsLoading(true);
          try {
            const session = await loginWithGoogle({
              idToken: response.credential,
              preferredRole: selectedRole,
            });
            pushToast({
              tone: 'success',
              title: `Signed in as ${session.user.name}`,
              detail:
                session.user.role === 'student'
                  ? `${session.user.registerNumber ?? ''} · ${session.user.department}`
                  : 'SAP Coordinator Portal',
            });
          } catch (err) {
            setError(
              err instanceof Error
                ? err.message
                : 'Institutional Google sign-in failed.'
            );
          } finally {
            setIsLoading(false);
          }
        },
      });

      // Prevent cached personal account display; render standard generic "Sign in with Google" button.
      gid.disableAutoSelect();
      googleBtnRef.current.innerHTML = '';
      gid.renderButton(googleBtnRef.current, {
        type: 'standard',
        theme: 'outline',
        size: 'medium',
        text: 'signin_with',
        shape: 'rectangular',
        logo_alignment: 'left',
        width: 240,
      });
      return true;
    };

    if (!initGoogle()) {
      const timer = window.setInterval(() => {
        if (initGoogle()) window.clearInterval(timer);
      }, 250);
      return () => window.clearInterval(timer);
    }
  }, [googleConfigured, loginWithGoogle, pushToast]);

  const handleRoleSwitch = (nextRole: UserRole) => {
    roleRef.current = nextRole;
    setRole(nextRole);
    setError('');
  };

  const handleStudentPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !normalizedEmail.endsWith(`@${APP_ENV.allowedDomain}`)) {
      setError(`Enter your registered @${APP_ENV.allowedDomain} institutional email.`);
      return;
    }
    if (!password) {
      setError('Enter your SAP portal password.');
      return;
    }
    if (!backendConfigured) {
      setError('SAP authentication service is not configured. Please contact the coordinator.');
      return;
    }

    setIsLoading(true);
    try {
      const session = await loginWithPassword({
        email: normalizedEmail,
        password,
        preferredRole: 'student',
      });

      setPassword('');
      pushToast({
        tone: 'success',
        title: `Signed in as ${session.user.name}`,
        detail: `${session.user.registerNumber ?? ''} · ${session.user.department}`,
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to sign in with email and password.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F4F7F6] text-[#132625]">
      <header className="border-b border-[#CFE0DD] bg-[#FFFFFF] px-6 py-3.5">
        <div className="mx-auto flex max-w-6xl items-center gap-3">
          <span className="inline-flex h-8 items-center justify-center rounded-md bg-[#0F766E] px-2.5 font-display text-xs font-extrabold tracking-wide text-[#FFFFFF]">
            SAP
          </span>
          <div className="min-w-0">
            <span className="font-display text-sm font-bold tracking-tight text-[#132625]">
              Student Academic Points
            </span>
            <span className="ml-2 hidden text-xs text-[#5A7270] sm:inline">
              Kongu Engineering College · Department of CSE
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 items-center justify-center px-4 py-10 sm:px-6">
        <div className="grid w-full max-w-4xl grid-cols-1 overflow-hidden rounded-2xl border border-[#CFE0DD] bg-[#FFFFFF] shadow-[0_14px_40px_rgba(19,38,37,0.08)] md:grid-cols-12">
          {/* Left Institutional Summary Column */}
          <div className="flex flex-col justify-center border-b border-[#CFE0DD] bg-[#0F766E] p-7 text-white md:col-span-5 md:border-b-0 md:border-r md:p-9">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#99F6E4]">
                Kongu Engineering College
              </p>
              <h1 className="mt-2.5 font-display text-3xl font-bold leading-tight tracking-tight text-white">
                SAP
              </h1>
              <p className="mt-1.5 text-base font-medium text-[#E6F5F3]">
                Student Academic Points
              </p>
              <p className="mt-4 border-t border-white/15 pt-4 text-xs font-medium text-white/80">
                Department of Computer Science and Engineering
              </p>
            </div>
          </div>

          {/* Right Authentication Column */}
          <div className="flex flex-col justify-center p-7 md:col-span-7 md:p-8">
            <div>
              <h2 className="font-display text-xl font-bold text-[#132625]">
                Institutional Sign In
              </h2>
              <p className="mt-1 text-xs text-[#5A7270]">
                {role === 'student' ? (
                  <>
                    Sign in with your verified{' '}
                    <strong className="text-[#132625]">
                      @{APP_ENV.allowedDomain}
                    </strong>{' '}
                    student credentials mapped in Student_Master.
                  </>
                ) : (
                  <>
                    Sign in with your authorized{' '}
                    <strong className="text-[#132625]">
                      @{APP_ENV.allowedDomain}
                    </strong>{' '}
                    coordinator Google account mapped in Coordinator_Master.
                  </>
                )}
              </p>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2 rounded-xl border border-[#CFE0DD] bg-[#F4F7F6] p-1">
              <button
                type="button"
                onClick={() => handleRoleSwitch('student')}
                className={`flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold transition ${
                  role === 'student'
                    ? 'bg-[#FFFFFF] text-[#0F766E] shadow-[0_1px_2px_rgba(19,38,37,0.08)]'
                    : 'text-[#5A7270] hover:text-[#132625]'
                }`}
              >
                <GraduationCap className="h-4 w-4" />
                Student Portal
              </button>
              <button
                type="button"
                onClick={() => handleRoleSwitch('coordinator')}
                className={`flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold transition ${
                  role === 'coordinator'
                    ? 'bg-[#FFFFFF] text-[#0F766E] shadow-[0_1px_2px_rgba(19,38,37,0.08)]'
                    : 'text-[#5A7270] hover:text-[#132625]'
                }`}
              >
                <ShieldCheck className="h-4 w-4" />
                Coordinator Portal
              </button>
            </div>

            {error && (
              <div className="mt-4 flex items-start gap-2 rounded-lg border border-[#F8C7C7] bg-[#FDECEC] px-3.5 py-2.5 text-xs text-[#DC2626]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {role === 'student' && (
              <form
                onSubmit={handleStudentPasswordSubmit}
                className="mt-5 space-y-3.5"
              >
                <div>
                  <label
                    htmlFor="sap-student-email"
                    className="block text-xs font-semibold text-[#132625]"
                  >
                    Institutional Email
                  </label>
                  <div className="relative mt-1.5">
                    <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#5A7270]" />
                    <input
                      id="sap-student-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={`student@${APP_ENV.allowedDomain}`}
                      autoComplete="email"
                      disabled={isLoading}
                      required
                      className="w-full rounded-lg border border-[#CFE0DD] bg-[#FFFFFF] py-2 pl-9 pr-3 text-sm text-[#132625] placeholder-[#8CA3A0] outline-none transition focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15"
                    />
                  </div>
                </div>

                <PasswordInput
                  id="sap-student-password"
                  label="Password"
                  value={password}
                  onChange={setPassword}
                  placeholder="Enter your SAP password"
                  autoComplete="current-password"
                  disabled={isLoading}
                  required
                />

                <p className="text-[11px] text-[#5A7270]">
                  Passwords are case-sensitive. Update yours anytime under Profile Settings after signing in.
                </p>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#0F766E] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#115E59] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Lock className="h-4 w-4" />
                  {isLoading ? 'Verifying credentials...' : 'Sign In to Student Portal'}
                </button>
              </form>
            )}

            {role === 'student' && googleConfigured && (
              <div className="relative my-5 flex items-center">
                <div className="grow border-t border-[#CFE0DD]" />
                <span className="mx-3 shrink-0 text-[11px] font-medium uppercase tracking-wider text-[#5A7270]">
                  or continue with Google
                </span>
                <div className="grow border-t border-[#CFE0DD]" />
              </div>
            )}

            {googleConfigured ? (
              <div
                className={`${
                  role === 'coordinator' ? 'mt-5 p-5' : 'p-4'
                } rounded-xl border border-[#CFE0DD] bg-[#F4F7F6]/65 text-center`}
              >
                <p className="mb-3 text-xs font-medium text-[#3F5755]">
                  {role === 'student'
                    ? 'Sign in with your @kongu.edu Google account'
                    : 'Continue with one of the two authorized coordinator @kongu.edu Google accounts'}
                </p>
                <div className="flex justify-center">
                  <div ref={googleBtnRef} />
                </div>
                {isLoading && role === 'coordinator' && (
                  <p className="mt-3 text-xs font-medium text-[#0F766E]">
                    Verifying Google ID token with SAP server...
                  </p>
                )}
              </div>
            ) : (
              role === 'coordinator' && (
                <div className="mt-5 rounded-lg border border-[#FCD9A8] bg-[#FEF4E6] px-4 py-3 text-xs text-[#92400E]">
                  <div className="flex items-start gap-2">
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" />
                    <div>
                      <p className="font-semibold">
                        Google OAuth Client ID Not Configured
                      </p>
                      <p className="mt-1 text-[11px] leading-relaxed">
                        Set <code>VITE_GOOGLE_CLIENT_ID</code> and{' '}
                        <code>VITE_GAS_WEBAPP_URL</code> in <code>.env</code> and restart
                        the portal. Server-side Google ID token verification is required
                        for coordinator logins.
                      </p>
                    </div>
                  </div>
                </div>
              )
            )}
          </div>
        </div>
      </main>
    </div>
  );
};
