import { useState } from 'react'
import { api } from '../api'
import Field from './Field'
import Modal from './Modal'

export default function AddSeatsModal({ event, onClose, onSaved }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setError('')
    setBusy(true)
    const seats = Number(new FormData(e.target).get('seats'))
    try {
      await api(`/events/${event.id}/add-seats`, { method: 'POST', body: { seats } })
      onSaved(`Added ${seats} seats to ${event.name}`)
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <Modal title="Add seats" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">Add seats</h2>
          <p className="text-sm text-slate-500">{event.name} · {event.seats_available} seats now</p>
        </div>
        {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-100">{error}</p>}
        <Field label="Seats to add" name="seats" type="number" min="1" step="1" defaultValue="10" />
        <div className="flex gap-3">
          <button type="button" onClick={onClose} className="btn btn-outline flex-1">Cancel</button>
          <button disabled={busy} className="btn btn-primary flex-1">{busy ? 'Adding…' : 'Add seats'}</button>
        </div>
      </form>
    </Modal>
  )
}
