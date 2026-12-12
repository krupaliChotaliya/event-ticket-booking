/** Logo: a ticket icon in a gradient tile, plus the app name. */
export default function Brand({ light = false }) {
  return (
    <span className="flex items-center gap-2.5 text-xl font-extrabold tracking-tight">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 to-fuchsia-500 shadow-lg shadow-indigo-500/30">
        <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
          <path d="M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4V7Z" />
          <path d="M14 5v2m0 4v2m0 4v2" />
        </svg>
      </span>
      <span className={light ? 'text-white' : 'text-slate-900'}>EventHub</span>
    </span>
  )
}
