import { apiRequest } from "@/lib/api"
import type {
  ContratarEmprestimoRequest,
  EmprestimoResponse,
  MaybeArray,
  ProcessamentoEmprestimoResponse,
  SimulacaoEmprestimoResponse,
  SimularEmprestimoRequest,
} from "@/types/api"

export const loanService = {
  simulate(payload: SimularEmprestimoRequest) {
    return apiRequest<SimulacaoEmprestimoResponse>("/emprestimos/simulacoes", {
      method: "POST",
      body: payload,
    })
  },

  hire(payload: ContratarEmprestimoRequest) {
    return apiRequest<EmprestimoResponse>("/emprestimos", {
      method: "POST",
      body: payload,
    })
  },

  getById(id: string) {
    return apiRequest<EmprestimoResponse>(`/emprestimos/${id}`)
  },

  listByAccount(contaId: string) {
    return apiRequest<MaybeArray<EmprestimoResponse>>(
      `/emprestimos/contas/${contaId}`
    )
  },

  processInstallments() {
    return apiRequest<ProcessamentoEmprestimoResponse>(
      "/emprestimos/processamento-parcelas",
      { method: "POST" }
    )
  },
}
