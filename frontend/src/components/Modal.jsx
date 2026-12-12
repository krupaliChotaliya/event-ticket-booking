import { useEffect } from 'react'

/** Centered dialog over a dimmed background. Closes on Esc or a click outside. */
export default function Modal({ title, onClose, children }) {
  useEffect(() => {
    const onKey = (event) => event.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div onClick={onClose} className="fixed inset-0 z-30 grid place-items-center overflow-y-auto bg-slate-900/50 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(event) => event.stopPropagation()}
        className="card w-full max-w-lg space-y-5 p-6 shadow-2xl"
      >
        {children}
      </div>
    </div>
  )
}
