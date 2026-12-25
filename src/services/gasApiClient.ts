import { APP_ENV, isGasBackendConfigured } from './config';

export interface GasResponse<T> {
  ok: boolean;
  data?: T;
  error?: string;
}

/**
 * Communicates with the deployed Google Apps Script Web App (`doPost`).
 *
 * Uses `text/plain;charset=utf-8` so cross-origin Vite SPA -> script.google.com
 * POST requests qualify as CORS simple requests (Google Apps Script does not
 * expose OPTIONS preflight handlers).
 */
export async function callGasApi<T>(
  action: string,
  payload: Record<string, unknown>,
  idToken?: string
): Promise<T> {
  if (!isGasBackendConfigured()) {
    throw new Error('Google Apps Script Web App URL is not configured.');
  }

  const response = await fetch(APP_ENV.gasWebAppUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify({
      action,
      idToken: idToken ?? '',
      payload,
    }),
    redirect: 'follow',
  });

  if (!response.ok) {
    throw new Error(`Google Apps Script request failed (HTTP ${response.status}).`);
  }

  const json = (await response.json()) as GasResponse<T>;
  if (!json || !json.ok) {
    throw new Error(json?.error || 'Google Apps Script returned an error.');
  }

  return json.data as T;
}
