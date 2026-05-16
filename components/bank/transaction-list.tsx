import { ReceiptText } from "lucide-react"

import { EmptyState } from "@/components/bank/empty-state"
import { TransactionItem } from "@/components/bank/transaction-item"
import type { TransacaoResponse } from "@/types/api"

export function TransactionList({
  transactions,
}: {
  transactions: TransacaoResponse[]
}) {
  if (transactions.length === 0) {
    return (
      <EmptyState
        icon={ReceiptText}
        title="Sem movimentações"
        description="Assim que houver depósitos, saques, Pix ou transferências, o extrato aparece aqui."
      />
    )
  }

  return (
    <div className="space-y-2">
      {transactions.map((transaction) => (
        <TransactionItem key={transaction.id} transaction={transaction} />
      ))}
    </div>
  )
}
