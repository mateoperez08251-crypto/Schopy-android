/**
 * ┌─────────────────────────────────────────────┐
 * │       SCHOPY — SESSION MANAGER              │
 * │  Adaptador React del coordinador de sesión  │
 * └─────────────────────────────────────────────┘
 */

import { useEffect, useCallback } from 'react';
import { getAppSessionCoordinator } from '../adapters/firebaseSessionAdapter';

export const useSessionManager = () => {
  useEffect(() => {
    const coordinator = getAppSessionCoordinator();
    const stop = coordinator.start();
    return () => {
      stop?.();
    };
  }, []);

  const resetIdleTimer = useCallback(() => {
    getAppSessionCoordinator().recordActivity();
  }, []);

  return { resetIdleTimer };
};
