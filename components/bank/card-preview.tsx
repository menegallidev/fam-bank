import { CreditCard } from "lucide-react"

import { StatusBadge } from "@/components/bank/status-badge"
import { formatDate, formatMoney } from "@/lib/formatters"
import type { CartaoVirtualResponse } from "@/types/api"

export function CardPreview({ card }: { card: CartaoVirtualResponse }) {
  return (
    <div className="relative overflow-hidden rounded-lg bg-[#18181b] p-4 text-white shadow-md">
      <div className="absolute -top-8 -right-8 size-24 rounded-full bg-cyan-400/20" />
      <div className="relative flex min-h-44 flex-col justify-between">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs text-white/60 uppercase">Cartão virtual</p>
            <p className="mt-1 text-lg font-semibold">{card.bandeira}</p>
          </div>
          <CreditCard className="size-6 text-cyan-300" />
        </div>
        <div className="space-y-3">
          <p className="text-xl tracking-[0.2em]">{card.numeroMascarado}</p>
          <div className="flex items-end justify-between gap-3 text-sm">
            <div>
              <p className="text-white/50">Nome</p>
              <p className="font-medium">{card.nomeImpresso}</p>
            </div>
            <div className="text-right">
              <p className="text-white/50">Expira</p>
              <p className="font-medium">{formatDate(card.expiraEm)}</p>
            </div>
          </div>
          <div className="flex items-center justify-between gap-3 border-t border-white/10 pt-3">
            <div>
              <p className="text-xs text-white/50">Limite disponível</p>
              <p className="font-semibold">
                {formatMoney(card.limiteDisponivelEmCentavos, card.moeda)}
              </p>
            </div>
            <StatusBadge status={card.status} />
          </div>
        </div>
      </div>
    </div>
  )
}
