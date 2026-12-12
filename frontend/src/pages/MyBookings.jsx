import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import BookingCard from '../components/BookingCard'
import CancelBookingModal from '../components/CancelBookingModal'
import { useToast } from '../components/Toast'

export default function MyBookings() {
  const [bookings, setBookings] = useState(null) // null while loading
  const [error, setError] = useState('')
  const [cancelling, setCancelling] = useState(null) // booking waiting for confirmation
  const toast = useToast()

  useEffect(() => {
    api('/bookings/me').then(setBookings).catch((err) => setError(err.message))
  }, [])

  function handleCancelled(updated) {
    setBookings(bookings.map((b) => (b.id === updated.id ? updated : b)))
    setCancelling(null)
    toast(`Cancelled your booking for ${updated.event.name}`)
  }

  return (
    <main className="mx-auto max-w-4xl space-y-6 px-4 py-10">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">My bookings</h1>
        <p className="text-slate-500">Your tickets, newest first. You can cancel until the event starts.</p>
      </div>

      {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-red-700 ring-1 ring-red-100">{error}</p>}

      {bookings === null ? (
        !error && <div className="space-y-4">{[1, 2].map((n) => <div key={n} className="card h-36 animate-pulse bg-slate-100" />)}</div>
      ) : bookings.length === 0 ? (
        <div className="card p-12 text-center">
          <p className="text-5xl">🎟️</p>
          <h2 className="mt-3 text-xl font-bold text-slate-900">No bookings yet</h2>
          <p className="text-slate-500">Find an event you like and book your first tickets.</p>
          <Link to="/" className="btn btn-primary mt-5">Browse events</Link>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => <BookingCard key={booking.id} booking={booking} onCancel={setCancelling} />)}
        </div>
      )}

      {cancelling && <CancelBookingModal booking={cancelling} onClose={() => setCancelling(null)} onCancelled={handleCancelled} />}
    </main>
  )
}
