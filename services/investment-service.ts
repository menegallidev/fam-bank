import { apiRequest } from "@/lib/api"
import type {
  CriarInvestimentoAutomaticoRequest,
  InvestimentoAutomaticoResponse,
  MaybeArray,
  ProcessamentoInvestimentoAutomaticoResponse,
} from "@/types/api"

export const investmentService = {
  create(payload: CriarInvestimentoAutomaticoRequest) {
    return apiRequest<InvestimentoAutomaticoResponse>(
      "/investimentos-automaticos",
      {
        method: "POST",
        body: payload,
      }
    )
  },

  listBySourceAccount(contaOrigemId: string) {
    return apiRequest<MaybeArray<InvestimentoAutomaticoResponse>>(
      `/investimentos-automaticos/contas/${contaOrigemId}`
    )
  },

  activate(id: string) {
    return apiRequest<InvestimentoAutomaticoResponse>(
      `/investimentos-automaticos/${id}/ativacao`,
      { method: "POST" }
    )
  },

  cancel(id: string) {
    return apiRequest<InvestimentoAutomaticoResponse>(
      `/investimentos-automaticos/${id}/cancelamento`,
      { method: "POST" }
    )
  },

  process() {
    return apiRequest<ProcessamentoInvestimentoAutomaticoResponse>(
      "/investimentos-automaticos/processamento",
      { method: "POST" }
    )
  },
}
