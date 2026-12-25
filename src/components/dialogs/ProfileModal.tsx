import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  KeyRound,
  Mail,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { useAppContext } from '../../context/AppContext';
import type { AuthMode, AuthUser } from '../../types/auth';
import { evaluatePasswordStrength } from '../../utils/validators';
import { Badge } from '../common/Badge';
import { PasswordInput, PasswordStrengthMeter } from '../common/PasswordFields';

interface ProfileModalProps {
  user: AuthUser | null;
  authMode: AuthMode;
  open: boolean;
  onClose: () => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  user,
  authMode,
  open,
  onClose,
}) => {
  const { changePassword, pushToast } = useAppContext();

  const [isChangeOpen, setIsChangeOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [pwdError, setPwdError] = useState('');
  const [pwdSuccess, setPwdSuccess] = useState('');

  const strength = useMemo(
    () =>
      evaluatePasswordStrength(newPassword, {
        email: user?.email,
        registerNumber: user?.registerNumber,
        currentPassword: currentPassword || undefined,
      }),
    [newPassword, user?.email, user?.registerNumber, currentPassword]
  );

  if (!open || !user) return null;

  const resetPasswordForm = () => {
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setPwdError('');
  };

  const handleClose = () => {
    resetPasswordForm();
    setPwdSuccess('');
    setIsChangeOpen(false);
    onClose();
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdError('');
    setPwdSuccess('');

    if (!currentPassword) {
      setPwdError('Enter your current password.');
      return;
    }
    if (!strength.valid) {
      setPwdError(strength.error ?? 'Choose a stronger password.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwdError('New password and confirmation do not match.');
      return;
    }

    setIsSaving(true);
    try {
      await changePassword({
        currentPassword,
        newPassword,
      });
      resetPasswordForm();
      setPwdSuccess('Your password has been updated.');
      pushToast({
        tone: 'success',
        title: 'Password updated',
        detail: 'Your SAP account password has been changed successfully.',
      });
    } catch (err) {
      setPwdError(
        err instanceof Error
          ? err.message
          : 'Unable to update password. Please verify your current password.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#132625]/45 p-4 backdrop-blur-[2px]"
      onClick={handleClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-xl border border-[#CFE0DD] bg-[#FFFFFF] shadow-[0_20px_50px_rgba(19,38,37,0.18)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#CFE0DD] px-6 py-4">
          <h3 className="font-display text-base font-semibold text-[#132625]">
            Institutional Account Profile
          </h3>
          <button
            type="button"
            onClick={handleClose}
            className="rounded-lg p-1 text-[#5A7270] hover:bg-[#E6F0EE]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#0F766E] font-display text-xl font-bold text-[#FFFFFF] ring-2 ring-[#15803D]/25">
              {user.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <h4 className="font-display text-lg font-semibold text-[#132625]">
                {user.name}
              </h4>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <Badge tone={user.role === 'coordinator' ? 'forest' : 'bronze'}>
                  {user.role === 'coordinator' ? (
                    <>
                      <ShieldCheck className="h-3 w-3" /> SAP Coordinator
                    </>
                  ) : (
                    <>
                      <User className="h-3 w-3" /> Student
                    </>
                  )}
                </Badge>
                {user.registerNumber && (
                  <span className="font-mono text-xs text-[#3F5755]">
                    {user.registerNumber}
                  </span>
                )}
              </div>
            </div>
          </div>

          <dl className="mt-6 space-y-3 rounded-lg border border-[#CFE0DD] bg-[#F4F7F6]/70 p-4 text-sm">
            <div className="flex items-center justify-between gap-4">
              <dt className="text-xs text-[#5A7270]">Department</dt>
              <dd className="text-right font-medium text-[#132625]">
                {user.department}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-xs text-[#5A7270]">Institutional Email</dt>
              <dd className="flex items-center gap-1.5 text-right font-medium text-[#132625]">
                <Mail className="h-3.5 w-3.5 text-[#5A7270]" />
                {user.email}
              </dd>
            </div>
            {user.role === 'student' ? (
              <div className="flex items-center justify-between gap-4">
                <dt className="text-xs text-[#5A7270]">Class</dt>
                <dd className="font-medium text-[#132625]">
                  Year {user.year} · Sem {user.semester} · Section {user.section}
                </dd>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-xs text-[#5A7270]">Designation</dt>
                  <dd className="text-right font-medium text-[#132625]">
                    {user.designation}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-xs text-[#5A7270]">Assigned Section</dt>
                  <dd className="text-right font-medium text-[#132625]">
                    {user.section}
                  </dd>
                </div>
              </>
            )}
            <div className="flex items-center justify-between gap-4 border-t border-[#DFECEA] pt-2.5">
              <dt className="text-xs text-[#5A7270]">Authentication</dt>
              <dd className="flex items-center gap-1 text-xs font-semibold text-[#15803D]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {authMode === 'google'
                  ? 'Verified Google Account'
                  : 'Verified Student Password'}
              </dd>
            </div>
          </dl>

          {user.role === 'student' && (
            <div className="mt-5 rounded-lg border border-[#CFE0DD] bg-[#F4F7F6]/45 p-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <KeyRound className="h-4 w-4 text-[#0F766E]" />
                  <div>
                    <h5 className="text-xs font-semibold text-[#132625]">
                      Change Password
                    </h5>
                    <p className="text-[11px] text-[#5A7270]">
                      Update your individual student portal password
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsChangeOpen((prev) => !prev);
                    setPwdError('');
                    setPwdSuccess('');
                  }}
                  className="rounded-md border border-[#CFE0DD] bg-[#FFFFFF] px-2.5 py-1 text-xs font-semibold text-[#0F766E] hover:bg-[#E6F0EE]"
                >
                  {isChangeOpen ? 'Hide' : 'Update'}
                </button>
              </div>

              {pwdSuccess && !isChangeOpen && (
                <div className="mt-3 flex items-start gap-2 rounded-lg border border-[#BAE6CF] bg-[#ECFDF5] px-3 py-2 text-xs text-[#15803D]">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{pwdSuccess}</span>
                </div>
              )}

              {isChangeOpen && (
                <form
                  onSubmit={handlePasswordSubmit}
                  className="mt-4 space-y-3 border-t border-[#DFECEA] pt-3.5"
                >
                  {pwdError && (
                    <div className="flex items-start gap-2 rounded-lg border border-[#F8C7C7] bg-[#FDECEC] px-3 py-2 text-xs text-[#DC2626]">
                      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>{pwdError}</span>
                    </div>
                  )}

                  {pwdSuccess && (
                    <div className="flex items-start gap-2 rounded-lg border border-[#BAE6CF] bg-[#ECFDF5] px-3 py-2 text-xs text-[#15803D]">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>{pwdSuccess}</span>
                    </div>
                  )}

                  <PasswordInput
                    id="profile-current-password"
                    label="Current Password"
                    value={currentPassword}
                    onChange={setCurrentPassword}
                    placeholder="Enter current password"
                    autoComplete="current-password"
                    disabled={isSaving}
                    required
                  />

                  <PasswordInput
                    id="profile-new-password"
                    label="New Password"
                    value={newPassword}
                    onChange={setNewPassword}
                    placeholder="Create a new strong password"
                    autoComplete="new-password"
                    disabled={isSaving}
                    required
                  />

                  <PasswordStrengthMeter evaluation={strength} />

                  <PasswordInput
                    id="profile-confirm-password"
                    label="Confirm New Password"
                    value={confirmPassword}
                    onChange={setConfirmPassword}
                    placeholder="Re-enter new password"
                    autoComplete="new-password"
                    disabled={isSaving}
                    required
                  />

                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        resetPasswordForm();
                        setIsChangeOpen(false);
                      }}
                      disabled={isSaving}
                      className="rounded-lg border border-[#CFE0DD] bg-[#FFFFFF] px-3 py-1.5 text-xs font-medium text-[#5A7270] hover:bg-[#E6F0EE]"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSaving}
                      className="rounded-lg bg-[#0F766E] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#115E59] disabled:opacity-60"
                    >
                      {isSaving ? 'Updating...' : 'Save New Password'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          <div className="mt-5 flex justify-end">
            <button
              type="button"
              onClick={handleClose}
              className="rounded-lg border border-[#CFE0DD] bg-[#FFFFFF] px-4 py-1.5 text-xs font-medium text-[#132625] hover:bg-[#E6F0EE]"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
