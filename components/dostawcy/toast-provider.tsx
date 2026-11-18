'use client'

import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react'
import { AlertCircle, Check } from 'lucide-react'
import type { AuthResult } from '@/lib/logowanie/types'

const VISIBLE_MS = 4000

type ToastContextValue = {
  /** Shows the message of a finished action, if it has one. */
  showResult: (result: AuthResult) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

// A short confirmation after an action, e.g. "Dodano do ulubionych". The live region stays
// mounted so screen readers announce each new message.
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<AuthResult | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  const showResult = useCallback((result: AuthResult) => {
    if (!result.message) return
    setToast(result)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setToast(null), VISIBLE_MS)
  }, [])

  const value = useMemo(() => ({ showResult }), [showResult])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toast-region" role="status" aria-live="polite">
        {toast && <p className={`toast toast-${toast.status}`}>{toast.status === 'error' ? <AlertCircle aria-hidden="true" /> : <Check aria-hidden="true" />}{toast.message}</p>}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const context = useContext(ToastContext)
  if (!context) throw new Error('useToast must be used within ToastProvider')
  return context
}
