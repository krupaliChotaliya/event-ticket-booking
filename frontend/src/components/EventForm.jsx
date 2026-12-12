import { useState } from 'react'
import { api } from '../api'
import { CATEGORIES } from '../categories'
import Field from './Field'
import Modal from './Modal'

/** ISO time -> value for <input type="datetime-local"> (in the browser's timezone). */
function toLocalInput(iso) {
  const date = new Date(iso)
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset())
  return date.toISOString().slice(0, 16)
}

/** Create an event, or edit one when `event` is given. Calls onSaved(message). */
export default function EventForm({ event, onClose, onSaved }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setError('')
    setBusy(true)
    const form = Object.fromEntries(new FormData(e.target))
    const body = {
      ...form,
      starts_at: new Date(form.starts_at).toISOString(),
      ends_at: form.ends_at ? new Date(form.ends_at).toISOString() : null, // empty: the server uses start + 3 hours
      ticket_price: Number(form.ticket_price),
      seats_available: Number(form.seats_available),
    }
    try {
      await api(event ? `/events/${event.id}` : '/events', { method: event ? 'PUT' : 'POST', body })
      onSaved(event ? 'Event updated' : 'Event created')
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <Modal title={event ? 'Edit event' : 'New event'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <h2 className="text-xl font-extrabold text-slate-900">{event ? 'Edit event' : 'New event'}</h2>
        {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-100">{error}</p>}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Event code" name="code" placeholder="ROCK-2026" defaultValue={event?.code} />
          <label className="block text-sm font-medium text-slate-700">
            Category
            <select name="category" defaultValue={event?.category ?? 'concert'} className="input">
              {Object.entries(CATEGORIES).map(([key, { label }]) => <option key={key} value={key}>{label}</option>)}
            </select>
          </label>
        </div>
        <Field label="Name" name="name" defaultValue={event?.name} />
        <Field label="Venue" name="venue" defaultValue={event?.venue} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Starts at" name="starts_at" type="datetime-local" defaultValue={event && toLocalInput(event.starts_at)} />
          <Field label="Ends at (optional)" name="ends_at" type="datetime-local" required={false} defaultValue={event && toLocalInput(event.ends_at)} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Ticket price (₹)" name="ticket_price" type="number" min="0" step="0.01" defaultValue={event?.ticket_price} />
          <Field label="Seats available" name="seats_available" type="number" min="0" defaultValue={event?.seats_available} />
        </div>

        <div className="flex gap-3 pt-1">
          <button type="button" onClick={onClose} className="btn btn-outline flex-1">Cancel</button>
          <button disabled={busy} className="btn btn-primary flex-1">{busy ? 'Saving…' : event ? 'Save changes' : 'Create event'}</button>
        </div>
      </form>
    </Modal>
  )
}
