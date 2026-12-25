/**
 * SAP — Student Academic Points
 * Runtime configuration
 *
 * Never store OAuth client secrets or live institutional endpoints in source code.
 */

export const APP_ENV = {
  googleClientId:
    (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)
      ?.trim() || '',

  gasWebAppUrl:
    (import.meta.env.VITE_GAS_WEBAPP_URL as string | undefined)
      ?.trim() || '',

  allowedDomain:
    (import.meta.env.VITE_ALLOWED_EMAIL_DOMAIN as string | undefined)
      ?.trim()
      .toLowerCase() || 'kongu.edu',
};

export function isGoogleAuthConfigured(): boolean {
  return Boolean(APP_ENV.googleClientId);
}

export function isGasBackendConfigured(): boolean {
  return Boolean(APP_ENV.gasWebAppUrl);
}

export function isLiveGoogleIntegrationEnabled(): boolean {
  return (
    isGoogleAuthConfigured() &&
    isGasBackendConfigured()
  );
}
