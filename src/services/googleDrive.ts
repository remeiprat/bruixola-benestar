import type { WellbeingAppState } from '../types/wellbeing';
import { parseAndValidateBackupJson, serializeBackupJson } from '../utils/storage';

export const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file';
export const DRIVE_FOLDER_NAME = 'Brúixola de Benestar';
export const DRIVE_FILE_NAME = 'bruixola-benestar-dades.json';
const GIS_SCRIPT_URL = 'https://accounts.google.com/gsi/client';

export class DriveAuthExpiredError extends Error {
  constructor(message = 'La sessió de Google Drive ha caducat. Torna a connectar-t’hi.') {
    super(message);
    this.name = 'DriveAuthExpiredError';
  }
}

interface GoogleTokenResponse {
  access_token?: string;
  expires_in?: number;
  error?: string;
  error_description?: string;
}

interface GoogleTokenClient {
  requestAccessToken: (overrideConfig?: { prompt?: '' | 'consent' | 'select_account' }) => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (response: GoogleTokenResponse) => void;
            error_callback?: (error: { type?: string; message?: string }) => void;
          }) => GoogleTokenClient;
          revoke?: (token: string, done?: () => void) => void;
        };
      };
    };
  }
}

export function getGoogleClientId(): string {
  const raw = import.meta.env.VITE_GOOGLE_CLIENT_ID;
  return typeof raw === 'string' ? raw.trim() : '';
}

export function isGoogleDriveConfigured(): boolean {
  return getGoogleClientId().length > 0;
}

let gisLoadPromise: Promise<void> | null = null;

export function loadGoogleIdentityScript(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Entorn sense navegador.'));
  }
  if (window.google?.accounts?.oauth2) {
    return Promise.resolve();
  }
  if (gisLoadPromise) return gisLoadPromise;

  gisLoadPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${GIS_SCRIPT_URL}"]`
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener(
        'error',
        () => reject(new Error('No s’ha pogut carregar Google Identity Services.')),
        { once: true }
      );
      return;
    }

    const script = document.createElement('script');
    script.src = GIS_SCRIPT_URL;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      gisLoadPromise = null;
      reject(new Error('No s’ha pogut carregar l’accés de Google. Comprova la connexió.'));
    };
    document.head.appendChild(script);
  });

  return gisLoadPromise;
}

export interface AccessTokenResult {
  accessToken: string;
  expiresAt: number;
}

export async function requestDriveAccessToken(
  prompt: '' | 'consent' | 'select_account' = 'select_account'
): Promise<AccessTokenResult> {
  const clientId = getGoogleClientId();
  if (!clientId) {
    throw new Error('Falta configurar VITE_GOOGLE_CLIENT_ID.');
  }

  await loadGoogleIdentityScript();
  const oauth2 = window.google?.accounts?.oauth2;
  if (!oauth2) {
    throw new Error('Google Identity Services no està disponible en aquest navegador.');
  }

  return new Promise<AccessTokenResult>((resolve, reject) => {
    const tokenClient = oauth2.initTokenClient({
      client_id: clientId,
      scope: DRIVE_SCOPE,
      callback: (response) => {
        if (response.error || !response.access_token) {
          reject(
            new Error(
              response.error_description ||
                'No s’ha completat l’autorització amb Google Drive.'
            )
          );
          return;
        }
        const expiresInSec = typeof response.expires_in === 'number' ? response.expires_in : 3500;
        resolve({
          accessToken: response.access_token,
          expiresAt: Date.now() + Math.max(60, expiresInSec - 60) * 1000,
        });
      },
      error_callback: (err) => {
        if (err.type === 'popup_closed') {
          reject(new Error('Has tancat la finestra d’accés de Google abans de completar-la.'));
        } else {
          reject(new Error(err.message || 'No s’ha pogut obrir la finestra d’accés de Google.'));
        }
      },
    });

    tokenClient.requestAccessToken({ prompt });
  });
}

export function revokeDriveToken(token: string | null): void {
  if (!token) return;
  try {
    window.google?.accounts?.oauth2?.revoke?.(token);
  } catch {
    // Ignore revoke errors
  }
}

