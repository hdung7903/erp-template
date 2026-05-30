'use client';

import React from 'react';
import { useAuth } from '@/hooks/use-auth';

interface PermissionGateProps {
  children: React.ReactNode;
  allowedPermissions?: string[];
  allowedRoles?: string[];
  matchMode?: 'all' | 'any';
  fallback?: React.ReactNode;
}

export function PermissionGate({
  children,
  allowedPermissions = [],
  allowedRoles = [],
  matchMode = 'all',
  fallback = null,
}: PermissionGateProps) {
  const { hasPermission, currentRole } = useAuth();

  // 1. Role-based check
  if (allowedRoles.length > 0 && currentRole) {
    if (!allowedRoles.includes(currentRole)) {
      return <>{fallback}</>;
    }
  }

  // 2. Permission-based check
  if (allowedPermissions.length > 0) {
    if (matchMode === 'all') {
      const hasAll = allowedPermissions.every((perm) => hasPermission(perm));
      if (!hasAll) {
        return <>{fallback}</>;
      }
    } else {
      const hasAny = allowedPermissions.some((perm) => hasPermission(perm));
      if (!hasAny) {
        return <>{fallback}</>;
      }
    }
  }

  return <>{children}</>;
}
