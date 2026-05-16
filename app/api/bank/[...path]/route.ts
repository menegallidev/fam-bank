import { NextRequest, NextResponse } from "next/server"

const TARGET_API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ??
  "https://api-production-e2fe.up.railway.app"

type RouteContext = {
  params: Promise<{
    path?: string[]
  }>
}

function buildTargetUrl(path: string[], requestUrl: string) {
  const incoming = new URL(requestUrl)
  const base = TARGET_API_BASE_URL.endsWith("/")
    ? TARGET_API_BASE_URL
    : `${TARGET_API_BASE_URL}/`
  const target = new URL(path.join("/"), base)
  target.search = incoming.search

  return target
}

function createHeaders(request: NextRequest) {
  const headers = new Headers()
  const contentType = request.headers.get("content-type")
  const accept = request.headers.get("accept")

  if (contentType) {
    headers.set("content-type", contentType)
  }

  if (accept) {
    headers.set("accept", accept)
  }

  return headers
}

async function proxy(request: NextRequest, context: RouteContext) {
  const { path = [] } = await context.params
  const targetUrl = buildTargetUrl(path, request.url)
  const method = request.method.toUpperCase()
  const hasBody = !["GET", "HEAD"].includes(method)

  const response = await fetch(targetUrl, {
    method,
    headers: createHeaders(request),
    body: hasBody ? await request.arrayBuffer() : undefined,
    cache: "no-store",
  })

  const headers = new Headers()
  const contentType = response.headers.get("content-type")

  if (contentType) {
    headers.set("content-type", contentType)
  }

  return new NextResponse(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  })
}

export async function GET(request: NextRequest, context: RouteContext) {
  return proxy(request, context)
}

export async function POST(request: NextRequest, context: RouteContext) {
  return proxy(request, context)
}

export async function PUT(request: NextRequest, context: RouteContext) {
  return proxy(request, context)
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  return proxy(request, context)
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  return proxy(request, context)
}
