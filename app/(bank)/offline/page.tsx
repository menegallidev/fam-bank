"use client"

import { formResolver } from "@/lib/form-resolver"
import { FolderClock, Search } from "lucide-react"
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
import { InfoRow } from "@/components/bank/info-row"
import { LoadingScreen } from "@/components/bank/loading-screen"
import { PageContainer } from "@/components/bank/page-container"
import { SectionTitle } from "@/components/bank/section-title"
import { StatusBadge } from "@/components/bank/status-badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { useBankSession } from "@/hooks/use-bank-session"
import { getApiErrorMessage } from "@/lib/api"
import { CURRENCIES } from "@/lib/constants"
import { formatDateTime, formatMoney, normalizeList } from "@/lib/formatters"
import { offlineService } from "@/services/offline-service"
import {
  offlinePixSchema,
  offlineTransferSchema,
  operationIdSchema,
} from "@/schemas/bank-schemas"
import type {
  OperacaoOfflineResponse,
  ProcessamentoOperacoesOfflineResponse,
} from "@/types/api"

type OfflinePixInput = z.input<typeof offlinePixSchema>
type OfflineTransferInput = z.input<typeof offlineTransferSchema>
type OperationIdInput = z.input<typeof operationIdSchema>

export default function OfflinePage() {
  const { session } = useBankSession()
  const [operations, setOperations] = React.useState<OperacaoOfflineResponse[]>(
    []
  )
  const [lookupOperation, setLookupOperation] =
    React.useState<OperacaoOfflineResponse | null>(null)
  const [processing, setProcessing] =
    React.useState<ProcessamentoOperacoesOfflineResponse | null>(null)
  const [includeFailures, setIncludeFailures] = React.useState(false)
  const [isLoading, setIsLoading] = React.useState(true)
  const [submitting, setSubmitting] = React.useState<string | null>(null)

  const pixForm = useForm<OfflinePixInput>({
    resolver: formResolver(offlinePixSchema),
    defaultValues: {
      contaOrigemId: session?.contaId ?? "",
      chaveDestino: "",
      valorEmCentavos: "",
      moeda: "BRL",
      descricao: "",
    },
  })
  const transferForm = useForm<OfflineTransferInput>({
    resolver: formResolver(offlineTransferSchema),
    defaultValues: {
      contaOrigemId: session?.contaId ?? "",
      contaDestinoId: "",
      valorEmCentavos: "",
      moeda: "BRL",
      descricao: "",
    },
  })
  const lookupForm = useForm<OperationIdInput>({
    resolver: formResolver(operationIdSchema),
    defaultValues: { id: "" },
  })

  const load = React.useCallback(async () => {
    if (!session) {
      return
    }

    setIsLoading(true)

    try {
      const result = await offlineService.listByAccount(session.contaId)
      setOperations(normalizeList(result))
      pixForm.setValue("contaOrigemId", session.contaId)
      transferForm.setValue("contaOrigemId", session.contaId)
    } catch {
      setOperations([])
    } finally {
      setIsLoading(false)
    }
  }, [pixForm, session, transferForm])

  React.useEffect(() => {
    void load()
  }, [load])

  async function enqueuePix(values: OfflinePixInput) {
    const parsed = offlinePixSchema.parse(values)
    setSubmitting("pix")

    try {
      await offlineService.enqueuePixByKey(parsed)
      toast.success("Pix offline enfileirado.")
      pixForm.reset({
        contaOrigemId: session?.contaId ?? "",
        chaveDestino: "",
        valorEmCentavos: "",
        moeda: parsed.moeda,
        descricao: "",
      })
      await load()
    } catch (err) {
      toast.error(getApiErrorMessage(err))
    } finally {
      setSubmitting(null)
    }
  }

  async function enqueueTransfer(values: OfflineTransferInput) {
    const parsed = offlineTransferSchema.parse(values)
    setSubmitting("transfer")

    try {
      await offlineService.enqueueTransfer(parsed)
      toast.success("Transferência offline enfileirada.")
      transferForm.reset({
        contaOrigemId: session?.contaId ?? "",
        contaDestinoId: "",
        valorEmCentavos: "",
        moeda: parsed.moeda,
        descricao: "",
      })
      await load()
    } catch (err) {
      toast.error(getApiErrorMessage(err))
    } finally {
      setSubmitting(null)
    }
  }

  async function lookup(values: OperationIdInput) {
    const parsed = operationIdSchema.parse(values)
    setSubmitting("lookup")

    try {
      const result = await offlineService.getById(parsed.id)
      setLookupOperation(result)
      toast.success("Operação encontrada.")
    } catch (err) {
      setLookupOperation(null)
      toast.error(getApiErrorMessage(err))
    } finally {
      setSubmitting(null)
    }
  }

  async function cancel(id: string) {
    setSubmitting(id)

    try {
      await offlineService.cancel(id)
      toast.success("Operação cancelada.")
      await load()
    } catch (err) {
      toast.error(getApiErrorMessage(err))
    } finally {
      setSubmitting(null)
    }
  }

  async function processQueue() {
    setSubmitting("process")

    try {
      const result = await offlineService.process(includeFailures)
      setProcessing(result)
      toast.success("Fila processada.")
      await load()
    } catch (err) {
      toast.error(getApiErrorMessage(err))
    } finally {
      setSubmitting(null)
    }
  }

  if (isLoading) {
    return <LoadingScreen />
  }

  return (
    <PageContainer
      title="Modo offline"
      subtitle="Fila de operações offline, processamento, busca e cancelamento."
      actions={
        <Button
          type="button"
          variant="outline"
          onClick={() => void processQueue()}
          disabled={submitting === "process"}
        >
          Processar fila
        </Button>
      }
    >
      <div className="grid gap-5 xl:grid-cols-[1fr_0.9fr]">
        <section className="space-y-4">
          <Card className="p-4">
            <div className="flex items-start justify-between gap-3">
              <SectionTitle title="Operações da conta" />
              <label className="flex items-center gap-2 text-sm text-muted-foreground">
                <input
                  type="checkbox"
                  checked={includeFailures}
                  onChange={(event) => setIncludeFailures(event.target.checked)}
                />
                Reprocessar falhas
              </label>
            </div>
            <div className="mt-4 space-y-3">
              {operations.length === 0 ? (
                <EmptyState
                  icon={FolderClock}
                  title="Fila vazia"
                  description="Operações enfileiradas aparecem aqui."
                />
              ) : (
                operations.map((operation) => (
                  <div key={operation.id} className="rounded-lg border p-3">
                    <div className="mb-2 flex items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold">{operation.tipo}</p>
                        <p className="text-sm text-muted-foreground">
                          {formatMoney(
                            operation.valorEmCentavos,
                            operation.moeda
                          )}
                        </p>
                      </div>
                      <StatusBadge status={operation.status} />
                    </div>
                    <InfoRow label="ID" value={operation.id} compact />
                    <InfoRow
                      label="Criado em"
                      value={formatDateTime(operation.criadoEm)}
                    />
                    <InfoRow label="Tentativas" value={operation.tentativas} />
                    {operation.ultimoErro ? (
                      <p className="mt-2 text-sm text-destructive">
                        {operation.ultimoErro}
                      </p>
                    ) : null}
                    <Button
                      type="button"
                      variant="outline"
                      className="mt-3 w-full"
                      onClick={() => void cancel(operation.id)}
                      disabled={submitting === operation.id}
                    >
                      Cancelar operação
                    </Button>
                  </div>
                ))
              )}
            </div>
          </Card>

          {processing ? (
            <Card className="p-4">
              <SectionTitle title="Resultado do processamento" />
              <InfoRow label="Total" value={processing.totalProcessadas} />
              <InfoRow label="Efetivadas" value={processing.efetivadas} />
              <InfoRow label="Falharam" value={processing.falharam} />
            </Card>
          ) : null}
        </section>

        <section className="space-y-4">
          <Card className="p-4">
            <SectionTitle title="Enfileirar Pix por chave" />
            <form
              className="mt-4 space-y-3"
              onSubmit={pixForm.handleSubmit(enqueuePix)}
            >
              <FormInput
                label="Conta origem"
                error={pixForm.formState.errors.contaOrigemId?.message}
                {...pixForm.register("contaOrigemId")}
              />
              <FormInput
                label="Chave destino"
                error={pixForm.formState.errors.chaveDestino?.message}
                {...pixForm.register("chaveDestino")}
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <MoneyInput
                  label="Valor"
                  error={pixForm.formState.errors.valorEmCentavos?.message}
                  {...pixForm.register("valorEmCentavos")}
                />
                <FormSelect
                  label="Moeda"
                  error={pixForm.formState.errors.moeda?.message}
                  {...pixForm.register("moeda")}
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
                error={pixForm.formState.errors.descricao?.message}
                {...pixForm.register("descricao")}
              />
              <Button
                type="submit"
                className="w-full"
                disabled={submitting === "pix"}
              >
                Enfileirar Pix
              </Button>
            </form>
          </Card>

          <Card className="p-4">
            <SectionTitle title="Enfileirar transferência" />
            <form
              className="mt-4 space-y-3"
              onSubmit={transferForm.handleSubmit(enqueueTransfer)}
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
              <FormTextarea
                label="Descrição"
                error={transferForm.formState.errors.descricao?.message}
                {...transferForm.register("descricao")}
              />
              <Button
                type="submit"
                variant="outline"
                className="w-full"
                disabled={submitting === "transfer"}
              >
                Enfileirar transferência
              </Button>
            </form>
          </Card>

          <Card className="p-4">
            <SectionTitle title="Buscar operação" />
            <form
              className="mt-4 space-y-3"
              onSubmit={lookupForm.handleSubmit(lookup)}
            >
              <FormInput
                label="ID da operação"
                error={lookupForm.formState.errors.id?.message}
                {...lookupForm.register("id")}
              />
              <Button type="submit" variant="outline" className="w-full">
                <Search />
                Buscar
              </Button>
            </form>
            {lookupOperation ? (
              <div className="mt-4 rounded-lg border p-3">
                <InfoRow label="Tipo" value={lookupOperation.tipo} />
                <InfoRow label="Status" value={lookupOperation.status} />
                <InfoRow
                  label="Valor"
                  value={formatMoney(
                    lookupOperation.valorEmCentavos,
                    lookupOperation.moeda
                  )}
                />
              </div>
            ) : null}
          </Card>
        </section>
      </div>
    </PageContainer>
  )
}
