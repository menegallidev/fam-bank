import { apiRequest } from "@/lib/api"
import type {
  AbrirContaRequest,
  ContaResponse,
  DepositoRequest,
  ExtratoResponse,
  SaldoResponse,
  SaqueRequest,
} from "@/types/api"

export type StatementFilters = {
  inicio?: string
  fim?: string
}

export const accountService = {
  open(payload: AbrirContaRequest) {
    return apiRequest<ContaResponse>("/contas", {
      method: "POST",
      body: payload,
    })
  },

  getById(id: string) {
    return apiRequest<ContaResponse>(`/contas/${id}`)
  },

  getStatement(id: string, filters?: StatementFilters) {
    return apiRequest<ExtratoResponse>(`/contas/${id}/extrato`, {
      query: filters,
    })
  },

  deposit(id: string, payload: DepositoRequest) {
    return apiRequest<SaldoResponse>(`/contas/${id}/depositos`, {
      method: "POST",
      body: payload,
    })
  },

  withdraw(id: string, payload: SaqueRequest) {
    return apiRequest<SaldoResponse>(`/contas/${id}/saques`, {
      method: "POST",
      body: payload,
    })
  },

  block(id: string) {
    return apiRequest<ContaResponse>(`/contas/${id}/bloqueio`, {
      method: "POST",
    })
  },

  unblock(id: string) {
    return apiRequest<ContaResponse>(`/contas/${id}/desbloqueio`, {
      method: "POST",
    })
  },
}
