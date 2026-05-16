import { apiRequest } from "@/lib/api"
import type { ClienteResponse, CriarClienteRequest } from "@/types/api"

export const clientService = {
  create(payload: CriarClienteRequest) {
    return apiRequest<ClienteResponse>("/clientes", {
      method: "POST",
      body: payload,
    })
  },

  getById(id: string) {
    return apiRequest<ClienteResponse>(`/clientes/${id}`)
  },
}
