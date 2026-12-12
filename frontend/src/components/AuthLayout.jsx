import Brand from './Brand'

const perks = ['Instant booking confirmation', 'Cancel anytime before the event', 'Live seat counts, never oversold']

/** Decorative sample ticket for the hero panel. */
function TicketPreview() {
  return (
    <div className="w-full max-w-xs rotate-2 rounded-2xl bg-white/10 p-5 ring-1 ring-white/25 backdrop-blur">
      <p className="text-xs font-semibold uppercase tracking-widest text-indigo-200">Concert · Sat, 20 Dec</p>
      <p className="mt-1 text-xl font-bold">Midnight Echoes Live</p>
      <p className="text-sm text-indigo-100">Grand Arena, Mumbai</p>
      <div className="my-4 border-t border-dashed border-white/30" />
      <div className="flex justify-between text-sm">
        <span className="text-indigo-100">2 tickets</span>
        <span className="font-bold">₹1,000</span>
      </div>
    </div>
  )
}

/** Two-column page for sign-in screens: hero panel on large screens, the form (children) beside it. */
export default function AuthLayout({ children }) {
  return (
    <div className="grid min-h-[calc(100vh-4rem)] lg:grid-cols-2">
      <aside className="relative hidden flex-col justify-between gap-10 overflow-hidden bg-slate-950 p-12 text-white lg:flex">
        <div className="absolute -left-24 -top-24 h-96 w-96 rounded-full bg-indigo-600/40 blur-3xl" />
        <div className="absolute -bottom-32 -right-16 h-96 w-96 rounded-full bg-fuchsia-500/30 blur-3xl" />
        <div className="relative space-y-6">
          <h1 className="text-5xl font-extrabold leading-tight tracking-tight">Your next unforgettable night starts here.</h1>
          <p className="text-lg text-slate-300">Concerts, conferences, sports and theatre. Book in seconds.</p>
          <ul className="space-y-2 text-slate-200">
            {perks.map((perk) => (
              <li key={perk} className="flex items-center gap-2">
                <span className="grid h-5 w-5 place-items-center rounded-full bg-emerald-400/20 text-xs text-emerald-300">✓</span>
                {perk}
              </li>
            ))}
          </ul>
        </div>
        <div className="relative"><TicketPreview /></div>
      </aside>

      <main className="flex items-center justify-center bg-white p-6 sm:p-10">
        <div className="w-full max-w-md space-y-5">
          <div className="lg:hidden"><Brand /></div>
          {children}
        </div>
      </main>
    </div>
  )
}
