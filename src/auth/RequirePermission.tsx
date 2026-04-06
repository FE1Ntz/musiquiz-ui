import { Navigate } from 'react-router-dom';
import useAuth from './useAuth';
import type { ReactNode } from 'react';

export default function RequirePermission({ permission, children }: { permission: string; children: ReactNode }) {
  const { hasPermission } = useAuth();

  if (!hasPermission(permission)) {
    return <Navigate to="/forbidden" replace />;
  }

  return <>{children}</>;
}

