/**
 * ┌─────────────────────────────────────────────┐
 * │       SCHOPY — SESSION MANAGER              │
 * │  Auth sync · Token refresh · Idle timeout   │
 * └─────────────────────────────────────────────┘
 */

import { useEffect, useRef, useCallback } from 'react';
import { AppState } from 'react-native';
import { auth } from '../config/firebaseConfig';
import { onAuthStateChanged } from 'firebase/auth';
import { useStore } from '../store/useStore';
import { logSecurityEvent, SecurityEventType, isSessionFresh } from './security';
import {
  TOKEN_REFRESH_INTERVAL_MS,
  IDLE_TIMEOUT_MS,
} from '../config/constants';

const MIN_BACKGROUND_MS = 60 * 60 * 1000;

export const useSessionManager = (onExpired, loginTimestamp = null) => {
  const tokenRefreshTimer = useRef(null);
  const idleTimer = useRef(null);
  const backgroundTime = useRef(null);

  const scheduleTokenRefresh = useCallback(() => {
    if (tokenRefreshTimer.current) clearInterval(tokenRefreshTimer.current);

    tokenRefreshTimer.current = setInterval(async () => {
      const user = auth.currentUser;
      if (!user) return;

      try {
        await user.getIdToken(true);
        logSecurityEvent(SecurityEventType.TOKEN_REFRESHED, {
          uid: user.uid,
        });
      } catch (err) {
        logSecurityEvent(SecurityEventType.SESSION_EXPIRED, {
          reason: 'token_refresh_failed',
          error: err?.message,
        });
        onExpired?.();
      }
    }, TOKEN_REFRESH_INTERVAL_MS);
  }, [onExpired]);

  const resetIdleTimer = useCallback(() => {
    if (idleTimer.current) clearTimeout(idleTimer.current);

    idleTimer.current = setTimeout(() => {
      if (!auth.currentUser) return;
      logSecurityEvent(SecurityEventType.SESSION_EXPIRED, {
        reason: 'idle_timeout',
        idleMs: IDLE_TIMEOUT_MS,
      });
      onExpired?.();
    }, IDLE_TIMEOUT_MS);
  }, [onExpired]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', async (nextState) => {
      if (nextState === 'background' || nextState === 'inactive') {
        backgroundTime.current = Date.now();
      }

      if (nextState === 'active' && backgroundTime.current) {
        const elapsed = Date.now() - backgroundTime.current;
        backgroundTime.current = null;

        if (elapsed > MIN_BACKGROUND_MS) {
          const user = auth.currentUser;
          if (user) {
            try {
              await user.getIdToken(true);
              logSecurityEvent(SecurityEventType.TOKEN_REFRESHED, {
                trigger: 'foreground_resume',
                elapsed,
              });
            } catch {
              logSecurityEvent(SecurityEventType.SESSION_EXPIRED, {
                reason: 'foreground_revalidation_failed',
              });
              onExpired?.();
            }
          }
        }
        resetIdleTimer();
      }
    });

    return () => subscription.remove();
  }, [onExpired, resetIdleTimer]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      const syncAuthUser = useStore.getState().syncAuthUser;
      await syncAuthUser(user);

      if (user) {
        if (loginTimestamp && !isSessionFresh(loginTimestamp)) {
          logSecurityEvent(SecurityEventType.SESSION_EXPIRED, {
            reason: 'session_max_age_exceeded',
            loginTimestamp,
          });
          onExpired?.();
          return;
        }
        scheduleTokenRefresh();
        resetIdleTimer();
      } else {
        if (tokenRefreshTimer.current) clearInterval(tokenRefreshTimer.current);
        if (idleTimer.current) clearTimeout(idleTimer.current);
      }
    });

    return () => {
      unsubscribe();
      if (tokenRefreshTimer.current) clearInterval(tokenRefreshTimer.current);
      if (idleTimer.current) clearTimeout(idleTimer.current);
    };
  }, [loginTimestamp, onExpired, scheduleTokenRefresh, resetIdleTimer]);

  return { resetIdleTimer };
};
