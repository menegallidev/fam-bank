"use client"

import { formResolver } from "@/lib/form-resolver"
import Link from "next/link"
import { useRouter } from "next/navigation"
import * as React from "react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import type { z } from "zod"

import { FormInput, FormSelect, MoneyInput } from "@/components/bank/form-field"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { useBankSession } from "@/hooks/use-bank-session"
import { ACCOUNT_TYPES, CURRENCIES } from "@/lib/constants"
import { formatCpf } from "@/lib/formatters"
import { getApiErrorMessage } from "@/lib/api"
import { accountService } from "@/services/account-service"
import { clientService } from "@/services/client-service"
import { registerSchema } from "@/schemas/bank-schemas"

type RegisterInput = z.input<typeof registerSchema>

export default function RegisterPage() {
  const router = useRouter()
  const { saveSession } = useBankSession()
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  const form = useForm<RegisterInput>({
    resolver: formResolver(registerSchema),
    defaultValues: {
      nome: "",
      cpf: "",
      tipo: "CORRENTE",
      moeda: "BRL",
      saldoInicialEmCentavos: "",
      limiteChequeEspecialEmCentavos: "",
    },
  })

  async function onSubmit(values: RegisterInput) {
    const parsed = registerSchema.parse(values)
    setIsSubmitting(true)

    try {
      const client = await clientService.create({
        nome: parsed.nome,
        cpf: parsed.cpf,
      })
      const account = await accountService.open({
        clienteId: client.id,
        tipo: parsed.tipo,
        moeda: parsed.moeda,
        saldoInicialEmCentavos: parsed.saldoInicialEmCentavos,
        limiteChequeEspecialEmCentavos: parsed.limiteChequeEspecialEmCentavos,
      })

      saveSession({
        clienteId: client.id,
        contaId: account.id,
      })
      toast.success("Cliente e conta criados.")
      router.replace("/home")
    } catch (error) {
      toast.error(getApiErrorMessage(error))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="flex min-h-svh items-center justify-center bg-muted/40 p-4">
      <Card className="w-full max-w-lg overflow-hidden border-0 shadow-xl">
        <div className="bg-[#111827] p-6 text-white">
          <div className="mb-6 flex size-12 items-center justify-center rounded-lg bg-emerald-500 font-bold">
            FB
          </div>
          <h1 className="text-2xl font-semibold">Criar acesso</h1>
          <p className="mt-2 text-sm leading-relaxed text-white/70">
            Crie um cliente em `/clientes` e abra uma conta em `/contas`.
          </p>
        </div>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="grid gap-4 p-5 sm:grid-cols-2"
        >
          <div className="sm:col-span-2">
            <FormInput
              label="Nome"
              placeholder="Seu nome completo"
              error={form.formState.errors.nome?.message}
              {...form.register("nome")}
            />
          </div>
          <FormInput
            label="CPF"
            placeholder="000.000.000-00"
            error={form.formState.errors.cpf?.message}
            value={formatCpf(form.watch("cpf"))}
            onChange={(event) => form.setValue("cpf", event.target.value)}
          />
          <FormSelect
            label="Tipo de conta"
            error={form.formState.errors.tipo?.message}
            {...form.register("tipo")}
          >
            {ACCOUNT_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </FormSelect>
          <FormSelect
            label="Moeda"
            error={form.formState.errors.moeda?.message}
            {...form.register("moeda")}
          >
            {CURRENCIES.map((currency) => (
              <option key={currency} value={currency}>
                {currency}
              </option>
            ))}
          </FormSelect>
          <MoneyInput
            label="Saldo inicial"
            error={form.formState.errors.saldoInicialEmCentavos?.message}
            {...form.register("saldoInicialEmCentavos")}
          />
          <MoneyInput
            label="Limite cheque especial"
            error={
              form.formState.errors.limiteChequeEspecialEmCentavos?.message
            }
            {...form.register("limiteChequeEspecialEmCentavos")}
          />
          <div className="flex flex-col gap-3 sm:col-span-2">
            <Button
              type="submit"
              size="lg"
              className="h-11"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Criando..." : "Criar e entrar"}
            </Button>
            <p className="text-center text-sm text-muted-foreground">
              Já possui IDs?{" "}
              <Link
                href="/login"
                className="font-medium text-foreground underline"
              >
                Entrar
              </Link>
            </p>
          </div>
        </form>
      </Card>
    </main>
  )
}
