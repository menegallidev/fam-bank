"use client"

import {
  ArrowLeftRight,
  Banknote,
  CalendarClock,
  CreditCard,
  HandCoins,
  PiggyBank,
  ScanLine,
  Vault,
} from "lucide-react"
import Link from "next/link"
import * as React from "react"

import { BalanceCard } from "@/components/bank/balance-card"
import { CardPreview } from "@/components/bank/card-preview"
import { EmptyState } from "@/components/bank/empty-state"
import { ErrorState } from "@/components/bank/error-state"
import { LoadingScreen } from "@/components/bank/loading-screen"
import { PageContainer } from "@/components/bank/page-container"
import { QuickActionGrid } from "@/components/bank/quick-action-grid"
import { SectionTitle } from "@/components/bank/section-title"
import { StatusBadge } from "@/components/bank/status-badge"
import { TransactionList } from "@/components/bank/transaction-list"
import { Card } from "@/components/ui/card"
import { useBankSession } from "@/hooks/use-bank-session"
import { getApiErrorMessage } from "@/lib/api"
import { formatMoney, normalizeList } from "@/lib/formatters"
import { accountService } from "@/services/account-service"
import { cardService } from "@/services/card-service"
import { clientService } from "@/services/client-service"
import { investmentService } from "@/services/investment-service"
import { loanService } from "@/services/loan-service"
import { paymentService } from "@/services/payment-service"
import { vaultService } from "@/services/vault-service"
import type {
  AgendamentoResponse,
  CartaoVirtualResponse,
  ClienteResponse,
  CofreResponse,
  ContaResponse,
  EmprestimoResponse,
  ExtratoResponse,
  InvestimentoAutomaticoResponse,
} from "@/types/api"

type DashboardData = {
  client: ClienteResponse
  account: ContaResponse
  statement: ExtratoResponse
  cards: CartaoVirtualResponse[]
  loans: EmprestimoResponse[]
  schedules: AgendamentoResponse[]
  vaults: CofreResponse[]
  investments: InvestimentoAutomaticoResponse[]
}

const quickActions = [
  { label: "Pix", href: "/pix", icon: ScanLine, tone: "bg-emerald-500" },
  {
    label: "Transferir",
    href: "/transfers",
    icon: ArrowLeftRight,
    tone: "bg-sky-500",
  },
  { label: "Cartões", href: "/cards", icon: CreditCard, tone: "bg-zinc-900" },
  { label: "Cofres", href: "/vaults", icon: Vault, tone: "bg-violet-500" },
  { label: "Crédito", href: "/loans", icon: HandCoins, tone: "bg-amber-500" },
  {
    label: "Agenda",
    href: "/payments",
    icon: CalendarClock,
    tone: "bg-rose-500",
  },
  {
    label: "Investir",
    href: "/investments",
    icon: PiggyBank,
    tone: "bg-teal-500",
  },
  { label: "Câmbio", href: "/quotes", icon: Banknote, tone: "bg-indigo-500" },
]

async function fetchOptional<T>(loader: () => Promise<T>) {
  try {
    return await loader()
  } catch {
    return null
  }
}

export default function HomePage() {
  const { session } = useBankSession()
  const [data, setData] = React.useState<DashboardData | null>(null)
  const [error, setError] = React.useState<string | null>(null)
  const [isLoading, setIsLoading] = React.useState(true)

  const load = React.useCallback(async () => {
    if (!session) {
      return
    }

    setIsLoading(true)
    setError(null)

    try {
      const [client, account, statement] = await Promise.all([
        clientService.getById(session.clienteId),
        accountService.getById(session.contaId),
        accountService.getStatement(session.contaId),
      ])

      const [cards, loans, schedules, vaults, investments] = await Promise.all([
        fetchOptional(() => cardService.listVirtualByAccount(session.contaId)),
        fetchOptional(() => loanService.listByAccount(session.contaId)),
        fetchOptional(() =>
          paymentService.listSchedulesByAccount(session.contaId)
        ),
        fetchOptional(() => vaultService.listByClient(session.clienteId)),
        fetchOptional(() =>
          investmentService.listBySourceAccount(session.contaId)
        ),
      ])

      setData({
        client,
        account,
        statement,
        cards: normalizeList(cards),
        loans: normalizeList(loans),
        schedules: normalizeList(schedules),
        vaults: normalizeList(vaults),
        investments: normalizeList(investments),
      })
    } catch (err) {
      setError(getApiErrorMessage(err))
    } finally {
      setIsLoading(false)
    }
  }, [session])

  React.useEffect(() => {
    void load()
  }, [load])

  if (isLoading) {
    return <LoadingScreen />
  }

  if (error || !data) {
    return (
      <ErrorState
        message={error ?? "Dados indisponíveis."}
        onRetry={() => void load()}
      />
    )
  }

  const lastTransactions = data.statement.transacoes.slice(0, 4)

  return (
    <PageContainer
      title={`Olá, ${data.client.nome?.split(" ")[0] ?? "cliente"}`}
      subtitle="Sua visão geral do banco digital."
    >
      <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <BalanceCard account={data.account} statement={data.statement} />
        <div className="grid grid-cols-2 gap-3">
          <Card className="p-4">
            <p className="text-xs text-muted-foreground">Cartões virtuais</p>
            <p className="mt-2 text-2xl font-semibold">{data.cards.length}</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-muted-foreground">Cofres</p>
            <p className="mt-2 text-2xl font-semibold">{data.vaults.length}</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-muted-foreground">Empréstimos</p>
            <p className="mt-2 text-2xl font-semibold">{data.loans.length}</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-muted-foreground">Agendamentos</p>
            <p className="mt-2 text-2xl font-semibold">
              {data.schedules.length}
            </p>
          </Card>
        </div>
      </div>

      <QuickActionGrid actions={quickActions} />

      <div className="grid gap-5 lg:grid-cols-[1fr_0.85fr]">
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <SectionTitle title="Últimas movimentações" />
            <Link
              href="/transactions"
              className="text-sm font-medium underline"
            >
              Ver extrato
            </Link>
          </div>
          <TransactionList transactions={lastTransactions} />
        </section>

        <section className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <SectionTitle title="Cartão em destaque" />
            <Link href="/cards" className="text-sm font-medium underline">
              Gerenciar
            </Link>
          </div>
          {data.cards[0] ? (
            <CardPreview card={data.cards[0]} />
          ) : (
            <EmptyState
              icon={CreditCard}
              title="Nenhum cartão virtual"
              description="Crie cartões temporários para compras com limite e validade controlados."
            />
          )}
        </section>
      </div>

      <section className="space-y-3">
        <SectionTitle title="Conta" />
        <Card className="grid gap-3 p-4 sm:grid-cols-3">
          <div>
            <p className="text-xs text-muted-foreground">Status</p>
            <div className="mt-2">
              <StatusBadge status={data.account.status} />
            </div>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">
              Limite cheque especial
            </p>
            <p className="mt-2 font-semibold">
              {formatMoney(
                data.account.limiteChequeEspecialEmCentavos,
                data.account.moeda
              )}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">
              Investimentos ativos
            </p>
            <p className="mt-2 font-semibold">{data.investments.length}</p>
          </div>
        </Card>
      </section>
    </PageContainer>
  )
}
