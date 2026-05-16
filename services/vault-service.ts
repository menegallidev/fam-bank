import { apiRequest } from "@/lib/api"
import type {
  AdicionarMembroCofreRequest,
  AporteCofreRequest,
  CofreResponse,
  CriarCofreRequest,
  MaybeArray,
  MembroCofreResponse,
  MovimentacaoCofreResponse,
  SaqueCofreRequest,
} from "@/types/api"

export const vaultService = {
  create(payload: CriarCofreRequest) {
    return apiRequest<CofreResponse>("/cofres", {
      method: "POST",
      body: payload,
    })
  },

  getById(id: string) {
    return apiRequest<CofreResponse>(`/cofres/${id}`)
  },

  listByClient(clienteId: string) {
    return apiRequest<MaybeArray<CofreResponse>>(
      `/cofres/clientes/${clienteId}`
    )
  },

  deposit(id: string, payload: AporteCofreRequest) {
    return apiRequest<MovimentacaoCofreResponse>(`/cofres/${id}/aportes`, {
      method: "POST",
      body: payload,
    })
  },

  withdraw(id: string, payload: SaqueCofreRequest) {
    return apiRequest<MovimentacaoCofreResponse>(`/cofres/${id}/saques`, {
      method: "POST",
      body: payload,
    })
  },

  addMember(id: string, payload: AdicionarMembroCofreRequest) {
    return apiRequest<MembroCofreResponse>(`/cofres/${id}/membros`, {
      method: "POST",
      body: payload,
    })
  },

  listMembers(id: string) {
    return apiRequest<MaybeArray<MembroCofreResponse>>(`/cofres/${id}/membros`)
  },
}
