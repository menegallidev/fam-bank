import type { CurrencyCode } from "@/types/api"

export const CURRENCIES: CurrencyCode[] = [
  "BRL",
  "USD",
  "EUR",
  "GBP",
  "JPY",
  "CAD",
  "AUD",
  "CHF",
  "CNY",
]

export const ACCOUNT_TYPES = ["CORRENTE", "POUPANCA"]

export const PIX_KEY_TYPES = ["CPF", "EMAIL", "TELEFONE", "ALEATORIA"]

export const CARD_BRANDS = ["VISA", "MASTERCARD"]

export const SCHEDULE_TYPES = ["TRANSFERENCIA", "PIX_CHAVE"]
