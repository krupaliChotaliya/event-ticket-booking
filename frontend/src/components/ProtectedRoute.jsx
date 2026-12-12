import { Navigate } from 'react-router-dom'
import { useAuth } from '../AuthContext'

/** Only logged-in users get in; pass `roles` (e.g. ['admin']) to also require one of those roles. */
export default function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth()

  if (loading) return <p className="p-8 text-center text-slate-500">Loading…</p>
  if (!user) return <Navigate to="/login" replace />
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />
  return children
}
