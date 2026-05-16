"use client"

import { formResolver } from "@/lib/form-resolver"
import { Clock3, Send } from "lucide-react"
import * as React from "react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import type { z } from "zod"

import { EmptyState } from "@/components/bank/empty-state"
import {
  FormInput,
  FormSelect,
  FormTextarea,
  MoneyInput,
} from "@/components/bank/form-field"
import { PageContainer } from "@/components/bank/page-container"
import { SectionTitle } from "@/components/bank/section-title"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { useBankSession } from "@/hooks/use-bank-session"
import { getApiErrorMessage } from "@/lib/api"
import { CURRENCIES } from "@/lib/constants"
import { formatDateTime, formatMoney } from "@/lib/formatters"
import { offlineService } from "@/services/offline-service"
import { transferService } from "@/services/transfer-service"
import { offlineTransferSchema, transferSchema } from "@/schemas/bank-schemas"
import type { OperacaoOfflineResponse, SaldoResponse } from "@/types/api"

type TransferInput = z.input<typeof transferSchema>
type OfflineTransferInput = z.input<typeof offlineTransferSchema>

export default function TransfersPage() {
  const { session } = useBankSession()
  const [isSubmitting, setIsSubmitting] = React.useState<string | null>(null)
  const [lastBalance, setLastBalance] = React.useState<SaldoResponse | null>(
    null
  )
  const [offlineOperation, setOfflineOperation] =
    React.useState<OperacaoOfflineResponse | null>(null)

  const transferForm = useForm<TransferInput>({
    resolver: formResolver(transferSchema),
    defaultValues: {
      contaOrigemId: session?.contaId ?? "",
      contaDestinoId: "",
      valorEmCentavos: "",
      moeda: "BRL",
    },
  })
  const offlineForm = useForm<OfflineTransferInput>({
    resolver: formResolver(offlineTransferSchema),
    defaultValues: {
      contaOrigemId: session?.contaId ?? "",
      contaDestinoId: "",
      valorEmCentavos: "",
      moeda: "BRL",
      descricao: "",
    },
  })

  React.useEffect(() => {
    if (session?.contaId) {
      transferForm.setValue("contaOrigemId", session.contaId)
      offlineForm.setValue("contaOrigemId", session.contaId)
    }
  }, [offlineForm, session, transferForm])

  async function transfer(values: TransferInput) {
    const parsed = transferSchema.parse(values)
    setIsSubmitting("transfer")

    try {
      const result = await transferService.transfer(parsed)
      setLastBalance(result)
      toast.success("Transferência realizada.")
      transferForm.reset({
        contaOrigemId: session?.contaId ?? "",
        contaDestinoId: "",
        valorEmCentavos: "",
        moeda: parsed.moeda,
      })
    } catch (err) {
      toast.error(getApiErrorMessage(err))
    } finally {
      setIsSubmitting(null)
    }
  }

  async function enqueue(values: OfflineTransferInput) {
    const parsed = offlineTransferSchema.parse(values)
    setIsSubmitting("offline")

    try {
      const result = await offlineService.enqueueTransfer(parsed)
      setOfflineOperation(result)
      toast.success("Transferência adicionada à fila offline.")
      offlineForm.reset({
        contaOrigemId: session?.contaId ?? "",
        contaDestinoId: "",
        valorEmCentavos: "",
        moeda: parsed.moeda,
        descricao: "",
      })
    } catch (err) {
      toast.error(getApiErrorMessage(err))
    } finally {
      setIsSubmitting(null)
    }
  }

  return (
    <PageContainer
      title="Transferências"
      subtitle="Envie valores entre contas ou enfileire uma operação para processamento offline."
    >
      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="p-4">
          <SectionTitle title="Transferir agora" />
          <form
            className="mt-4 space-y-3"
            onSubmit={transferForm.handleSubmit(transfer)}
          >
            <FormInput
              label="Conta origem"
              error={transferForm.formState.errors.contaOrigemId?.message}
              {...transferForm.register("contaOrigemId")}
            />
            <FormInput
              label="Conta destino"
              error={transferForm.formState.errors.contaDestinoId?.message}
              {...transferForm.register("contaDestinoId")}
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <MoneyInput
                label="Valor"
                error={transferForm.formState.errors.valorEmCentavos?.message}
                {...transferForm.register("valorEmCentavos")}
              />
              <FormSelect
                label="Moeda"
                error={transferForm.formState.errors.moeda?.message}
                {...transferForm.register("moeda")}
              >
                {CURRENCIES.map((currency) => (
                  <option key={currency} value={currency}>
                    {currency}
                  </option>
                ))}
              </FormSelect>
            </div>
            <Button
              type="submit"
              className="w-full"
              disabled={isSubmitting === "transfer"}
            >
              <Send />
              {isSubmitting === "transfer" ? "Transferindo..." : "Transferir"}
            </Button>
          </form>
          {lastBalance ? (
            <div className="mt-4 rounded-lg border bg-muted/40 p-3 text-sm">
              Saldo após transferência:{" "}
              <strong>
                {formatMoney(
                  lastBalance.saldoAtualEmCentavos,
                  lastBalance.moeda
                )}
              </strong>
            </div>
          ) : null}
        </Card>

        <Card className="p-4">
          <SectionTitle
            title="Transferência offline"
            description="Usa `/offline/operacoes/transferencias` para guardar a intenção na fila."
          />
          <form
            className="mt-4 space-y-3"
            onSubmit={offlineForm.handleSubmit(enqueue)}
          >
            <FormInput
              label="Conta origem"
              error={offlineForm.formState.errors.contaOrigemId?.message}
              {...offlineForm.register("contaOrigemId")}
            />
            <FormInput
              label="Conta destino"
              error={offlineForm.formState.errors.contaDestinoId?.message}
              {...offlineForm.register("contaDestinoId")}
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <MoneyInput
                label="Valor"
                error={offlineForm.formState.errors.valorEmCentavos?.message}
                {...offlineForm.register("valorEmCentavos")}
              />
              <FormSelect
                label="Moeda"
                error={offlineForm.formState.errors.moeda?.message}
                {...offlineForm.register("moeda")}
              >
                {CURRENCIES.map((currency) => (
                  <option key={currency} value={currency}>
                    {currency}
                  </option>
                ))}
              </FormSelect>
            </div>
            <FormTextarea
              label="Descrição"
              error={offlineForm.formState.errors.descricao?.message}
              {...offlineForm.register("descricao")}
            />
            <Button
              type="submit"
              variant="outline"
              className="w-full"
              disabled={isSubmitting === "offline"}
            >
              <Clock3 />
              {isSubmitting === "offline" ? "Enfileirando..." : "Enfileirar"}
            </Button>
          </form>
          {offlineOperation ? (
            <div className="mt-4 rounded-lg border bg-muted/40 p-3 text-sm">
              Operação {offlineOperation.status} criada em{" "}
              {formatDateTime(offlineOperation.criadoEm)}.
            </div>
          ) : (
            <div className="mt-4">
              <EmptyState
                icon={Clock3}
                title="Nenhuma operação criada nesta tela"
                description="A fila completa fica em Offline."
              />
            </div>
          )}
        </Card>
      </div>
    </PageContainer>
  )
}
