"use client"

import * as React from "react"

export type BankSession = {
  clienteId: string
  contaId: string
}

const STORAGE_KEY = "fam-bank-session"

function readSession(): BankSession | null {
  if (typeof window === "undefined") {
    return null
  }

  const raw = window.localStorage.getItem(STORAGE_KEY)
  if (!raw) {
    return null
  }

  try {
    const parsed = JSON.parse(raw) as BankSession
    if (parsed.clienteId && parsed.contaId) {
      return parsed
    }
  } catch {
    window.localStorage.removeItem(STORAGE_KEY)
  }

  return null
}

export function useBankSession() {
  const [session, setSession] = React.useState<BankSession | null>(null)
  const [isReady, setIsReady] = React.useState(false)

  React.useEffect(() => {
    setSession(readSession())
    setIsReady(true)
  }, [])

  const saveSession = React.useCallback((nextSession: BankSession) => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextSession))
    setSession(nextSession)
  }, [])

  const clearSession = React.useCallback(() => {
    window.localStorage.removeItem(STORAGE_KEY)
    setSession(null)
  }, [])

  return {
    isReady,
    session,
    isAuthenticated: Boolean(session),
    saveSession,
    clearSession,
  }
}
