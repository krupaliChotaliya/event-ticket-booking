import { Navigate } from 'react-router-dom'
import { useAuth } from '../AuthContext'

/** Only logged-in users get in; pass `admin` to also require the admin role. */
export default function ProtectedRoute({ children, admin = false }) {
  const { user, loading } = useAuth()

  if (loading) return <p className="p-8 text-center text-slate-500">Loading…</p>
  if (!user) return <Navigate to="/login" replace />
  if (admin && user.role !== 'admin') return <Navigate to="/" replace />
  return children
}