async function driveFetch(url: string, token: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${token}`);
  const response = await fetch(url, { ...init, headers });
  if (response.status === 401) {
    throw new DriveAuthExpiredError();
  }
  return response;
}

export interface DriveFileRef {
  id: string;
  name: string;
  webViewLink: string | null;
  isNewlyCreated?: boolean;
}

async function findOrCreateAppFolder(token: string): Promise<string> {
  const q = encodeURIComponent(
    `name = '${DRIVE_FOLDER_NAME}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`
  );
  const listRes = await driveFetch(
    `https://www.googleapis.com/drive/v3/files?q=${q}&spaces=drive&fields=files(id,name)&pageSize=5`,
    token
  );
  if (!listRes.ok) {
    throw new Error('No s’ha pogut consultar la carpeta de Google Drive.');
  }
  const listData = (await listRes.json()) as { files?: { id: string; name: string }[] };
  if (listData.files && listData.files.length > 0) {
    return listData.files[0].id;
  }

  const createRes = await driveFetch(
    'https://www.googleapis.com/drive/v3/files?fields=id,name',
    token,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: DRIVE_FOLDER_NAME,
        mimeType: 'application/vnd.google-apps.folder',
      }),
    }
  );
  if (!createRes.ok) {
    throw new Error('No s’ha pogut crear la carpeta a Google Drive.');
  }
  const created = (await createRes.json()) as { id: string };
  return created.id;
}

export async function findOrCreateDriveFile(
  token: string,
  cachedFileId: string | null,
  initialState: WellbeingAppState
): Promise<DriveFileRef> {
  // 1. Verify cached file ID if available
  if (cachedFileId) {
    const checkRes = await driveFetch(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
        cachedFileId
      )}?fields=id,name,trashed,webViewLink`,
      token
    );
    if (checkRes.ok) {
      const data = (await checkRes.json()) as {
        id: string;
        name: string;
        trashed?: boolean;
        webViewLink?: string;
      };
      if (!data.trashed) {
        return {
          id: data.id,
          name: data.name,
          webViewLink: data.webViewLink ?? null,
        };
      }
    }
  }

  // 2. Search existing file created by this app
  const q = encodeURIComponent(
    `name = '${DRIVE_FILE_NAME}' and trashed = false and mimeType != 'application/vnd.google-apps.folder'`
  );
  const searchRes = await driveFetch(
    `https://www.googleapis.com/drive/v3/files?q=${q}&spaces=drive&fields=files(id,name,webViewLink,modifiedTime)&orderBy=modifiedTime%20desc&pageSize=5`,
    token
  );
  if (!searchRes.ok) {
    throw new Error('No s’ha pogut buscar el fitxer de dades a Google Drive.');
  }
  const searchData = (await searchRes.json()) as {
    files?: { id: string; name: string; webViewLink?: string }[];
  };
  if (searchData.files && searchData.files.length > 0) {
    const match = searchData.files[0];
    return {
      id: match.id,
      name: match.name,
      webViewLink: match.webViewLink ?? null,
    };
  }

  // 3. Create folder + visible JSON file in "El meu Drive"
  const folderId = await findOrCreateAppFolder(token);
  const boundary = `bruixola_${Date.now()}`;
  const metadata = {
    name: DRIVE_FILE_NAME,
    mimeType: 'application/json',
    parents: [folderId],
    description: 'Dades de benestar quotidià de Brúixola de Benestar.',
  };
  const jsonContent = serializeBackupJson(initialState);

  const multipartBody =
    `--${boundary}\r\n` +
    'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
    `${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\n` +
    'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
    `${jsonContent}\r\n` +
    `--${boundary}--`;

  const createRes = await driveFetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink',
    token,
    {
      method: 'POST',
      headers: {
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body: multipartBody,
    }
  );
  if (!createRes.ok) {
    throw new Error('No s’ha pogut crear el fitxer de dades a Google Drive.');
  }
  const created = (await createRes.json()) as {
    id: string;
    name: string;
    webViewLink?: string;
  };
  return {
    id: created.id,
    name: created.name,
    webViewLink: created.webViewLink ?? null,
    isNewlyCreated: true,
  };
}

export async function downloadDriveState(
  token: string,
  fileId: string
): Promise<WellbeingAppState | null> {
  const res = await driveFetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`,
    token
  );
  if (!res.ok) {
    throw new Error('No s’han pogut llegir les dades des de Google Drive.');
  }
  const text = await res.text();
  if (!text.trim()) return null;
  const parsed = parseAndValidateBackupJson(text);
  if (!parsed.ok) {
    throw new Error(`El fitxer de Google Drive no té un format vàlid: ${parsed.error}`);
  }
  return parsed.state;
}

export async function uploadDriveState(
  token: string,
  fileId: string,
  state: WellbeingAppState
): Promise<void> {
  const body = serializeBackupJson(state);
  const res = await driveFetch(
    `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(
      fileId
    )}?uploadType=media`,
    token,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json; charset=UTF-8',
      },
      body,
    }
  );
  if (!res.ok) {
    throw new Error('No s’han pogut pujar els canvis a Google Drive.');
  }
}
