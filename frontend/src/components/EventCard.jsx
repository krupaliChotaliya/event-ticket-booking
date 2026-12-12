import { CATEGORIES } from '../categories'
import { formatDate, formatPrice, hasStarted } from '../format'

// Fine dots laid over the gradient for a subtle texture.
const DOTS = 'radial-gradient(rgba(255,255,255,.35) 1px, transparent 1px)'

function Seats({ count }) {
  if (count === 0) return <p className="text-sm font-semibold text-red-600">Sold out</p>
  if (count <= 10) return <p className="text-sm font-semibold text-amber-600">Only {count} left!</p>
  return <p className="text-sm text-slate-500">{count} seats left</p>
}

export default function EventCard({ event, onBook }) {
  const { icon, mesh, label } = CATEGORIES[event.category]
  const unavailable = event.seats_available === 0 || hasStarted(event)

  return (
    <article className="card flex flex-col overflow-hidden transition hover:-translate-y-1 hover:shadow-lg">
      <div className="relative h-36 overflow-hidden" style={{ background: mesh }}>
        <div className="absolute inset-0 opacity-40" style={{ backgroundImage: DOTS, backgroundSize: '14px 14px' }} />
        <span className="absolute -right-4 -top-6 rotate-12 select-none text-[7.5rem] leading-none opacity-20">{icon}</span>
        <span className="absolute right-4 top-4 grid h-12 w-12 place-items-center rounded-2xl bg-white/25 text-2xl shadow-lg ring-1 ring-white/50 backdrop-blur-md">
          {icon}
        </span>
        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/30 to-transparent" />
        <span className="absolute bottom-3 left-4 rounded-full bg-white/25 px-3 py-1 text-xs font-semibold text-white ring-1 ring-white/30 backdrop-blur">
          {label}
        </span>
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
