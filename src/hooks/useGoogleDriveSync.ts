import { useCallback, useEffect, useRef, useState } from 'react';
import {
  DriveAuthExpiredError,
  downloadDriveState,
  findOrCreateDriveFile,
  isGoogleDriveConfigured,
  requestDriveAccessToken,
  revokeDriveToken,
  uploadDriveState,
} from '../services/googleDrive';
import type {
  DriveSyncMetadata,
  DriveSyncStatus,
  WellbeingAppState,
} from '../types/wellbeing';
import { mergeAppStates, statesAreEqual } from '../utils/merge';
import {
  clearDriveMetadata,
  createInitialDriveMetadata,
  loadDriveMetadata,
  saveDriveMetadata,
} from '../utils/storage';

interface UseGoogleDriveSyncParams {
  state: WellbeingAppState;
  onApplyRemoteState: (merged: WellbeingAppState) => void;
}

export interface GoogleDriveSyncController {
  isConfigured: boolean;
  status: DriveSyncStatus;
  metadata: DriveSyncMetadata;
  errorMessage: string | null;
  connect: () => Promise<boolean>;
  syncNow: () => Promise<boolean>;
  disconnect: () => void;
}

export function useGoogleDriveSync({
  state,
  onApplyRemoteState,
}: UseGoogleDriveSyncParams): GoogleDriveSyncController {
  const configured = isGoogleDriveConfigured();
  const [metadata, setMetadata] = useState<DriveSyncMetadata>(() => loadDriveMetadata());
  const [status, setStatus] = useState<DriveSyncStatus>(() => {
    if (!configured) return 'unconfigured';
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      return loadDriveMetadata().enabled ? 'offline' : 'disconnected';
    }
    return loadDriveMetadata().enabled ? 'needs-reconnect' : 'disconnected';
  });
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const tokenRef = useRef<{ value: string; expiresAt: number } | null>(null);
  const stateRef = useRef<WellbeingAppState>(state);
  const metaRef = useRef<DriveSyncMetadata>(metadata);
  const isSyncingRef = useRef(false);
  const suppressNextAutoUploadRef = useRef(false);

  stateRef.current = state;
  metaRef.current = metadata;

  const persistMetadata = useCallback((next: DriveSyncMetadata) => {
    metaRef.current = next;
    setMetadata(next);
    saveDriveMetadata(next);
  }, []);

  const getValidToken = useCallback(async (interactive: boolean): Promise<string | null> => {
    const cached = tokenRef.current;
    if (cached && cached.expiresAt > Date.now()) {
      return cached.value;
    }
    if (!interactive) {
      return null;
    }
    const res = await requestDriveAccessToken('select_account');
    tokenRef.current = { value: res.accessToken, expiresAt: res.expiresAt };
    return res.accessToken;
  }, []);

  const performSync = useCallback(
    async (interactive: boolean): Promise<boolean> => {
      if (!configured) {
        setStatus('unconfigured');
        return false;
      }
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setStatus('offline');
        setErrorMessage('Sense connexió a internet. Les dades es guarden localment.');
        return false;
      }
      if (isSyncingRef.current) return false;

      isSyncingRef.current = true;
      setErrorMessage(null);
      setStatus(interactive && !metaRef.current.enabled ? 'connecting' : 'syncing');

      try {
        const token = await getValidToken(interactive);
        if (!token) {
          setStatus(metaRef.current.enabled ? 'needs-reconnect' : 'disconnected');
          return false;
        }

        const currentLocal = stateRef.current;
        const fileRef = await findOrCreateDriveFile(token, metaRef.current.fileId, currentLocal);

        let finalState = currentLocal;
        if (!fileRef.isNewlyCreated) {
          const remoteState = await downloadDriveState(token, fileRef.id);
          if (remoteState) {
            finalState = mergeAppStates(currentLocal, remoteState);
            if (!statesAreEqual(finalState, currentLocal)) {
              suppressNextAutoUploadRef.current = true;
              onApplyRemoteState(finalState);
            }
            if (!statesAreEqual(finalState, remoteState)) {
              await uploadDriveState(token, fileRef.id, finalState);
            }
          } else {
            await uploadDriveState(token, fileRef.id, currentLocal);
          }
        }

        const now = new Date().toISOString();
        persistMetadata({
          enabled: true,
          fileId: fileRef.id,
          webViewLink: fileRef.webViewLink,
          lastSyncedAt: now,
        });
        setStatus('synced');
        return true;
      } catch (err) {
        if (err instanceof DriveAuthExpiredError) {
          tokenRef.current = null;
          setStatus('needs-reconnect');
          setErrorMessage(err.message);
        } else {
          setStatus(metaRef.current.enabled ? 'error' : 'disconnected');
          setErrorMessage(
            err instanceof Error
              ? err.message
              : 'Error inesperat en sincronitzar amb Google Drive.'
          );
        }
        return false;
      } finally {
        isSyncingRef.current = false;
      }
    },
    [configured, getValidToken, onApplyRemoteState, persistMetadata]
  );

  const connect = useCallback(() => performSync(true), [performSync]);

  const syncNow = useCallback(async () => {
    const hasToken = tokenRef.current && tokenRef.current.expiresAt > Date.now();
    return performSync(!hasToken);
  }, [performSync]);

  const disconnect = useCallback(() => {
    revokeDriveToken(tokenRef.current?.value ?? null);
    tokenRef.current = null;
    clearDriveMetadata();
    const empty = createInitialDriveMetadata();
    metaRef.current = empty;
    setMetadata(empty);
    setErrorMessage(null);
    setStatus(configured ? 'disconnected' : 'unconfigured');
  }, [configured]);

  // Auto-sync changes (2s debounce) when Drive is enabled and token is active
  useEffect(() => {
    if (!configured || !metadata.enabled) return;
    if (suppressNextAutoUploadRef.current) {
      suppressNextAutoUploadRef.current = false;
      return;
    }

    const hasValidToken = Boolean(
      tokenRef.current && tokenRef.current.expiresAt > Date.now()
    );
    if (!hasValidToken) return;

    const timer = window.setTimeout(() => {
      void performSync(false);
    }, 1800);

    return () => window.clearTimeout(timer);
  }, [state, configured, metadata.enabled, performSync]);

  // Listen to browser online/offline transitions
  useEffect(() => {
    if (!configured || !metadata.enabled) return;

    const handleOffline = () => setStatus('offline');
    const handleOnline = () => {
      if (tokenRef.current && tokenRef.current.expiresAt > Date.now()) {
        void performSync(false);
      } else {
        setStatus('needs-reconnect');
      }
    };

    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, [configured, metadata.enabled, performSync]);

  return {
    isConfigured: configured,
    status,
    metadata,
    errorMessage,
    connect,
    syncNow,
    disconnect,
  };
}
