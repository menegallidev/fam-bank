import { apiRequest } from "@/lib/api"
import type {
  AgendamentoResponse,
  AgendarPagamentoRequest,
  CriarDebitoAutomaticoRequest,
  DebitoAutomaticoResponse,
  MaybeArray,
  ProcessamentoAgendamentosResponse,
  ProcessamentoDebitoAutomaticoResponse,
} from "@/types/api"

export const paymentService = {
  createAutoDebit(payload: CriarDebitoAutomaticoRequest) {
    return apiRequest<DebitoAutomaticoResponse>("/debitos-automaticos", {
      method: "POST",
      body: payload,
    })
  },

  listAutoDebitsByAccount(contaId: string) {
    return apiRequest<MaybeArray<DebitoAutomaticoResponse>>(
      `/debitos-automaticos/contas/${contaId}`
    )
  },

  cancelAutoDebit(id: string) {
    return apiRequest<DebitoAutomaticoResponse>(
      `/debitos-automaticos/${id}/cancelamento`,
      { method: "POST" }
    )
  },

  processAutoDebits() {
    return apiRequest<ProcessamentoDebitoAutomaticoResponse>(
      "/debitos-automaticos/processamento",
      { method: "POST" }
    )
  },

  schedule(payload: AgendarPagamentoRequest) {
    return apiRequest<AgendamentoResponse>("/agendamentos", {
      method: "POST",
      body: payload,
    })
  },

  listSchedulesByAccount(contaId: string) {
    return apiRequest<MaybeArray<AgendamentoResponse>>(
      `/agendamentos/contas/${contaId}`
    )
  },

  cancelSchedule(id: string) {
    return apiRequest<AgendamentoResponse>(`/agendamentos/${id}/cancelamento`, {
      method: "POST",
    })
  },

  processSchedules() {
    return apiRequest<ProcessamentoAgendamentosResponse>(
      "/agendamentos/processamento",
      { method: "POST" }
    )
  },
}
