import { Eye, EyeOff, Landmark } from "lucide-react"
import * as React from "react"

import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { formatMoney } from "@/lib/formatters"
import type { ContaResponse, ExtratoResponse } from "@/types/api"

export function BalanceCard({
  account,
  statement,
}: {
  account?: ContaResponse | null
  statement?: ExtratoResponse | null
}) {
  const [visible, setVisible] = React.useState(true)
  const balance =
    statement?.saldoAtualEmCentavos ?? account?.saldoEmCentavos ?? undefined
  const currency = statement?.moeda ?? account?.moeda ?? "BRL"

  return (
    <Card className="overflow-hidden border-0 bg-[#111827] text-white shadow-lg">
      <div className="relative p-5">
        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-400 via-sky-400 to-violet-400" />
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm text-white/70">Saldo disponível</p>
            <p className="text-3xl font-semibold tracking-normal">
              {visible ? formatMoney(balance, currency) : "R$ ••••••"}
            </p>
          </div>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="text-white hover:bg-white/10 hover:text-white"
            onClick={() => setVisible((current) => !current)}
            aria-label={visible ? "Ocultar saldo" : "Mostrar saldo"}
          >
            {visible ? <EyeOff /> : <Eye />}
          </Button>
        </div>
        <div className="mt-6 flex items-center justify-between gap-3 rounded-lg bg-white/10 p-3 text-sm">
          <div className="flex items-center gap-2">
            <Landmark className="size-4 text-emerald-300" />
            <span>{account?.tipo ?? "Conta digital"}</span>
          </div>
          <span className="text-white/70">{account?.moeda ?? "BRL"}</span>
        </div>
      </div>
    </Card>
  )
}
