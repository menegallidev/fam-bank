import { apiRequest } from "@/lib/api"
import type {
  AbrirContestacaoRequest,
  AnalisarContestacaoRequest,
  CancelarContestacaoRequest,
  ContestacaoResponse,
  MaybeArray,
} from "@/types/api"

export const disputeService = {
  open(payload: AbrirContestacaoRequest) {
    return apiRequest<ContestacaoResponse>("/contestacoes", {
      method: "POST",
      body: payload,
    })
  },

  getById(id: string) {
    return apiRequest<ContestacaoResponse>(`/contestacoes/${id}`)
  },

  listByAccount(contaId: string) {
    return apiRequest<MaybeArray<ContestacaoResponse>>(
      `/contestacoes/contas/${contaId}`
    )
  },

  listByTransaction(transacaoId: string) {
    return apiRequest<MaybeArray<ContestacaoResponse>>(
      `/contestacoes/transacoes/${transacaoId}`
    )
  },

  approve(id: string, payload: AnalisarContestacaoRequest) {
    return apiRequest<ContestacaoResponse>(`/contestacoes/${id}/deferimento`, {
      method: "POST",
      body: payload,
    })
  },

  reject(id: string, payload: AnalisarContestacaoRequest) {
    return apiRequest<ContestacaoResponse>(
      `/contestacoes/${id}/indeferimento`,
      {
        method: "POST",
        body: payload,
      }
    )
  },

  cancel(id: string, payload: CancelarContestacaoRequest) {
    return apiRequest<ContestacaoResponse>(`/contestacoes/${id}/cancelamento`, {
      method: "POST",
      body: payload,
    })
  },
}
