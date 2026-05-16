import { apiRequest } from "@/lib/api"
import type {
  CotacaoParResponse,
  CotacoesBaseResponse,
  CurrencyCode,
  MoedasSuportadasResponse,
} from "@/types/api"

export const quoteService = {
  listCurrencies() {
    return apiRequest<MoedasSuportadasResponse>("/cotacoes/moedas")
  },

  getPair(origem: CurrencyCode, destino: CurrencyCode) {
    return apiRequest<CotacaoParResponse>("/cotacoes/par", {
      query: { origem, destino },
    })
  },

  getBase(base: CurrencyCode) {
    return apiRequest<CotacoesBaseResponse>(`/cotacoes/base/${base}`)
  },
}
