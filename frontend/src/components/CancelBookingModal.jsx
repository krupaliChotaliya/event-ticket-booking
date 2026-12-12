import { useState } from 'react'
import { api } from '../api'
import Modal from './Modal'

/** Ask for confirmation, then cancel. Calls onCancelled(updatedBooking). */
export default function CancelBookingModal({ booking, onClose, onCancelled }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function confirm() {
    setError('')
    setBusy(true)
    try {
      onCancelled(await api(`/bookings/${booking.id}/cancel`, { method: 'POST' }))
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <Modal title="Cancel booking" onClose={onClose}>
      <div>
        <h2 className="text-xl font-extrabold text-slate-900">Cancel this booking?</h2>
        <p className="mt-1 text-slate-500">
          {booking.tickets} ticket{booking.tickets > 1 ? 's' : ''} for "{booking.event.name}" will be cancelled and the seats released.
        </p>
      </div>
      {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-100">{error}</p>}
      <div className="flex gap-3">
        <button onClick={onClose} className="btn btn-outline flex-1">Keep booking</button>
        <button onClick={confirm} disabled={busy} className="btn btn-danger flex-1">{busy ? 'Cancelling…' : 'Cancel booking'}</button>
      </div>
    </Modal>
  )
}
