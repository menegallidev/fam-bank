"use client"

import { formResolver } from "@/lib/form-resolver"
import Link from "next/link"
import { useRouter } from "next/navigation"
import * as React from "react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import type { z } from "zod"

import { FormInput } from "@/components/bank/form-field"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { useBankSession } from "@/hooks/use-bank-session"
import { getApiErrorMessage } from "@/lib/api"
import { accountService } from "@/services/account-service"
import { clientService } from "@/services/client-service"
import { loginSchema } from "@/schemas/bank-schemas"

type LoginInput = z.input<typeof loginSchema>

export default function LoginPage() {
  const router = useRouter()
  const { isReady, session, saveSession } = useBankSession()
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  const form = useForm<LoginInput>({
    resolver: formResolver(loginSchema),
    defaultValues: {
      clienteId: "",
      contaId: "",
    },
  })

  React.useEffect(() => {
    if (isReady && session) {
      router.replace("/home")
    }
  }, [isReady, router, session])

  async function onSubmit(values: LoginInput) {
    const parsed = loginSchema.parse(values)
    setIsSubmitting(true)

    try {
      const [client, account] = await Promise.all([
        clientService.getById(parsed.clienteId),
        accountService.getById(parsed.contaId),
      ])

      if (account.clienteId !== client.id) {
        throw new Error("A conta informada não pertence ao cliente.")
      }

      saveSession({
        clienteId: client.id,
        contaId: account.id,
      })
      toast.success("Sessão iniciada.")
      router.replace("/home")
    } catch (error) {
      toast.error(getApiErrorMessage(error))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="flex min-h-svh items-center justify-center bg-muted/40 p-4">
      <Card className="w-full max-w-md overflow-hidden border-0 shadow-xl">
        <div className="bg-[#111827] p-6 text-white">
          <div className="mb-6 flex size-12 items-center justify-center rounded-lg bg-emerald-500 font-bold">
            FB
          </div>
          <h1 className="text-2xl font-semibold">Entrar no FAM Bank</h1>
          <p className="mt-2 text-sm leading-relaxed text-white/70">
            O Swagger não expõe autenticação; use IDs de cliente e conta para
            abrir uma sessão local de simulação.
          </p>
        </div>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 p-5">
          <FormInput
            label="ID do cliente"
            placeholder="UUID do cliente"
            error={form.formState.errors.clienteId?.message}
            {...form.register("clienteId")}
          />
          <FormInput
            label="ID da conta"
            placeholder="UUID da conta"
            error={form.formState.errors.contaId?.message}
            {...form.register("contaId")}
          />
          <Button
            type="submit"
            size="lg"
            className="h-11 w-full"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Entrando..." : "Entrar"}
          </Button>
          <p className="text-center text-sm text-muted-foreground">
            Ainda não tem dados?{" "}
            <Link
              href="/register"
              className="font-medium text-foreground underline"
            >
              Criar cliente e conta
            </Link>
          </p>
        </form>
      </Card>
    </main>
  )
}
