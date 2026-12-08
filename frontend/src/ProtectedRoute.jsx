// Purpose: Prevent unauthenticated users from opening routes that require a signed-in account.
import { Navigate } from 'react-router-dom';
import { useAuth } from './AuthContext';

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  // Wait for session restoration before deciding whether to show the page or redirect.
  if (loading) return <div>Loading...</div>;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}
