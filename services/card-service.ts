import { apiRequest } from "@/lib/api"
import type {
  AutorizarCompraCartaoVirtualRequest,
  CartaoVirtualResponse,
  CompraCartaoVirtualResponse,
  CriarCartaoVirtualTemporarioRequest,
  MaybeArray,
  ProcessamentoExpiracaoCartaoVirtualResponse,
} from "@/types/api"

export const cardService = {
  createVirtual(payload: CriarCartaoVirtualTemporarioRequest) {
    return apiRequest<CartaoVirtualResponse>("/cartoes-virtuais", {
      method: "POST",
      body: payload,
    })
  },

  getVirtualById(id: string) {
    return apiRequest<CartaoVirtualResponse>(`/cartoes-virtuais/${id}`)
  },

  listVirtualByAccount(contaId: string) {
    return apiRequest<MaybeArray<CartaoVirtualResponse>>(
      `/cartoes-virtuais/contas/${contaId}`
    )
  },

  blockVirtual(id: string) {
    return apiRequest<CartaoVirtualResponse>(
      `/cartoes-virtuais/${id}/bloqueio`,
      {
        method: "POST",
      }
    )
  },

  unblockVirtual(id: string) {
    return apiRequest<CartaoVirtualResponse>(
      `/cartoes-virtuais/${id}/desbloqueio`,
      { method: "POST" }
    )
  },

  authorizePurchase(id: string, payload: AutorizarCompraCartaoVirtualRequest) {
    return apiRequest<CompraCartaoVirtualResponse>(
      `/cartoes-virtuais/${id}/compras`,
      {
        method: "POST",
        body: payload,
      }
    )
  },

  processExpiration() {
    return apiRequest<ProcessamentoExpiracaoCartaoVirtualResponse>(
      "/cartoes-virtuais/processamento-expiracao",
      { method: "POST" }
    )
  },
}
