import { useEffect, useState } from 'react'
import { api } from '../api'
import BookModal from '../components/BookModal'
import EventCard from '../components/EventCard'
import EventFilters, { EMPTY_FILTERS } from '../components/EventFilters'
import { useToast } from '../components/Toast'

/** Turn the filter form into a query string; dates become full-day timestamps. */
function toQuery({ date_from, date_to, ...rest }) {
  const params = { ...rest }
  if (date_from) params.date_from = new Date(`${date_from}T00:00:00`).toISOString()
  if (date_to) params.date_to = new Date(`${date_to}T23:59:59`).toISOString()
  return new URLSearchParams(Object.entries(params).filter(([, value]) => value !== '')).toString()
}

export default function Events() {
  const [filters, setFilters] = useState(EMPTY_FILTERS)
  const [events, setEvents] = useState(null) // null while loading the first time
  const [error, setError] = useState('')
  const [selected, setSelected] = useState(null) // event being booked
  const toast = useToast()

  // Reload when a filter changes (after a short pause, so typing doesn't spam the API).
  useEffect(() => {
    let outdated = false
    const timer = setTimeout(() => {
      api(`/events/search?${toQuery(filters)}`)
        .then((data) => !outdated && (setEvents(data), setError('')))
        .catch((err) => !outdated && setError(err.message))
    }, 300)
    return () => {
      outdated = true
      clearTimeout(timer)
    }
  }, [filters])

  function handleBooked(booking) {
    setEvents(events.map((e) => (e.id === booking.event.id ? booking.event : e))) // fresh seat count
    setSelected(null)
    toast(`Booked ${booking.tickets} ticket${booking.tickets > 1 ? 's' : ''} for ${booking.event.name} 🎉`)
  }

  return (
    <main>
      <section className="bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 px-4 pb-16 pt-12 text-white">
        <div className="mx-auto max-w-6xl space-y-5">
          <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">Find your next experience</h1>
          <p className="text-lg text-indigo-100">Concerts, conferences, sports and theatre, all in one place.</p>
          <input
            aria-label="Search events"
            placeholder="🔍  Search events by name"
            value={filters.name}
            onChange={(e) => setFilters({ ...filters, name: e.target.value })}
            className="w-full max-w-xl rounded-xl border-0 bg-white px-4 py-3.5 text-slate-900 shadow-lg outline-none placeholder:text-slate-400 focus:ring-4 focus:ring-white/40"
          />
        </div>
      </section>

      <div className="mx-auto -mt-8 max-w-6xl space-y-6 px-4 pb-12">
        <EventFilters filters={filters} onChange={setFilters} />

        {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-red-700 ring-1 ring-red-100">{error}</p>}

        {events === null ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => <div key={n} className="card h-72 animate-pulse bg-slate-100" />)}
          </div>
        ) : events.length === 0 ? (
          <div className="card p-12 text-center">
            <p className="text-5xl">🔍</p>
            <h2 className="mt-3 text-xl font-bold text-slate-900">No events found</h2>
            <p className="text-slate-500">Try changing or clearing your filters.</p>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => <EventCard key={event.id} event={event} onBook={setSelected} />)}
          </div>
        )}
      </div>

      {selected && <BookModal event={selected} onClose={() => setSelected(null)} onBooked={handleBooked} />}
    </main>
  )
}
