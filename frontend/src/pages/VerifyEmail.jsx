import { useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../AuthContext'
import AuthLayout from '../components/AuthLayout'

/** Second step of sign-up: enter the 6-digit code we emailed. The email comes from the page before. */
export default function VerifyEmail() {
  const email = useLocation().state?.email
  const { user, verifyEmail } = useAuth()
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [busy, setBusy] = useState(false)

  if (user) return <Navigate to="/" replace />
  if (!email) return <Navigate to="/login" replace />

  async function submit(event) {
    event.preventDefault()
    setError('')
    setInfo('')
    setBusy(true)
    try {
      await verifyEmail(email, new FormData(event.target).get('code'))
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  async function resend() {
    setError('')
    try {
      await api('/auth/resend-code', { method: 'POST', body: { email } })
      setInfo('A new code is on its way.')
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <AuthLayout>
      <form onSubmit={submit} className="space-y-5">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight text-slate-900">Check your email</h2>
          <p className="mt-1 text-slate-500">We sent a 6-digit code to <strong className="text-slate-700">{email}</strong>. It expires in 10 minutes.</p>
        </div>

        {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-100">{error}</p>}
        {info && <p role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700 ring-1 ring-emerald-100">{info}</p>}

        <label className="block text-sm font-medium text-slate-700">
          Verification code
          <input
            required
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="\d{6}"
            maxLength={6}
            placeholder="123456"
            className="input text-center text-2xl font-bold tracking-[0.5em]"
          />
        </label>

        <button disabled={busy} className="btn btn-primary w-full py-3">{busy ? 'Verifying…' : 'Verify and continue'}</button>

        <p className="text-center text-sm text-slate-500">
          Didn't get it?{' '}
          <button type="button" onClick={resend} className="font-semibold text-indigo-600 hover:underline">Resend code</button>
          {' · '}
          <Link to="/login" className="font-semibold text-indigo-600 hover:underline">Back to login</Link>
        </p>
      </form>
    </AuthLayout>
  )
}
