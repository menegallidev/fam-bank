"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import type { LucideIcon } from "lucide-react"
import {
  ArrowLeftRight,
  Banknote,
  CalendarClock,
  CreditCard,
  FolderClock,
  HandCoins,
  House,
  Landmark,
  PiggyBank,
  ReceiptText,
  ScanLine,
  ShieldAlert,
  UserRound,
  Vault,
} from "lucide-react"
import * as React from "react"

import { LoadingScreen } from "@/components/bank/loading-screen"
import { BottomNav } from "@/components/layout/bottom-nav"
import { MobileHeader } from "@/components/layout/mobile-header"
import { useBankSession } from "@/hooks/use-bank-session"
import { cn } from "@/lib/utils"

type NavItem = {
  href: string
  label: string
  icon: LucideIcon
}

const navItems: NavItem[] = [
  { href: "/home", label: "Início", icon: House },
  { href: "/account", label: "Conta", icon: Landmark },
  { href: "/transactions", label: "Extrato", icon: ReceiptText },
  { href: "/transfers", label: "Transferências", icon: ArrowLeftRight },
  { href: "/pix", label: "Pix", icon: ScanLine },
  { href: "/cards", label: "Cartões", icon: CreditCard },
  { href: "/vaults", label: "Cofres", icon: Vault },
  { href: "/loans", label: "Empréstimos", icon: HandCoins },
  { href: "/payments", label: "Débitos e agenda", icon: CalendarClock },
  { href: "/investments", label: "Investimentos", icon: PiggyBank },
  { href: "/quotes", label: "Cotações", icon: Banknote },
  { href: "/offline", label: "Fila offline", icon: FolderClock },
  { href: "/profile", label: "Perfil", icon: UserRound },
]

export function AppShell({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const { isReady, session } = useBankSession()

  React.useEffect(() => {
    if (isReady && !session) {
      router.replace("/login")
    }
  }, [isReady, router, session])

  if (!isReady || !session) {
    return (
      <main className="min-h-svh p-4">
        <LoadingScreen />
      </main>
    )
  }

  return (
    <div className="min-h-svh bg-muted/30">
      <MobileHeader session={session} />
      <div className="mx-auto flex w-full max-w-7xl">
        <aside className="sticky top-16 hidden h-[calc(100svh-4rem)] w-64 shrink-0 border-r bg-background/70 p-4 backdrop-blur md:block">
          <div className="mb-5 flex items-center gap-3 rounded-lg bg-card p-3 shadow-xs">
            <div className="flex size-10 items-center justify-center rounded-lg bg-emerald-500 text-sm font-bold text-white">
              FB
            </div>
            <div>
              <p className="font-semibold">FAM Bank</p>
              <p className="text-xs text-muted-foreground">Banco digital</p>
            </div>
          </div>
          <nav className="space-y-1">
            {navItems.map((item) => {
              const active =
                pathname === item.href || pathname.startsWith(`${item.href}/`)
              const Icon = item.icon

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-muted-foreground transition hover:bg-secondary hover:text-foreground",
                    active && "bg-secondary text-foreground"
                  )}
                >
                  <Icon className="size-4" />
                  {item.label}
                </Link>
              )
            })}
          </nav>
          <div className="mt-5 rounded-lg border bg-card p-3 text-xs text-muted-foreground">
            <div className="mb-2 flex items-center gap-2 font-medium text-foreground">
              <ShieldAlert className="size-4 text-emerald-500" />
              Ambiente de simulação
            </div>
            Use somente dados de teste. Não há endpoint de autenticação no
            Swagger.
          </div>
        </aside>
        <main className="min-w-0 flex-1 px-4 py-5 pb-24 md:px-6 md:pb-8">
          {children}
        </main>
      </div>
      <BottomNav />
    </div>
  )
}

export { navItems }
