type QueryValue = string | number | boolean | undefined | null

type ApiRequestOptions = Omit<RequestInit, "body"> & {
  body?: unknown
  query?: Record<string, QueryValue>
}

export class ApiError extends Error {
  status: number
  code?: string
  details?: unknown

  constructor(
    message: string,
    status: number,
    code?: string,
    details?: unknown
  ) {
    super(message)
    this.name = "ApiError"
    this.status = status
    this.code = code
    this.details = details
  }
}

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ??
  "https://api-production-e2fe.up.railway.app"

function buildUrl(path: string, query?: Record<string, QueryValue>) {
  const baseUrl =
    typeof window === "undefined"
      ? API_BASE_URL
      : `${window.location.origin}/api/bank`
  const normalizedPath = path.replace(/^\/+/, "")
  const normalizedBase = baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`
  const url = new URL(normalizedPath, normalizedBase)

  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.set(key, String(value))
      }
    }
  }

  return url.toString()
}

async function parseResponse(response: Response) {
  const contentType = response.headers.get("content-type")

  if (response.status === 204) {
    return undefined
  }

  if (contentType?.includes("application/json")) {
    return response.json()
  }

  const text = await response.text()
  return text || undefined
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  const { body, headers, query, ...init } = options
  const response = await fetch(buildUrl(path, query), {
    ...init,
    headers: {
      Accept: "application/json",
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })

  const payload = await parseResponse(response)

  if (!response.ok) {
    const message =
      typeof payload === "object" && payload && "mensagem" in payload
        ? String(payload.mensagem)
        : `Não foi possível concluir a solicitação (${response.status}).`
    const code =
      typeof payload === "object" && payload && "codigo" in payload
        ? String(payload.codigo)
        : undefined

    throw new ApiError(message, response.status, code, payload)
  }

  return payload as T
}

export function getApiErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    return error.message
  }

  if (error instanceof Error) {
    return error.message
  }

  return "Algo deu errado. Tente novamente em instantes."
}
