"use client"

import { formResolver } from "@/lib/form-resolver"
import { ShieldQuestion } from "lucide-react"
import * as React from "react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"

import { EmptyState } from "@/components/bank/empty-state"
import { ErrorState } from "@/components/bank/error-state"
import { FormInput, FormTextarea } from "@/components/bank/form-field"
import { InfoRow } from "@/components/bank/info-row"
import { LoadingScreen } from "@/components/bank/loading-screen"
import { PageContainer } from "@/components/bank/page-container"
import { SectionTitle } from "@/components/bank/section-title"
import { StatusBadge } from "@/components/bank/status-badge"
import { TransactionList } from "@/components/bank/transaction-list"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { useBankSession } from "@/hooks/use-bank-session"
import { getApiErrorMessage } from "@/lib/api"
import { formatDateTime, formatMoney, normalizeList } from "@/lib/formatters"
import { accountService } from "@/services/account-service"
import { disputeService } from "@/services/dispute-service"
import {
  disputeCancelSchema,
  disputeDecisionSchema,
  disputeOpenSchema,
  statementFilterSchema,
  uuidSchema,
} from "@/schemas/bank-schemas"
import type { ContestacaoResponse, ExtratoResponse } from "@/types/api"

const transactionLookupSchema = z.object({
  transacaoId: uuidSchema,
})

type StatementFilterInput = z.input<typeof statementFilterSchema>
type DisputeOpenInput = z.input<typeof disputeOpenSchema>
type DisputeDecisionInput = z.input<typeof disputeDecisionSchema>
type DisputeCancelInput = z.input<typeof disputeCancelSchema>
type TransactionLookupInput = z.input<typeof transactionLookupSchema>

