"use client"

import { useRouter } from "next/navigation"
import * as React from "react"

import { LoadingScreen } from "@/components/bank/loading-screen"
import { useBankSession } from "@/hooks/use-bank-session"

export default function Page() {
  const router = useRouter()
  const { isReady, session } = useBankSession()

  React.useEffect(() => {
    if (isReady) {
      router.replace(session ? "/home" : "/login")
    }
  }, [isReady, router, session])

  return (
    <main className="min-h-svh p-4">
      <LoadingScreen />
    </main>
  )
}
