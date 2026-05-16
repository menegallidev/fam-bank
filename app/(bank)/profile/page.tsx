"use client"

import { formResolver } from "@/lib/form-resolver"
import { LogOut, Plus } from "lucide-react"
import { useRouter } from "next/navigation"
import * as React from "react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import type { z } from "zod"

import { ErrorState } from "@/components/bank/error-state"
import { FormInput, FormSelect, MoneyInput } from "@/components/bank/form-field"
import { InfoRow } from "@/components/bank/info-row"
import { LoadingScreen } from "@/components/bank/loading-screen"
import { PageContainer } from "@/components/bank/page-container"
import { SectionTitle } from "@/components/bank/section-title"
import { StatusBadge } from "@/components/bank/status-badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { useBankSession } from "@/hooks/use-bank-session"
import { getApiErrorMessage } from "@/lib/api"
import { ACCOUNT_TYPES, CURRENCIES } from "@/lib/constants"
import { formatCpf, formatMoney } from "@/lib/formatters"
import { accountService } from "@/services/account-service"
import { clientService } from "@/services/client-service"
import { openAccountSchema } from "@/schemas/bank-schemas"
import type { ClienteResponse, ContaResponse } from "@/types/api"

type OpenAccountInput = z.input<typeof openAccountSchema>

export default function ProfilePage() {
  const router = useRouter()
  const { session, clearSession, saveSession } = useBankSession()
  const [client, setClient] = React.useState<ClienteResponse | null>(null)
  const [account, setAccount] = React.useState<ContaResponse | null>(null)
  const [isLoading, setIsLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  const form = useForm<OpenAccountInput>({
    resolver: formResolver(openAccountSchema),
    defaultValues: {
      clienteId: session?.clienteId ?? "",
      tipo: "CORRENTE",
      moeda: "BRL",
      saldoInicialEmCentavos: "",
      limiteChequeEspecialEmCentavos: "",
    },
  })

  const load = React.useCallback(async () => {
    if (!session) {
      return
    }

    setIsLoading(true)
    setError(null)

    try {
      const [nextClient, nextAccount] = await Promise.all([
        clientService.getById(session.clienteId),
        accountService.getById(session.contaId),
      ])
      setClient(nextClient)
      setAccount(nextAccount)
      form.setValue("clienteId", session.clienteId)
    } catch (err) {
      setError(getApiErrorMessage(err))
    } finally {
      setIsLoading(false)
    }
  }, [form, session])

  React.useEffect(() => {
    void load()
  }, [load])

  async function openAccount(values: OpenAccountInput) {
    const parsed = openAccountSchema.parse(values)
    setIsSubmitting(true)

    try {
      const nextAccount = await accountService.open(parsed)
      saveSession({
        clienteId: parsed.clienteId,
        contaId: nextAccount.id,
      })
      toast.success("Conta aberta e selecionada.")
      setAccount(nextAccount)
      form.reset({
        clienteId: parsed.clienteId,
        tipo: parsed.tipo,
        moeda: parsed.moeda,
        saldoInicialEmCentavos: "",
        limiteChequeEspecialEmCentavos: "",
      })
    } catch (err) {
      toast.error(getApiErrorMessage(err))
    } finally {
      setIsSubmitting(false)
    }
  }

  function logout() {
    clearSession()
    toast.success("Sessão encerrada.")
    router.replace("/login")
  }

  if (isLoading) {
    return <LoadingScreen />
  }

  if (error || !client || !account) {
    return (
      <ErrorState
        message={error ?? "Perfil indisponível."}
        onRetry={() => void load()}
      />
    )
  }

  return (
    <PageContainer
      title="Perfil"
      subtitle="Dados do cliente, sessão local e abertura de novas contas."
      actions={
        <Button type="button" variant="outline" onClick={logout}>
          <LogOut />
          Sair
        </Button>
      }
    >
      <div className="grid gap-5 lg:grid-cols-[0.9fr_1.1fr]">
        <section className="space-y-4">
          <Card className="p-4">
            <SectionTitle title="Cliente" />
            <div className="mt-2">
              <InfoRow label="Nome" value={client.nome} />
              <InfoRow label="CPF" value={formatCpf(client.cpf)} />
              <InfoRow label="ID" value={client.id} compact />
              <div className="flex items-center justify-between gap-4 border-b py-3 last:border-b-0">
                <span className="text-sm text-muted-foreground">Status</span>
                <StatusBadge status={client.status} />
              </div>
            </div>
          </Card>

          <Card className="p-4">
            <SectionTitle title="Conta selecionada" />
            <div className="mt-2">
              <InfoRow label="ID" value={account.id} compact />
              <InfoRow label="Tipo" value={account.tipo} />
              <InfoRow label="Moeda" value={account.moeda} />
              <InfoRow
                label="Saldo"
                value={formatMoney(account.saldoEmCentavos, account.moeda)}
              />
              <InfoRow
                label="Limite"
                value={formatMoney(
                  account.limiteChequeEspecialEmCentavos,
                  account.moeda
                )}
              />
            </div>
          </Card>
        </section>

        <Card className="p-4">
          <SectionTitle
            title="Abrir nova conta"
            description="Usa o endpoint `/contas`; ao criar, a sessão passa a apontar para a nova conta."
          />
          <form
            className="mt-4 grid gap-3 sm:grid-cols-2"
            onSubmit={form.handleSubmit(openAccount)}
          >
            <div className="sm:col-span-2">
              <FormInput
                label="Cliente"
                error={form.formState.errors.clienteId?.message}
                {...form.register("clienteId")}
              />
            </div>
            <FormSelect
              label="Tipo"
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
            <Button
              type="submit"
              className="sm:col-span-2"
              disabled={isSubmitting}
            >
              <Plus />
              {isSubmitting ? "Abrindo..." : "Abrir e selecionar"}
            </Button>
          </form>
        </Card>
      </div>
    </PageContainer>
  )
}
