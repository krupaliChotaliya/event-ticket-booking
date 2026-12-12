import { CATEGORIES } from '../categories'
import { formatDate, formatPrice, hasStarted } from '../format'

function Seats({ count }) {
  if (count === 0) return <p className="text-sm font-semibold text-red-600">Sold out</p>
  if (count <= 10) return <p className="text-sm font-semibold text-amber-600">Only {count} left!</p>
  return <p className="text-sm text-slate-500">{count} seats left</p>
}

export default function EventCard({ event, onBook }) {
  const { icon, gradient, label } = CATEGORIES[event.category]
  const unavailable = event.seats_available === 0 || hasStarted(event)

  return (
    <article className="card flex flex-col overflow-hidden transition hover:-translate-y-1 hover:shadow-lg">
      <div className={`relative flex h-28 items-end bg-gradient-to-br ${gradient} p-4`}>
        <span className="absolute right-4 top-3 text-4xl drop-shadow">{icon}</span>
        <span className="rounded-full bg-white/25 px-2.5 py-0.5 text-xs font-semibold text-white backdrop-blur">{label}</span>
      </div>
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div>
          <h3 className="text-lg font-bold leading-snug text-slate-900">{event.name}</h3>
          <p className="text-sm text-slate-500">📍 {event.venue}</p>
        </div>
        <p className="text-sm font-medium text-slate-700">🗓️ {formatDate(event.starts_at)}</p>
        <div className="mt-auto flex items-end justify-between gap-3 pt-2">
          <div>
            <p className="text-xl font-extrabold text-slate-900">{formatPrice(event.ticket_price)}</p>
            <Seats count={event.seats_available} />
          </div>
          <button className="btn btn-primary" disabled={unavailable} onClick={() => onBook(event)}>Book</button>
        </div>
      </div>
    </article>
  )
}
