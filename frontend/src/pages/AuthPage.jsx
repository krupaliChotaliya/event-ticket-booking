import { useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useAuth } from '../AuthContext'
import Brand from '../components/Brand'

const perks = ['Instant booking confirmation', 'Cancel anytime before the event', 'Live seat counts, never oversold']

function Field({ label, ...props }) {
  return (
    <label className="block text-sm font-medium text-slate-700">
      {label}
      <input required {...props} className="input" />
    </label>
  )
}

/** Decorative sample ticket for the hero panel. */
function TicketPreview() {
  return (
    <div className="w-full max-w-xs rotate-2 rounded-2xl bg-white/10 p-5 ring-1 ring-white/25 backdrop-blur">
      <p className="text-xs font-semibold uppercase tracking-widest text-indigo-200">Concert · Sat, 20 Dec</p>
      <p className="mt-1 text-xl font-bold">Midnight Echoes Live</p>
      <p className="text-sm text-indigo-100">Grand Arena, Mumbai</p>
      <div className="my-4 border-t border-dashed border-white/30" />
      <div className="flex justify-between text-sm">
        <span className="text-indigo-100">2 tickets</span>
        <span className="font-bold">₹1,000</span>
      </div>
    </div>
  )
}

/** One page for both forms: mode is "login" or "register". */
export default function AuthPage({ mode }) {
  const isRegister = mode === 'register'
  const { user, loading, login, register } = useAuth()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (loading) return null
  if (user) return <Navigate to="/" replace />

  async function submit(event) {
    event.preventDefault()
    setError('')
    setBusy(true)
    const form = Object.fromEntries(new FormData(event.target))
    try {
      if (isRegister) await register(form.name, form.email, form.password)
      else await login(form.email, form.password)
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <div className="grid min-h-[calc(100vh-4rem)] lg:grid-cols-2">
      <aside className="relative hidden flex-col justify-between gap-10 overflow-hidden bg-slate-950 p-12 text-white lg:flex">
        <div className="absolute -left-24 -top-24 h-96 w-96 rounded-full bg-indigo-600/40 blur-3xl" />
        <div className="absolute -bottom-32 -right-16 h-96 w-96 rounded-full bg-fuchsia-500/30 blur-3xl" />
        <div className="relative space-y-6">
          <h1 className="text-5xl font-extrabold leading-tight tracking-tight">
            Your next unforgettable night starts here.
          </h1>
          <p className="text-lg text-slate-300">Concerts, conferences, sports and theatre. Book in seconds.</p>
          <ul className="space-y-2 text-slate-200">
            {perks.map((perk) => (
              <li key={perk} className="flex items-center gap-2">
                <span className="grid h-5 w-5 place-items-center rounded-full bg-emerald-400/20 text-xs text-emerald-300">✓</span>
                {perk}
              </li>
            ))}
          </ul>
        </div>
        <div className="relative"><TicketPreview /></div>
      </aside>

      <main className="flex items-center justify-center bg-white p-6 sm:p-10">
        <form onSubmit={submit} className="w-full max-w-md space-y-5">
          <div className="lg:hidden"><Brand /></div>
          <div>
            <h2 className="text-3xl font-extrabold tracking-tight text-slate-900">
              {isRegister ? 'Create your account' : 'Welcome back'}
            </h2>
            <p className="mt-1 text-slate-500">
              {isRegister ? 'Join to discover and book events.' : 'Log in to book your next event.'}
            </p>
          </div>

          {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-100">{error}</p>}

          {isRegister && <Field label="Name" name="name" placeholder="Your name" />}
          <Field label="Email" name="email" type="email" placeholder="you@example.com" />
          <Field label="Password" name="password" type="password" minLength={8} placeholder="At least 8 characters" />

          <button disabled={busy} className="btn btn-primary w-full py-3">
            {busy && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />}
            {busy ? 'Please wait…' : isRegister ? 'Sign up' : 'Log in'}
          </button>

          <p className="text-center text-sm text-slate-500">
            {isRegister ? 'Already have an account? ' : 'New here? '}
            <Link to={isRegister ? '/login' : '/register'} className="font-semibold text-indigo-600 hover:underline">
              {isRegister ? 'Log in' : 'Create an account'}
            </Link>
          </p>
        </form>
      </main>
    </div>
  )
}
