"use client"

import Link from "next/link"
import { Bell, ShieldCheck } from "lucide-react"

import { Button } from "@/components/ui/button"
import { compactId } from "@/lib/formatters"
import type { BankSession } from "@/hooks/use-bank-session"

export function MobileHeader({ session }: { session: BankSession | null }) {
  return (
    <header className="sticky top-0 z-30 border-b bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 md:px-6">
        <Link href="/home" className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-lg bg-emerald-500 text-sm font-bold text-white">
            FB
          </span>
          <span className="leading-tight">
            <span className="block text-sm font-semibold">FAM Bank</span>
            <span className="block text-xs text-muted-foreground">
              Conta {compactId(session?.contaId)}
            </span>
          </span>
        </Link>
        <div className="flex items-center gap-2">
          <span className="hidden items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs text-muted-foreground sm:flex">
            <ShieldCheck className="size-3.5 text-emerald-500" />
            Sessão local
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Alertas"
          >
            <Bell />
          </Button>
        </div>
      </div>
    </header>
  )
}
