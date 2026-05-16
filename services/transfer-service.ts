import { apiRequest } from "@/lib/api"
import type { SaldoResponse, TransferenciaRequest } from "@/types/api"

export const transferService = {
  transfer(payload: TransferenciaRequest) {
    return apiRequest<SaldoResponse>("/transferencias", {
      method: "POST",
      body: payload,
    })
  },
}
