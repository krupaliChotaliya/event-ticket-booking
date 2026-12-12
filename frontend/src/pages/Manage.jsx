import { useCallback, useEffect, useState } from 'react'
import { api } from '../api'
import AddSeatsModal from '../components/AddSeatsModal'
import DeleteEventModal from '../components/DeleteEventModal'
import EventForm from '../components/EventForm'
import { useToast } from '../components/Toast'
import { CATEGORIES } from '../categories'
import { formatDate, formatPrice, formatTime } from '../format'

const STATUS = {
  upcoming: { label: 'Upcoming', style: 'bg-sky-50 text-sky-700 ring-sky-200' },
  ongoing: { label: 'Ongoing', style: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
  completed: { label: 'Completed', style: 'bg-slate-100 text-slate-500 ring-slate-200' },
}

const rowButton = 'rounded-lg px-2.5 py-1.5 text-sm font-semibold transition'

function Stat({ label, value }) {
  return (
    <div className="card p-4">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="text-2xl font-extrabold text-slate-900">{value}</p>
    </div>
  )
}

function StatusBadge({ status }) {
  const { label, style } = STATUS[status]
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${style}`}>
      {status === 'ongoing' && <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />}
      {label}
    </span>
  )
}

/** Tickets booked and seats left, with a bar showing how full the event is. */
function Bookings({ event }) {
  const capacity = event.tickets_booked + event.seats_available
  const percent = capacity ? Math.round((event.tickets_booked / capacity) * 100) : 0
  return (
    <div className="w-40 space-y-1.5">
      <p className="text-sm">
        <span className="font-semibold text-slate-900">{event.tickets_booked} booked</span>
        {' · '}
        <span className={event.seats_available === 0 ? 'font-semibold text-red-600' : 'text-slate-500'}>{event.seats_available} left</span>
      </p>
      <div role="progressbar" aria-label={`Seats sold for ${event.name}`} aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} className="h-1.5 rounded-full bg-slate-100">
        <div className="h-1.5 rounded-full bg-gradient-to-r from-indigo-500 to-fuchsia-500" style={{ width: `${percent}%` }} />
      </div>
    </div>
  )
}

/** Where organizers (and admins) manage events and see how they are selling. Admins see every event. */
export default function Manage() {
  const [events, setEvents] = useState(null) // null while loading
  const [filter, setFilter] = useState('all') // all, upcoming, ongoing or completed
  const [modal, setModal] = useState(null) // { kind: 'form' | 'seats' | 'delete', event }
  const toast = useToast()

  const load = useCallback(() => api('/events/managed').then(setEvents).catch((err) => toast(err.message)), [toast])
  useEffect(() => { load() }, [load])

  /** Close the open window, show a message and refresh the table. */
  function done(message) {
    setModal(null)
    toast(message)
    load()
  }

  const close = () => setModal(null)
  const count = (status) => events.filter((e) => status === 'all' || e.status === status).length
  const shown = events?.filter((e) => filter === 'all' || e.status === filter)

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Manage events</h1>
          <p className="text-slate-500">Create and edit events, add seats, and see how your tickets are selling.</p>
        </div>
        <button onClick={() => setModal({ kind: 'form' })} className="btn btn-primary">+ New event</button>
      </div>

      {events && (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Stat label="Events" value={events.length} />
            <Stat label="Upcoming" value={count('upcoming')} />
            <Stat label="Tickets sold" value={events.reduce((sum, e) => sum + e.tickets_booked, 0)} />
            <Stat label="Revenue" value={formatPrice(events.reduce((sum, e) => sum + e.revenue, 0))} />
          </div>

          <div className="flex flex-wrap gap-2">
            {['all', ...Object.keys(STATUS)].map((status) => (
              <button
                key={status}
                onClick={() => setFilter(status)}
                aria-pressed={filter === status}
                className={`rounded-full px-4 py-1.5 text-sm font-medium capitalize transition ${
                  filter === status ? 'bg-indigo-600 text-white shadow' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {status} ({count(status)})
              </button>
            ))}
          </div>
        </>
      )}

      <div className="card overflow-x-auto">
        {events === null ? (
          <div className="h-48 animate-pulse bg-slate-100" />
        ) : shown.length === 0 ? (
          <p className="p-12 text-center text-slate-500">
            {events.length === 0 ? 'No events yet. Create your first one!' : 'No events with this status.'}
          </p>
        ) : (
          <table className="w-full min-w-[56rem] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3">Event</th>
                <th className="px-5 py-3">When</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Bookings</th>
                <th className="px-5 py-3">Revenue</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {shown.map((event) => (
                <tr key={event.id} className="hover:bg-slate-50/60">
                  <td className="px-5 py-4">
                    <p className="font-semibold text-slate-900">{event.name}</p>
                    <p className="text-slate-500">
                      {CATEGORIES[event.category].icon} {event.venue} ·{' '}
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs">{event.code}</span>
                    </p>
                  </td>
                  <td className="px-5 py-4 text-slate-600">
                    <p>{formatDate(event.starts_at)}</p>
                    <p className="text-xs text-slate-400">until {formatTime(event.ends_at)}</p>
                  </td>
                  <td className="px-5 py-4"><StatusBadge status={event.status} /></td>
                  <td className="px-5 py-4"><Bookings event={event} /></td>
                  <td className="px-5 py-4 font-medium">{formatPrice(event.revenue)}</td>
                  <td className="px-5 py-4 text-right whitespace-nowrap">
                    <button aria-label={`Edit ${event.name}`} onClick={() => setModal({ kind: 'form', event })} className={`${rowButton} text-indigo-600 hover:bg-indigo-50`}>Edit</button>
                    <button aria-label={`Add seats to ${event.name}`} onClick={() => setModal({ kind: 'seats', event })} className={`${rowButton} text-emerald-600 hover:bg-emerald-50`}>+ Seats</button>
                    <button aria-label={`Delete ${event.name}`} onClick={() => setModal({ kind: 'delete', event })} className={`${rowButton} text-red-600 hover:bg-red-50`}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {modal?.kind === 'form' && <EventForm event={modal.event} onClose={close} onSaved={done} />}
      {modal?.kind === 'seats' && <AddSeatsModal event={modal.event} onClose={close} onSaved={done} />}
      {modal?.kind === 'delete' && <DeleteEventModal event={modal.event} onClose={close} onDeleted={done} />}
    </main>
  )
}
