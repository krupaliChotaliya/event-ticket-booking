import { createContext, useContext, useEffect, useState } from 'react'

const ToastContext = createContext(() => {})

/** Call `const toast = useToast(); toast('Saved!')` anywhere to show a short message. */
export const useToast = () => useContext(ToastContext)

export function ToastProvider({ children }) {
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (!message) return
    const timer = setTimeout(() => setMessage(''), 3500)
    return () => clearTimeout(timer)
  }, [message])

  return (
    <ToastContext.Provider value={setMessage}>
      {children}
      {message && (
        <div role="status" className="fixed bottom-6 left-1/2 z-40 w-max max-w-[90vw] -translate-x-1/2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-medium text-white shadow-xl">
          {message}
        </div>
      )}
    </ToastContext.Provider>
  )
}
