import { Badge } from "@/components/ui/badge"

function getVariant(status?: string) {
  const normalized = status?.toUpperCase() ?? ""

  if (
    ["ATIVO", "ATIVA", "APROVADO", "APROVADA", "EFETIVADA", "PAGO"].includes(
      normalized
    )
  ) {
    return "success" as const
  }

  if (
    ["PENDENTE", "AGENDADO", "EM_ANALISE", "PROCESSANDO", "CRIADO"].includes(
      normalized
    )
  ) {
    return "warning" as const
  }

  if (
    [
      "BLOQUEADO",
      "CANCELADO",
      "CANCELADA",
      "FALHOU",
      "NEGADO",
      "EXPIRADO",
    ].includes(normalized)
  ) {
    return "destructive" as const
  }

  return "secondary" as const
}

export function StatusBadge({ status }: { status?: string }) {
  return <Badge variant={getVariant(status)}>{status ?? "Indefinido"}</Badge>
}
