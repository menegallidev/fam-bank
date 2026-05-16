import { apiRequest } from "@/lib/api"
import type {
  CadastrarChavePixRequest,
  ChavePixResponse,
  GerarQrCodePixRequest,
  PagamentoPixResponse,
  PagarPixPorChaveRequest,
  PagarPixPorQrCodeRequest,
  QrCodePixResponse,
} from "@/types/api"

export const pixService = {
  registerKey(payload: CadastrarChavePixRequest) {
    return apiRequest<ChavePixResponse>("/pix/chaves", {
      method: "POST",
      body: payload,
    })
  },

  getKey(value: string) {
    return apiRequest<ChavePixResponse>(
      `/pix/chaves/${encodeURIComponent(value)}`
    )
  },

  generateQrCode(payload: GerarQrCodePixRequest) {
    return apiRequest<QrCodePixResponse>("/pix/qrcodes", {
      method: "POST",
      body: payload,
    })
  },

  payByKey(payload: PagarPixPorChaveRequest) {
    return apiRequest<PagamentoPixResponse>("/pix/pagamentos/chave", {
      method: "POST",
      body: payload,
    })
  },

  payByQrCode(payload: PagarPixPorQrCodeRequest) {
    return apiRequest<PagamentoPixResponse>("/pix/pagamentos/qrcode", {
      method: "POST",
      body: payload,
    })
  },
}
