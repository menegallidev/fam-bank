import type { ChavePixResponse } from "@/types/api"

const PIX_KEYS_STORAGE_KEY = "fam-bank-pix-keys"

type StoredPixKeys = Record<string, ChavePixResponse[]>

function readStore(): StoredPixKeys {
  if (typeof window === "undefined") {
    return {}
  }

  const raw = window.localStorage.getItem(PIX_KEYS_STORAGE_KEY)
  if (!raw) {
    return {}
  }

  try {
    return JSON.parse(raw) as StoredPixKeys
  } catch {
    window.localStorage.removeItem(PIX_KEYS_STORAGE_KEY)
    return {}
  }
}

function writeStore(store: StoredPixKeys) {
  window.localStorage.setItem(PIX_KEYS_STORAGE_KEY, JSON.stringify(store))
}

export function getStoredPixKeys(contaId?: string) {
  if (!contaId) {
    return []
  }

  return readStore()[contaId] ?? []
}

export function upsertStoredPixKey(key: ChavePixResponse) {
  if (typeof window === "undefined") {
    return []
  }

  const store = readStore()
  const current = store[key.contaId] ?? []
  const next = [
    key,
    ...current.filter(
      (item) => item.id !== key.id && item.valor !== key.valor
    ),
  ]

  store[key.contaId] = next
  writeStore(store)

  return next
}

export function replaceStoredPixKeys(
  contaId: string,
  keys: ChavePixResponse[]
) {
  if (typeof window === "undefined") {
    return
  }

  const store = readStore()
  const uniqueKeys = Array.from(
    new Map(keys.map((key) => [key.valor, key])).values()
  )

  store[contaId] = uniqueKeys
  writeStore(store)
}
