import { useState } from 'react'
import { api } from '../api'
import Modal from './Modal'

export default function DeleteEventModal({ event, onClose, onDeleted }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function confirm() {
    setError('')
    setBusy(true)
    try {
      await api(`/events/${event.id}`, { method: 'DELETE' })
      onDeleted(`Deleted ${event.name}`)
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <Modal title="Delete event" onClose={onClose}>
      <div>
        <h2 className="text-xl font-extrabold text-slate-900">Delete this event?</h2>
        <p className="mt-1 text-slate-500">"{event.name}" will be removed. This cannot be undone.</p>
      </div>
      {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-100">{error}</p>}
      <div className="flex gap-3">
        <button onClick={onClose} className="btn btn-outline flex-1">Keep event</button>
        <button onClick={confirm} disabled={busy} className="btn btn-danger flex-1">{busy ? 'Deleting…' : 'Delete event'}</button>
      </div>
    </Modal>
  )
}
