import { ArrowDownLeft, ArrowUpRight, ReceiptText } from "lucide-react"

import { formatDateTime, formatMoney } from "@/lib/formatters"
import type { TransacaoResponse } from "@/types/api"

function getTransactionIcon(type?: string) {
  const normalized = type?.toUpperCase() ?? ""

  if (
    normalized.includes("DEPOSITO") ||
    normalized.includes("CREDITO") ||
    normalized.includes("ENTRADA")
  ) {
    return ArrowDownLeft
  }

  if (
    normalized.includes("SAQUE") ||
    normalized.includes("DEBITO") ||
    normalized.includes("TRANSFERENCIA")
  ) {
    return ArrowUpRight
  }

  return ReceiptText
}

export function TransactionItem({
  transaction,
}: {
  transaction: TransacaoResponse
}) {
  const Icon = getTransactionIcon(transaction.tipo)

  return (
    <div className="flex items-center gap-3 rounded-lg border bg-card p-3">
      <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-muted-foreground">
        <Icon className="size-5" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{transaction.tipo}</p>
            <p className="truncate text-xs text-muted-foreground">
              {transaction.descricao || formatDateTime(transaction.dataHora)}
            </p>
          </div>
          <p className="shrink-0 text-sm font-semibold">
            {formatMoney(transaction.valorEmCentavos, transaction.moeda)}
          </p>
        </div>
      </div>
    </div>
  )
}
