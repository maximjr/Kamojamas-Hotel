import React from 'react';
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

export const ProtectedRoute = ({ children }: { children: React.JSX.Element }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return null;

  if (!user) {
    // Redirect to login but save the attempted url
    return <Navigate to="/auth" state={{ from: location }} replace />;
  }

  return children;
};

export const AdminRoute = ({ 
  children, 
  allowedRoles = ["SUPER_ADMIN", "ADMIN", "MANAGER", "RECEPTIONIST", "ACCOUNTANT", "STAFF"] 
}: { 
  children: React.JSX.Element;
  allowedRoles?: string[];
}) => {
  const { user, userData, loading, hasRole } = useAuth();
  const location = useLocation();

  if (loading) return null;

  const hasAccess = hasRole(allowedRoles);

  if (!user || !userData || !hasAccess) {
    // Redirect to homepage or dashboard if not permitted
    return <Navigate to="/" replace />;
  }

  return children;
};
