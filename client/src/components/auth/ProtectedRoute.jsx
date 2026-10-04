import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import LoadingState from '../ui/LoadingState';

/**
 * ProtectedRoute Component
 * Guards application console routes against unauthenticated access.
 * Redirects unauthorized visitors to /login while preserving the target route in state.
 */
export const ProtectedRoute = ({ children, requiredRole }) => {
  const { isAuthenticated, loading, user, isAdmin } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#07152B] flex items-center justify-center p-4">
        <LoadingState message="Authenticating PlateGuard session..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Optional role restriction check
  if (requiredRole === 'admin' && !isAdmin) {
    return <Navigate to="/app/dashboard" replace />;
  }

  return children;
};

export default ProtectedRoute;
