import { useCallback, useEffect, useState } from 'react'
import { api } from '../api'
import AddSeatsModal from '../components/AddSeatsModal'
import DeleteEventModal from '../components/DeleteEventModal'
import EventForm from '../components/EventForm'
import { useToast } from '../components/Toast'
import { CATEGORIES } from '../categories'
import { formatDate, formatPrice } from '../format'

const rowButton = 'rounded-lg px-2.5 py-1.5 text-sm font-semibold transition'

export default function Admin() {
  const [events, setEvents] = useState(null) // null while loading
  const [modal, setModal] = useState(null) // { kind: 'form' | 'seats' | 'delete', event }
  const toast = useToast()

  const load = useCallback(() => api('/events').then(setEvents).catch((err) => toast(err.message)), [toast])
  useEffect(() => { load() }, [load])

  /** Close the open window, show a message and refresh the table. */
  function done(message) {
    setModal(null)
    toast(message)
    load()
  }

  const close = () => setModal(null)

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Manage events</h1>
          <p className="text-slate-500">Create, edit and remove events, or add seats.</p>
        </div>
        <button onClick={() => setModal({ kind: 'form' })} className="btn btn-primary">+ New event</button>
      </div>

      <div className="card overflow-x-auto">
        {events === null ? (
          <div className="h-48 animate-pulse bg-slate-100" />
        ) : events.length === 0 ? (
          <p className="p-12 text-center text-slate-500">No upcoming events yet. Create your first one!</p>
        ) : (
          <table className="w-full min-w-[44rem] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3">Event</th>
                <th className="px-5 py-3">When</th>
                <th className="px-5 py-3">Price</th>
                <th className="px-5 py-3">Seats</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {events.map((event) => (
                <tr key={event.id} className="hover:bg-slate-50/60">
                  <td className="px-5 py-4">
                    <p className="font-semibold text-slate-900">{event.name}</p>
                    <p className="text-slate-500">
                      {CATEGORIES[event.category].icon} {event.venue} ·{' '}
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs">{event.code}</span>
                    </p>
                  </td>
                  <td className="px-5 py-4 text-slate-600">{formatDate(event.starts_at)}</td>
                  <td className="px-5 py-4 font-medium">{formatPrice(event.ticket_price)}</td>
                  <td className={`px-5 py-4 font-semibold ${event.seats_available === 0 ? 'text-red-600' : ''}`}>{event.seats_available}</td>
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
