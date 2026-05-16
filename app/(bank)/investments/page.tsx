"use client"

import { formResolver } from "@/lib/form-resolver"
import { PiggyBank } from "lucide-react"
import * as React from "react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import type { z } from "zod"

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
import { formatDateTime, formatMoney, normalizeList } from "@/lib/formatters"
import { investmentService } from "@/services/investment-service"
import { investmentSchema } from "@/schemas/bank-schemas"
import type {
  InvestimentoAutomaticoResponse,
  ProcessamentoInvestimentoAutomaticoResponse,
} from "@/types/api"

type InvestmentInput = z.input<typeof investmentSchema>

export default function InvestmentsPage() {
  const { session } = useBankSession()
  const [investments, setInvestments] = React.useState<
    InvestimentoAutomaticoResponse[]
  >([])
  const [processing, setProcessing] =
    React.useState<ProcessamentoInvestimentoAutomaticoResponse | null>(null)
  const [isLoading, setIsLoading] = React.useState(true)
  const [submitting, setSubmitting] = React.useState<string | null>(null)

  const form = useForm<InvestmentInput>({
    resolver: formResolver(investmentSchema),
    defaultValues: {
      contaOrigemId: session?.contaId ?? "",
      contaInvestimentoId: "",
      moeda: "BRL",
      baseArredondamentoEmCentavos: "1,00",
    },
  })

  const load = React.useCallback(async () => {
    if (!session) {
      return
    }

    setIsLoading(true)

    try {
      const result = await investmentService.listBySourceAccount(
        session.contaId
      )
      setInvestments(normalizeList(result))
      form.setValue("contaOrigemId", session.contaId)
    } catch {
      setInvestments([])
    } finally {
      setIsLoading(false)
    }
  }, [form, session])

  React.useEffect(() => {
    void load()
  }, [load])

  async function createInvestment(values: InvestmentInput) {
    const parsed = investmentSchema.parse(values)
    setSubmitting("create")

    try {
      await investmentService.create(parsed)
      toast.success("Investimento automático criado.")
      form.reset({
        contaOrigemId: session?.contaId ?? "",
        contaInvestimentoId: "",
        moeda: parsed.moeda,
        baseArredondamentoEmCentavos: "1,00",
      })
      await load()
    } catch (err) {
      toast.error(getApiErrorMessage(err))
    } finally {
      setSubmitting(null)
    }
  }

  async function changeStatus(id: string, action: "activate" | "cancel") {
    setSubmitting(id)

    try {
      await (action === "activate"
        ? investmentService.activate(id)
        : investmentService.cancel(id))
      toast.success(
        action === "activate"
          ? "Investimento ativado."
          : "Investimento cancelado."
      )
      await load()
    } catch (err) {
      toast.error(getApiErrorMessage(err))
    } finally {
      setSubmitting(null)
    }
  }

  async function processInvestments() {
    setSubmitting("process")

    try {
      const result = await investmentService.process()
      setProcessing(result)
      toast.success("Aportes automáticos processados.")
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
      title="Investimentos automáticos"
      subtitle="Arredondamento de troco e aporte automático entre contas."
      actions={
        <Button
          type="button"
          variant="outline"
          onClick={() => void processInvestments()}
          disabled={submitting === "process"}
        >
          Processar aportes
        </Button>
      }
    >
      <div className="grid gap-5 lg:grid-cols-[0.85fr_1.15fr]">
        <Card className="p-4">
          <SectionTitle title="Configurar aporte" />
          <form
            className="mt-4 space-y-3"
            onSubmit={form.handleSubmit(createInvestment)}
          >
            <FormInput
              label="Conta origem"
              error={form.formState.errors.contaOrigemId?.message}
              {...form.register("contaOrigemId")}
            />
            <FormInput
              label="Conta investimento"
              error={form.formState.errors.contaInvestimentoId?.message}
              {...form.register("contaInvestimentoId")}
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <MoneyInput
                label="Base de arredondamento"
                error={
                  form.formState.errors.baseArredondamentoEmCentavos?.message
                }
                {...form.register("baseArredondamentoEmCentavos")}
              />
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
            </div>
            <Button
              type="submit"
              className="w-full"
              disabled={submitting === "create"}
            >
              Criar investimento
            </Button>
          </form>

          {processing ? (
            <div className="mt-4 rounded-lg border p-3">
              <InfoRow label="Ativos" value={processing.investimentosAtivos} />
              <InfoRow
                label="Transações analisadas"
                value={processing.transacoesDebitoAnalisadas}
              />
              <InfoRow
                label="Aportes efetivados"
                value={processing.aportesEfetivados}
              />
              <InfoRow
                label="Total aportado"
                value={formatMoney(processing.valorTotalAportadoEmCentavos)}
              />
              <InfoRow label="Falhas" value={processing.falhas} />
            </div>
          ) : null}
        </Card>

        <section className="space-y-4">
          <SectionTitle title="Investimentos da conta" />
          {investments.length === 0 ? (
            <EmptyState
              icon={PiggyBank}
              title="Nenhum investimento automático"
              description="Crie uma regra para arredondar débitos e aportar o troco."
            />
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {investments.map((investment) => (
                <Card key={investment.id} className="p-4">
                  <div className="mb-3 flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold">
                        {formatMoney(
                          investment.baseArredondamentoEmCentavos,
                          investment.moeda
                        )}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Base de arredondamento
                      </p>
                    </div>
                    <StatusBadge status={investment.status} />
                  </div>
                  <InfoRow label="ID" value={investment.id} compact />
                  <InfoRow
                    label="Conta investimento"
                    value={investment.contaInvestimentoId}
                    compact
                  />
                  <InfoRow
                    label="Criado em"
                    value={formatDateTime(investment.criadoEm)}
                  />
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() =>
                        void changeStatus(investment.id, "activate")
                      }
                      disabled={submitting === investment.id}
                    >
                      Ativar
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => void changeStatus(investment.id, "cancel")}
                      disabled={submitting === investment.id}
                    >
                      Cancelar
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </section>
      </div>
    </PageContainer>
  )
}
