import type { MaybeArray } from "@/types/api"

export const APP_TIME_ZONE = "America/Sao_Paulo"

const DATE_ONLY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/
const HAS_TIME_ZONE_PATTERN = /(?:Z|[+-]\d{2}:?\d{2})$/i

export function onlyDigits(value: string) {
  return value.replace(/\D/g, "")
}

export function formatCpf(value?: string) {
  const digits = onlyDigits(value ?? "").slice(0, 11)

  return digits
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d{1,2})$/, "$1-$2")
}

export function formatMoney(cents?: number, currency = "BRL") {
  const safeCents = Number.isFinite(cents) ? Number(cents) : 0

  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency,
  }).format(safeCents / 100)
}

export function parseMoneyToCents(value?: string | number) {
  if (typeof value === "number") {
    return Math.round(value * 100)
  }

  const normalized = String(value ?? "")
    .replace(/\s/g, "")
    .replace(/[^\d,.-]/g, "")
    .replace(/\./g, "")
    .replace(",", ".")

  const amount = Number(normalized)
  return Number.isFinite(amount) ? Math.round(amount * 100) : 0
}

function parseApiDateTime(value: string) {
  const trimmed = value.trim()
  const normalizedFraction = trimmed.replace(/(\.\d{3})\d+/, "$1")
  const normalized = HAS_TIME_ZONE_PATTERN.test(normalizedFraction)
    ? normalizedFraction
    : `${normalizedFraction}Z`

  return new Date(normalized)
}

function formatDateOnly(value: string) {
  const match = DATE_ONLY_PATTERN.exec(value)

  if (!match) {
    return null
  }

  const [, year, month, day] = match
  return `${day}/${month}/${year}`
}

export function formatDate(value?: string) {
  if (!value) {
    return "--"
  }

  const dateOnly = formatDateOnly(value)

  if (dateOnly) {
    return dateOnly
  }

  const date = parseApiDateTime(value)

  if (Number.isNaN(date.getTime())) {
    return "--"
  }

  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: APP_TIME_ZONE,
  }).format(date)
}

export function formatDateTime(value?: string) {
  if (!value) {
    return "--"
  }

  const date = parseApiDateTime(value)

  if (Number.isNaN(date.getTime())) {
    return "--"
  }

  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: APP_TIME_ZONE,
  }).format(date)
}

export function toApiDateTime(value: string) {
  return new Date(value).toISOString()
}

export function compactId(value?: string) {
  if (!value) {
    return "--"
  }

  if (value.length <= 12) {
    return value
  }

  return `${value.slice(0, 8)}...${value.slice(-4)}`
}

export function normalizeList<T>(value?: MaybeArray<T> | null): T[] {
  if (!value) {
    return []
  }

  return Array.isArray(value) ? value : [value]
}

export function toIsoDateInput(value = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    day: "2-digit",
    month: "2-digit",
    timeZone: APP_TIME_ZONE,
    year: "numeric",
  }).formatToParts(value)
  const partMap = Object.fromEntries(parts.map((part) => [part.type, part.value]))

  return `${partMap.year}-${partMap.month}-${partMap.day}`
}

export function toDateTimeLocalInput(value = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    day: "2-digit",
    hour: "2-digit",
    hour12: false,
    minute: "2-digit",
    month: "2-digit",
    timeZone: APP_TIME_ZONE,
    year: "numeric",
  }).formatToParts(value)
  const partMap = Object.fromEntries(parts.map((part) => [part.type, part.value]))

  return `${partMap.year}-${partMap.month}-${partMap.day}T${partMap.hour}:${partMap.minute}`
}
