"use client"

import { formResolver } from "@/lib/form-resolver"
import { Calculator, Search } from "lucide-react"
import * as React from "react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"

import { EmptyState } from "@/components/bank/empty-state"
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
import { CURRENCIES } from "@/lib/constants"
import { formatDate, formatMoney, normalizeList } from "@/lib/formatters"
import { loanService } from "@/services/loan-service"
import { loanSchema, uuidSchema } from "@/schemas/bank-schemas"
import type {
  EmprestimoResponse,
  ProcessamentoEmprestimoResponse,
  SimulacaoEmprestimoResponse,
} from "@/types/api"

const loanLookupSchema = z.object({
  emprestimoId: uuidSchema,
})

type LoanInput = z.input<typeof loanSchema>
type LoanLookupInput = z.input<typeof loanLookupSchema>

function formatBasisPoints(value?: number) {
  return `${((value ?? 0) / 100).toFixed(2).replace(".", ",")}%`
}

export default function LoansPage() {
  const { session } = useBankSession()
  const [loans, setLoans] = React.useState<EmprestimoResponse[]>([])
  const [simulation, setSimulation] =
    React.useState<SimulacaoEmprestimoResponse | null>(null)
  const [lookupLoan, setLookupLoan] = React.useState<EmprestimoResponse | null>(
    null
  )
  const [processing, setProcessing] =
    React.useState<ProcessamentoEmprestimoResponse | null>(null)
  const [isLoading, setIsLoading] = React.useState(true)
  const [submitting, setSubmitting] = React.useState<string | null>(null)

  const loanForm = useForm<LoanInput>({
    resolver: formResolver(loanSchema),
    defaultValues: {
      contaId: session?.contaId ?? "",
      valorSolicitadoEmCentavos: "",
      quantidadeParcelas: 12,
      moeda: "BRL",
    },
  })
  const lookupForm = useForm<LoanLookupInput>({
    resolver: formResolver(loanLookupSchema),
    defaultValues: { emprestimoId: "" },
  })

  const load = React.useCallback(async () => {
    if (!session) {
      return
    }

    setIsLoading(true)

    try {
      const result = await loanService.listByAccount(session.contaId)
      setLoans(normalizeList(result))
      loanForm.setValue("contaId", session.contaId)
    } catch {
      setLoans([])
    } finally {
      setIsLoading(false)
    }
  }, [loanForm, session])

  React.useEffect(() => {
    void load()
  }, [load])

  async function simulate(values: LoanInput) {
    const parsed = loanSchema.parse(values)
    setSubmitting("simulate")

    try {
      const result = await loanService.simulate(parsed)
      setSimulation(result)
      toast.success("Simulação concluída.")
    } catch (err) {
      toast.error(getApiErrorMessage(err))
    } finally {
      setSubmitting(null)
    }
  }

  async function hire() {
    const parsed = loanSchema.parse(loanForm.getValues())
    setSubmitting("hire")

    try {
      await loanService.hire(parsed)
      toast.success("Empréstimo contratado.")
      await load()
    } catch (err) {
      toast.error(getApiErrorMessage(err))
    } finally {
      setSubmitting(null)
    }
  }

  async function lookup(values: LoanLookupInput) {
    const parsed = loanLookupSchema.parse(values)
    setSubmitting("lookup")

    try {
      const result = await loanService.getById(parsed.emprestimoId)
      setLookupLoan(result)
      toast.success("Empréstimo encontrado.")
    } catch (err) {
      setLookupLoan(null)
      toast.error(getApiErrorMessage(err))
    } finally {
      setSubmitting(null)
    }
  }

  async function processInstallments() {
    setSubmitting("process")

    try {
      const result = await loanService.processInstallments()
      setProcessing(result)
      toast.success("Parcelas processadas.")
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
      title="Empréstimos"
      subtitle="Simule, contrate, consulte contratos e processe parcelas pendentes."
      actions={
        <Button
          type="button"
          variant="outline"
          onClick={() => void processInstallments()}
          disabled={submitting === "process"}
        >
          Processar parcelas
        </Button>
      }
    >
      <div className="grid gap-5 xl:grid-cols-[0.9fr_1.1fr]">
        <section className="space-y-4">
          <Card className="p-4">
            <SectionTitle title="Simular crédito" />
            <form
              className="mt-4 space-y-3"
              onSubmit={loanForm.handleSubmit(simulate)}
            >
              <FormInput
                label="Conta"
                error={loanForm.formState.errors.contaId?.message}
                {...loanForm.register("contaId")}
              />
              <div className="grid gap-3 sm:grid-cols-3">
                <MoneyInput
                  label="Valor"
                  error={
                    loanForm.formState.errors.valorSolicitadoEmCentavos?.message
                  }
                  {...loanForm.register("valorSolicitadoEmCentavos")}
                />
                <FormInput
                  label="Parcelas"
                  type="number"
                  error={loanForm.formState.errors.quantidadeParcelas?.message}
                  {...loanForm.register("quantidadeParcelas")}
                />
                <FormSelect
                  label="Moeda"
                  error={loanForm.formState.errors.moeda?.message}
                  {...loanForm.register("moeda")}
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
                disabled={submitting === "simulate"}
              >
                <Calculator />
                Simular
              </Button>
            </form>
          </Card>

          {simulation ? (
            <Card className="p-4">
              <div className="mb-3 flex items-center justify-between gap-3">
                <SectionTitle title="Resultado da simulação" />
                <StatusBadge
                  status={simulation.aprovado ? "APROVADO" : "NEGADO"}
                />
              </div>
              <InfoRow
                label="Valor solicitado"
                value={formatMoney(
                  simulation.valorSolicitadoEmCentavos,
                  simulation.moeda
                )}
              />
              <InfoRow
                label="Parcela"
                value={formatMoney(
                  simulation.valorParcelaEmCentavos,
                  simulation.moeda
                )}
              />
              <InfoRow
                label="Total"
                value={formatMoney(
                  simulation.valorTotalEmCentavos,
                  simulation.moeda
                )}
              />
              <InfoRow
                label="Juros mensal"
                value={formatBasisPoints(
                  simulation.taxaJurosMensalEmBasisPoints
                )}
              />
              <InfoRow label="Score" value={simulation.scoreInterno} />
              <InfoRow label="Risco" value={simulation.classeRisco} />
              {simulation.motivoNegativa ? (
                <p className="mt-3 text-sm text-muted-foreground">
                  {simulation.motivoNegativa}
                </p>
              ) : null}
              <Button
                type="button"
                className="mt-4 w-full"
                onClick={() => void hire()}
                disabled={!simulation.aprovado || submitting === "hire"}
              >
                Contratar empréstimo
              </Button>
            </Card>
          ) : null}

          {processing ? (
            <Card className="p-4">
              <SectionTitle title="Processamento" />
              <InfoRow
                label="Contratos analisados"
                value={processing.contratosAnalisados}
              />
              <InfoRow
                label="Parcelas pagas"
                value={processing.parcelasPagas}
              />
              <InfoRow
                label="Inadimplentes"
                value={processing.marcadosInadimplentes}
              />
              <InfoRow label="Falhas" value={processing.falhasInesperadas} />
            </Card>
          ) : null}
        </section>

        <section className="space-y-4">
          <SectionTitle title="Contratos da conta" />
          {loans.length === 0 ? (
            <EmptyState
              icon={Calculator}
              title="Nenhum empréstimo contratado"
              description="Simule uma proposta para ver taxas, parcela e limite."
            />
          ) : (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
              {loans.map((loan) => (
                <Card key={loan.id} className="p-4">
                  <div className="mb-3 flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold">
                        {formatMoney(loan.valorPrincipalEmCentavos, loan.moeda)}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {loan.parcelasPagas}/{loan.quantidadeParcelas} parcelas
                      </p>
                    </div>
                    <StatusBadge status={loan.status} />
                  </div>
                  <InfoRow label="ID" value={loan.id} compact />
                  <InfoRow
                    label="Parcela"
                    value={formatMoney(loan.valorParcelaEmCentavos, loan.moeda)}
                  />
                  <InfoRow
                    label="Próximo vencimento"
                    value={formatDate(loan.proximoVencimento)}
                  />
                </Card>
              ))}
            </div>
          )}

          <Card className="p-4">
            <SectionTitle title="Buscar contrato" />
            <form
              className="mt-4 space-y-3"
              onSubmit={lookupForm.handleSubmit(lookup)}
            >
              <FormInput
                label="ID do empréstimo"
                error={lookupForm.formState.errors.emprestimoId?.message}
                {...lookupForm.register("emprestimoId")}
              />
              <Button type="submit" variant="outline" className="w-full">
                <Search />
                Buscar
              </Button>
            </form>
            {lookupLoan ? (
              <div className="mt-4 rounded-lg border p-3">
                <InfoRow
                  label="Valor total"
                  value={formatMoney(
                    lookupLoan.valorTotalEmCentavos,
                    lookupLoan.moeda
                  )}
                />
                <InfoRow
                  label="CET mensal"
                  value={formatBasisPoints(lookupLoan.cetMensalEmBasisPoints)}
                />
                <InfoRow label="Status" value={lookupLoan.status} />
              </div>
            ) : null}
          </Card>
        </section>
      </div>
    </PageContainer>
  )
}
