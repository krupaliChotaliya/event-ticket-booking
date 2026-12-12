import { Link, NavLink } from 'react-router-dom'
import { useAuth } from '../AuthContext'
import Brand from './Brand'

const linkClass = ({ isActive }) =>
  `rounded-lg px-3 py-2 text-sm font-medium transition ${
    isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-100'
  }`

export default function Navbar() {
  const { user, logout } = useAuth()

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200/70 bg-white/80 backdrop-blur-xl">
      <nav className="mx-auto flex min-h-16 max-w-6xl flex-wrap items-center justify-between gap-y-1 px-4 py-2">
        <Link to="/"><Brand /></Link>
        <div className="flex flex-wrap items-center gap-1 sm:gap-2">
          {user ? (
            <>
              <NavLink to="/" end className={linkClass}>Events</NavLink>
              <NavLink to="/bookings" className={linkClass}>My Bookings</NavLink>
              {user.role !== 'user' && <NavLink to="/manage" className={linkClass}>Manage</NavLink>}
              <span
                title={user.email}
                className="mx-1 grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-indigo-500 to-fuchsia-500 text-sm font-bold text-white"
              >
                {user.name[0].toUpperCase()}
              </span>
              <button onClick={logout} className="btn btn-outline !px-3 !py-2">Log out</button>
            </>
          ) : (
            <>
              <NavLink to="/login" className={linkClass}>Log in</NavLink>
              <Link to="/register" className="btn btn-primary !py-2">Sign up</Link>
            </>
          )}
        </div>
      </nav>
    </header>
  )
}
