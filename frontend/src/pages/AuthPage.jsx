import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../AuthContext'
import AuthLayout from '../components/AuthLayout'
import Field from '../components/Field'

const ROLES = [
  ['user', '🎟️', 'Attendee', 'Book and cancel tickets'],
  ['organizer', '🎤', 'Organizer', 'Create and manage events'],
]

/** One page for both forms: mode is "login" or "register". */
export default function AuthPage({ mode }) {
  const isRegister = mode === 'register'
  const { user, loading, login, register } = useAuth()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (loading) return null
  if (user) return <Navigate to="/" replace />

  async function submit(event) {
    event.preventDefault()
    setError('')
    setBusy(true)
    const form = Object.fromEntries(new FormData(event.target))
    const goToVerify = () => navigate('/verify', { state: { email: form.email } })
    try {
      if (!isRegister) await login(form.email, form.password)
      else if (!(await register(form.name, form.email, form.password, form.role)).email_verified) goToVerify()
    } catch (err) {
      if (err.message === 'Email not verified') return goToVerify()
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <AuthLayout>
      <form onSubmit={submit} className="space-y-5">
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

        {isRegister && (
          <fieldset className="grid grid-cols-2 gap-3">
            <legend className="mb-1.5 text-sm font-medium text-slate-700">I want to</legend>
            {ROLES.map(([value, icon, title, hint]) => (
              <label key={value} className="cursor-pointer">
                <input type="radio" name="role" value={value} defaultChecked={value === 'user'} className="peer sr-only" />
                <span className="block rounded-xl border border-slate-300 p-3 transition peer-checked:border-indigo-500 peer-checked:bg-indigo-50 peer-checked:ring-2 peer-checked:ring-indigo-200 peer-focus-visible:ring-2 peer-focus-visible:ring-indigo-300">
                  <span className="block text-xl">{icon}</span>
                  <span className="block text-sm font-semibold text-slate-900">{title}</span>
                  <span className="block text-xs text-slate-500">{hint}</span>
                </span>
              </label>
            ))}
          </fieldset>
        )}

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
    </AuthLayout>
  )
}