export default function TransactionsPage() {
  const { session } = useBankSession()
  const [statement, setStatement] = React.useState<ExtratoResponse | null>(null)
  const [disputes, setDisputes] = React.useState<ContestacaoResponse[]>([])
  const [lookupDisputes, setLookupDisputes] = React.useState<
    ContestacaoResponse[] | null
  >(null)
  const [error, setError] = React.useState<string | null>(null)
  const [isLoading, setIsLoading] = React.useState(true)
  const [submitting, setSubmitting] = React.useState<string | null>(null)

  const filterForm = useForm<StatementFilterInput>({
    resolver: formResolver(statementFilterSchema),
    defaultValues: { inicio: "", fim: "" },
  })
  const openForm = useForm<DisputeOpenInput>({
    resolver: formResolver(disputeOpenSchema),
    defaultValues: {
      transacaoId: "",
      solicitanteClienteId: session?.clienteId ?? "",
      motivo: "",
      detalhes: "",
    },
  })
  const decisionForm = useForm<DisputeDecisionInput>({
    resolver: formResolver(disputeDecisionSchema),
    defaultValues: { contestacaoId: "", analistaId: "", parecer: "" },
  })
  const cancelForm = useForm<DisputeCancelInput>({
    resolver: formResolver(disputeCancelSchema),
    defaultValues: {
      contestacaoId: "",
      solicitanteClienteId: session?.clienteId ?? "",
      motivo: "",
    },
  })
  const lookupForm = useForm<TransactionLookupInput>({
    resolver: formResolver(transactionLookupSchema),
    defaultValues: { transacaoId: "" },
  })

  const load = React.useCallback(
    async (filters?: StatementFilterInput) => {
      if (!session) {
        return
      }

      setIsLoading(true)
      setError(null)

      try {
        const [nextStatement, nextDisputes] = await Promise.all([
          accountService.getStatement(session.contaId, filters),
          disputeService.listByAccount(session.contaId).catch(() => null),
        ])

        setStatement(nextStatement)
        setDisputes(normalizeList(nextDisputes))
        openForm.setValue("solicitanteClienteId", session.clienteId)
        cancelForm.setValue("solicitanteClienteId", session.clienteId)
      } catch (err) {
        setError(getApiErrorMessage(err))
      } finally {
        setIsLoading(false)
      }
    },
    [cancelForm, openForm, session]
  )

  React.useEffect(() => {
    void load()
  }, [load])

  async function openDispute(values: DisputeOpenInput) {
    const parsed = disputeOpenSchema.parse(values)
    setSubmitting("open")

    try {
      await disputeService.open(parsed)
      toast.success("Contestação aberta.")
      openForm.reset({
        transacaoId: "",
        solicitanteClienteId: session?.clienteId ?? "",
        motivo: "",
        detalhes: "",
      })
      await load(filterForm.getValues())
    } catch (err) {
      toast.error(getApiErrorMessage(err))
    } finally {
      setSubmitting(null)
    }
  }

  async function decideDispute(
    values: DisputeDecisionInput,
    action: "approve" | "reject"
  ) {
    const parsed = disputeDecisionSchema.parse(values)
    setSubmitting(action)

    try {
      if (action === "approve") {
        await disputeService.approve(parsed.contestacaoId, {
          analistaId: parsed.analistaId,
          parecer: parsed.parecer,
        })
      } else {
        await disputeService.reject(parsed.contestacaoId, {
          analistaId: parsed.analistaId,
          parecer: parsed.parecer,
        })
      }

      toast.success(
        action === "approve"
          ? "Contestação deferida."
          : "Contestação indeferida."
      )
      decisionForm.reset({ contestacaoId: "", analistaId: "", parecer: "" })
      await load(filterForm.getValues())
    } catch (err) {
      toast.error(getApiErrorMessage(err))
    } finally {
      setSubmitting(null)
    }
  }

  async function cancelDispute(values: DisputeCancelInput) {
    const parsed = disputeCancelSchema.parse(values)
    setSubmitting("cancel")

    try {
      await disputeService.cancel(parsed.contestacaoId, {
        solicitanteClienteId: parsed.solicitanteClienteId,
        motivo: parsed.motivo,
      })
      toast.success("Contestação cancelada.")
      cancelForm.reset({
        contestacaoId: "",
        solicitanteClienteId: session?.clienteId ?? "",
        motivo: "",
      })
      await load(filterForm.getValues())
    } catch (err) {
      toast.error(getApiErrorMessage(err))
    } finally {
      setSubmitting(null)
    }
  }

  async function lookupByTransaction(values: TransactionLookupInput) {
    const parsed = transactionLookupSchema.parse(values)
    setSubmitting("lookup")

    try {
      const result = await disputeService.listByTransaction(parsed.transacaoId)
      setLookupDisputes(normalizeList(result))
      toast.success("Busca concluída.")
    } catch (err) {
      toast.error(getApiErrorMessage(err))
    } finally {
      setSubmitting(null)
    }
  }

  if (isLoading) {
    return <LoadingScreen />
  }

  if (error || !statement) {
    return (
      <ErrorState
        message={error ?? "Extrato indisponível."}
        onRetry={() => void load()}
      />
    )
  }

  return (
    <PageContainer
      title="Extrato e contestações"
      subtitle="Movimentações da conta e fluxo completo de contestação do Swagger."
    >
      <div className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
        <section className="space-y-4">
          <Card className="p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <SectionTitle
                title="Extrato"
                description={`Saldo atual: ${formatMoney(
                  statement.saldoAtualEmCentavos,
                  statement.moeda
                )}`}
              />
              <form
                className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]"
                onSubmit={filterForm.handleSubmit(
                  (values) => void load(values)
                )}
              >
                <FormInput
                  label="Início"
                  type="date"
                  {...filterForm.register("inicio")}
                />
                <FormInput
                  label="Fim"
                  type="date"
                  {...filterForm.register("fim")}
                />
                <Button type="submit" className="self-end">
                  Filtrar
                </Button>
              </form>
            </div>
            <div className="mt-4">
              <TransactionList transactions={statement.transacoes} />
            </div>
          </Card>

          <Card className="p-4">
            <SectionTitle title="Contestações da conta" />
            <div className="mt-4 space-y-3">
              {disputes.length === 0 ? (
                <EmptyState
                  icon={ShieldQuestion}
                  title="Sem contestações"
                  description="Abra uma contestação usando o ID de uma transação do extrato."
                />
              ) : (
                disputes.map((dispute) => (
                  <div key={dispute.id} className="rounded-lg border p-3">
                    <div className="mb-2 flex items-start justify-between gap-3">
                      <div>
                        <p className="font-medium">{dispute.motivo}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatDateTime(dispute.criadoEm)}
                        </p>
                      </div>
                      <StatusBadge status={dispute.status} />
                    </div>
                    <InfoRow label="ID" value={dispute.id} compact />
                    <InfoRow
                      label="Transação"
                      value={dispute.transacaoId}
                      compact
                    />
                    <InfoRow
                      label="Valor"
                      value={formatMoney(
                        dispute.valorEmCentavos,
                        dispute.moeda
                      )}
                    />
                  </div>
                ))
              )}
            </div>
          </Card>
        </section>

        <section className="space-y-4">
          <Card className="p-4">
            <SectionTitle title="Abrir contestação" />
            <form
              className="mt-4 space-y-3"
              onSubmit={openForm.handleSubmit(openDispute)}
            >
              <FormInput
                label="ID da transação"
                error={openForm.formState.errors.transacaoId?.message}
                {...openForm.register("transacaoId")}
              />
              <FormInput
                label="ID do solicitante"
                error={openForm.formState.errors.solicitanteClienteId?.message}
                {...openForm.register("solicitanteClienteId")}
              />
              <FormInput
                label="Motivo"
                error={openForm.formState.errors.motivo?.message}
                {...openForm.register("motivo")}
              />
              <FormTextarea
                label="Detalhes"
                error={openForm.formState.errors.detalhes?.message}
                {...openForm.register("detalhes")}
              />
              <Button
                type="submit"
                className="w-full"
                disabled={submitting === "open"}
              >
                {submitting === "open" ? "Abrindo..." : "Abrir contestação"}
              </Button>
            </form>
          </Card>

          <Card className="p-4">
            <SectionTitle title="Analisar contestação" />
            <form className="mt-4 space-y-3">
              <FormInput
                label="ID da contestação"
                error={decisionForm.formState.errors.contestacaoId?.message}
                {...decisionForm.register("contestacaoId")}
              />
              <FormInput
                label="ID do analista"
                error={decisionForm.formState.errors.analistaId?.message}
                {...decisionForm.register("analistaId")}
              />
              <FormTextarea
                label="Parecer"
                error={decisionForm.formState.errors.parecer?.message}
                {...decisionForm.register("parecer")}
              />
              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  onClick={decisionForm.handleSubmit((values) =>
                    decideDispute(values, "approve")
                  )}
                  disabled={submitting === "approve"}
                >
                  Deferir
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={decisionForm.handleSubmit((values) =>
                    decideDispute(values, "reject")
                  )}
                  disabled={submitting === "reject"}
                >
                  Indeferir
                </Button>
              </div>
            </form>
          </Card>

          <Card className="p-4">
            <SectionTitle title="Cancelar contestação" />
            <form
              className="mt-4 space-y-3"
              onSubmit={cancelForm.handleSubmit(cancelDispute)}
            >
              <FormInput
                label="ID da contestação"
                error={cancelForm.formState.errors.contestacaoId?.message}
                {...cancelForm.register("contestacaoId")}
              />
              <FormInput
                label="ID do solicitante"
                error={
                  cancelForm.formState.errors.solicitanteClienteId?.message
                }
                {...cancelForm.register("solicitanteClienteId")}
              />
              <FormInput
                label="Motivo"
                error={cancelForm.formState.errors.motivo?.message}
                {...cancelForm.register("motivo")}
              />
              <Button
                type="submit"
                variant="outline"
                className="w-full"
                disabled={submitting === "cancel"}
              >
                Cancelar contestação
              </Button>
            </form>
          </Card>

          <Card className="p-4">
            <SectionTitle title="Buscar por transação" />
            <form
              className="mt-4 space-y-3"
              onSubmit={lookupForm.handleSubmit(lookupByTransaction)}
            >
              <FormInput
                label="ID da transação"
                error={lookupForm.formState.errors.transacaoId?.message}
                {...lookupForm.register("transacaoId")}
              />
              <Button type="submit" variant="outline" className="w-full">
                Buscar
              </Button>
            </form>
            {lookupDisputes ? (
              <div className="mt-4 space-y-2">
                {lookupDisputes.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Nenhuma contestação encontrada.
                  </p>
                ) : (
                  lookupDisputes.map((dispute) => (
                    <div
                      key={dispute.id}
                      className="rounded-lg border p-3 text-sm"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span>{dispute.motivo}</span>
                        <StatusBadge status={dispute.status} />
                      </div>
                    </div>
                  ))
                )}
              </div>
            ) : null}
          </Card>
        </section>
      </div>
    </PageContainer>
  )
}
