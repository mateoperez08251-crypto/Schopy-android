/**
 * ┌─────────────────────────────────────────────┐
 * │       SCHOPY — AUTH & ADMIN GUARD           │
 * │  HOC · Hook · RBAC Admin verification       │
 * └─────────────────────────────────────────────┘
 */

import React, { useEffect, useCallback, useState } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { useStore } from '../store/useStore';
import { getAppSessionCoordinator } from '../adapters/firebaseSessionAdapter';
import { logSecurityEvent, SecurityEventType } from './security';

export const useAuthGuard = (navigation) => {
  const isLoggedIn = useStore((s) => s.isLoggedIn);
  const storeUser = useStore((s) => s.user);
  const logout = useStore((s) => s.logout);

  const forceLogout = useCallback(
    async (reason) => {
      logSecurityEvent(SecurityEventType.UNAUTHORIZED_NAV, {
        reason,
        screen: navigation?.getCurrentRoute?.()?.name,
      });
      await logout();
      navigation?.reset?.({
        index: 0,
        routes: [{ name: 'Login' }],
      });
    },
    [logout, navigation]
  );

  useEffect(() => {
    const verification = getAppSessionCoordinator().verifyActiveSession();
    if (!verification.ok) {
      forceLogout(verification.reason);
    }
  }, [isLoggedIn, storeUser, forceLogout]);

  const isVerified = getAppSessionCoordinator().verifyActiveSession().ok;
  return { isVerified };
};

export const useAdminGuard = (navigation) => {
  const { isVerified } = useAuthGuard(navigation);
  const [adminState, setAdminState] = useState({ checking: true, isAdmin: false });

  useEffect(() => {
    let active = true;
    const verifyAdmin = async () => {
      if (!isVerified) {
        if (active) setAdminState({ checking: false, isAdmin: false });
        return;
      }

      const result = await getAppSessionCoordinator().verifyAdminAccess();
      if (!active) return;

      if (!result.isAdmin) {
        setAdminState({ checking: false, isAdmin: false });
        navigation?.reset?.({
          index: 0,
          routes: [{ name: 'Tabs' }],
        });
        return;
      }

      setAdminState({ checking: false, isAdmin: true });
    };

    verifyAdmin();
    return () => {
      active = false;
    };
  }, [isVerified, navigation]);

  return {
    isChecking: adminState.checking,
    isAdmin: isVerified && adminState.isAdmin,
  };
};

export const withAuthGuard = (WrappedComponent) => {
  const GuardedComponent = (props) => {
    const { isVerified } = useAuthGuard(props.navigation);

    if (!isVerified) {
      return (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#FF8C00" />
        </View>
      );
    }

    return <WrappedComponent {...props} />;
  };

  GuardedComponent.displayName = `AuthGuarded(${
    WrappedComponent.displayName || WrappedComponent.name || 'Component'
  })`;

  return GuardedComponent;
};

export const withAdminGuard = (WrappedComponent) => {
  const AdminGuardedComponent = (props) => {
    const { isChecking, isAdmin } = useAdminGuard(props.navigation);

    if (isChecking || !isAdmin) {
      return (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#FF8C00" />
        </View>
      );
    }

    return <WrappedComponent {...props} />;
  };

  AdminGuardedComponent.displayName = `AdminGuarded(${
    WrappedComponent.displayName || WrappedComponent.name || 'Component'
  })`;

  return AdminGuardedComponent;
};

export const ProtectedScreen = ({ navigation, children, fallback }) => {
  const { isVerified } = useAuthGuard(navigation);

  if (!isVerified) {
    return (
      fallback || (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#FF8C00" />
        </View>
      )
    );
  }

  return children;
};

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0A0A0A',
  },
});
