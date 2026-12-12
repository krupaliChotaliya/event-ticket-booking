import { useEffect, useState } from 'react'
import { api } from '../api'
import { formatDate, formatPrice } from '../format'

function Step({ label, ...props }) {
  return (
    <button aria-label={label} {...props} className="grid h-11 w-11 place-items-center rounded-xl border border-slate-300 text-xl font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40" />
  )
}

/** Pick a ticket count and book it. Calls onBooked(booking) on success. */
export default function BookModal({ event, onClose, onBooked }) {
  const [tickets, setTickets] = useState(1)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  async function confirm() {
    setBusy(true)
    setError('')
    try {
      onBooked(await api(`/events/${event.id}/book`, { method: 'POST', body: { tickets } }))
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <div onClick={onClose} className="fixed inset-0 z-30 grid place-items-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div role="dialog" aria-modal="true" aria-label="Book tickets" onClick={(e) => e.stopPropagation()} className="card w-full max-w-md space-y-5 p-6 shadow-2xl">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">{event.name}</h2>
          <p className="text-sm text-slate-500">📍 {event.venue} · 🗓️ {formatDate(event.starts_at)}</p>
        </div>

        <div className="flex items-center justify-between rounded-xl bg-slate-50 p-4">
          <span className="font-medium text-slate-700">Tickets</span>
          <div className="flex items-center gap-3">
            <Step label="Fewer tickets" disabled={tickets <= 1} onClick={() => setTickets(tickets - 1)}>−</Step>
            <span className="w-8 text-center text-2xl font-bold">{tickets}</span>
            <Step label="More tickets" disabled={tickets >= event.seats_available} onClick={() => setTickets(tickets + 1)}>+</Step>
          </div>
        </div>

        <div className="flex items-baseline justify-between">
          <span className="text-sm text-slate-500">{formatPrice(event.ticket_price)} × {tickets}</span>
          <span className="text-2xl font-extrabold text-slate-900">{formatPrice(event.ticket_price * tickets)}</span>
        </div>

        {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-100">{error}</p>}

        <div className="flex gap-3">
          <button onClick={onClose} className="btn btn-outline flex-1">Cancel</button>
          <button onClick={confirm} disabled={busy} className="btn btn-primary flex-1">{busy ? 'Booking…' : 'Confirm booking'}</button>
        </div>
      </div>
    </div>
  )
}
