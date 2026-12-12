import { CATEGORIES } from '../categories'
import { formatDate, formatPrice, hasStarted } from '../format'

const STATUS_STYLE = {
  confirmed: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  cancelled: 'bg-slate-100 text-slate-500 ring-slate-200',
}

/** One booking. The Cancel button only shows while cancelling is still allowed. */
export default function BookingCard({ booking, onCancel }) {
  const { event } = booking
  const { icon, gradient } = CATEGORIES[event.category]
  const cancelled = booking.status === 'cancelled'
  const canCancel = !cancelled && !hasStarted(event)

  return (
    <article aria-label={event.name} className={`card flex flex-col overflow-hidden sm:flex-row ${cancelled ? 'opacity-70' : ''}`}>
      <div className={`flex items-center justify-center bg-gradient-to-br ${gradient} p-4 text-4xl sm:w-28`}>{icon}</div>

      <div className="flex flex-1 flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-lg font-bold text-slate-900">{event.name}</h3>
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ring-1 ${STATUS_STYLE[booking.status]}`}>
              {booking.status}
            </span>
          </div>
          <p className="text-sm text-slate-500">📍 {event.venue}</p>
          <p className="text-sm font-medium text-slate-700">🗓️ {formatDate(event.starts_at)}</p>
          <p className="text-xs text-slate-400">Booked on {formatDate(booking.booked_at)}</p>
        </div>

        <div className="flex items-center justify-between gap-6 sm:flex-col sm:items-end sm:gap-3">
          <div className="sm:text-right">
            <p className="text-xl font-extrabold text-slate-900">{formatPrice(booking.total_price)}</p>
            <p className="text-sm text-slate-500">{booking.tickets} ticket{booking.tickets > 1 ? 's' : ''}</p>
          </div>
          {canCancel && (
            <button
              aria-label={`Cancel booking for ${event.name}`}
              onClick={() => onCancel(booking)}
              className="btn btn-outline !border-red-200 !text-red-600 hover:!bg-red-50"
            >
              Cancel
            </button>
          )}
        </div>
      </div>
    </article>
  )
}
