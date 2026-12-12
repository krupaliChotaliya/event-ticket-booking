import { CATEGORIES } from '../categories'

export const EMPTY_FILTERS = {
  name: '', category: '', venue: '', date_from: '', date_to: '', min_price: '', max_price: '',
}

export default function EventFilters({ filters, onChange }) {
  const field = (key) => ({
    value: filters[key],
    onChange: (event) => onChange({ ...filters, [key]: event.target.value }),
    className: 'input',
  })
  const chips = [['', 'All'], ...Object.entries(CATEGORIES).map(([key, c]) => [key, `${c.icon} ${c.label}`])]

  return (
    <section className="card space-y-4 p-4 sm:p-5">
      <div className="flex flex-wrap gap-2">
        {chips.map(([key, label]) => (
          <button
            key={key}
            onClick={() => onChange({ ...filters, category: key })}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
              filters.category === key ? 'bg-indigo-600 text-white shadow' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid gap-3 text-xs font-medium text-slate-500 sm:grid-cols-2 lg:grid-cols-5">
        <label>Venue<input placeholder="Any venue" {...field('venue')} /></label>
        <label>From<input type="date" {...field('date_from')} /></label>
        <label>To<input type="date" {...field('date_to')} /></label>
        <label>Min price (₹)<input type="number" min="0" placeholder="0" {...field('min_price')} /></label>
        <label>Max price (₹)<input type="number" min="0" placeholder="Any" {...field('max_price')} /></label>
      </div>

      <div className="text-right">
        <button onClick={() => onChange(EMPTY_FILTERS)} className="text-sm font-semibold text-indigo-600 hover:underline">
          Clear filters
        </button>
      </div>
    </section>
  )
}
