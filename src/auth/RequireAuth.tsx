import { Navigate, useLocation } from 'react-router-dom';
import useAuth from './useAuth';
import { LoadingBlock } from '../components/ui/Feedback';
import type { ReactNode } from 'react';

export default function RequireAuth({ children }: { children: ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) return <LoadingBlock text="Checking session…" />;

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
}

