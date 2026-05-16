import { apiRequest } from "@/lib/api"
import type {
  EnfileirarPixChaveOfflineRequest,
  EnfileirarTransferenciaOfflineRequest,
  MaybeArray,
  OperacaoOfflineResponse,
  ProcessamentoOperacoesOfflineResponse,
} from "@/types/api"

export const offlineService = {
  enqueueTransfer(payload: EnfileirarTransferenciaOfflineRequest) {
    return apiRequest<OperacaoOfflineResponse>(
      "/offline/operacoes/transferencias",
      {
        method: "POST",
        body: payload,
      }
    )
  },

  enqueuePixByKey(payload: EnfileirarPixChaveOfflineRequest) {
    return apiRequest<OperacaoOfflineResponse>("/offline/operacoes/pix/chave", {
      method: "POST",
      body: payload,
    })
  },

  getById(id: string) {
    return apiRequest<OperacaoOfflineResponse>(`/offline/operacoes/${id}`)
  },

  listByAccount(contaOrigemId: string) {
    return apiRequest<MaybeArray<OperacaoOfflineResponse>>(
      `/offline/operacoes/contas/${contaOrigemId}`
    )
  },

  cancel(id: string) {
    return apiRequest<OperacaoOfflineResponse>(
      `/offline/operacoes/${id}/cancelamento`,
      { method: "POST" }
    )
  },

  process(includeFailures = false) {
    return apiRequest<ProcessamentoOperacoesOfflineResponse>(
      "/offline/operacoes/processamento",
      {
        method: "POST",
        query: { incluirFalhas: includeFailures },
      }
    )
  },
}
