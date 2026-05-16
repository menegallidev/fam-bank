"use client"

import { formResolver } from "@/lib/form-resolver"
import { ArrowRightLeft, Banknote } from "lucide-react"
import * as React from "react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"

import { EmptyState } from "@/components/bank/empty-state"
import { ErrorState } from "@/components/bank/error-state"
import { FormSelect } from "@/components/bank/form-field"
import { InfoRow } from "@/components/bank/info-row"
import { LoadingScreen } from "@/components/bank/loading-screen"
import { PageContainer } from "@/components/bank/page-container"
import { SectionTitle } from "@/components/bank/section-title"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { getApiErrorMessage } from "@/lib/api"
import { CURRENCIES } from "@/lib/constants"
import { formatDateTime } from "@/lib/formatters"
import { quoteService } from "@/services/quote-service"
import { currencySchema, quotePairSchema } from "@/schemas/bank-schemas"
import type {
  CotacaoParResponse,
  CotacoesBaseResponse,
  CurrencyCode,
} from "@/types/api"

const baseQuoteSchema = z.object({
  base: currencySchema,
})

type QuotePairInput = z.input<typeof quotePairSchema>
type BaseQuoteInput = z.input<typeof baseQuoteSchema>

export default function QuotesPage() {
  const [currencies, setCurrencies] = React.useState<CurrencyCode[]>([])
  const [pair, setPair] = React.useState<CotacaoParResponse | null>(null)
  const [baseTable, setBaseTable] = React.useState<CotacoesBaseResponse | null>(
    null
  )
  const [error, setError] = React.useState<string | null>(null)
  const [isLoading, setIsLoading] = React.useState(true)
  const [submitting, setSubmitting] = React.useState<string | null>(null)

  const pairForm = useForm<QuotePairInput>({
    resolver: formResolver(quotePairSchema),
    defaultValues: { origem: "BRL", destino: "USD" },
  })
  const baseForm = useForm<BaseQuoteInput>({
    resolver: formResolver(baseQuoteSchema),
    defaultValues: { base: "BRL" },
  })

  const loadCurrencies = React.useCallback(async () => {
    setIsLoading(true)
    setError(null)

    try {
      const result = await quoteService.listCurrencies()
      setCurrencies(result.moedas)
    } catch (err) {
      setError(getApiErrorMessage(err))
    } finally {
      setIsLoading(false)
    }
  }, [])

  React.useEffect(() => {
    void loadCurrencies()
  }, [loadCurrencies])

  async function consultPair(values: QuotePairInput) {
    const parsed = quotePairSchema.parse(values)
    setSubmitting("pair")

    try {
      const result = await quoteService.getPair(parsed.origem, parsed.destino)
      setPair(result)
      toast.success("Cotação consultada.")
    } catch (err) {
      toast.error(getApiErrorMessage(err))
    } finally {
      setSubmitting(null)
    }
  }

  async function consultBase(values: BaseQuoteInput) {
    const parsed = baseQuoteSchema.parse(values)
    setSubmitting("base")

    try {
      const result = await quoteService.getBase(parsed.base)
      setBaseTable(result)
      toast.success("Tabela consultada.")
    } catch (err) {
      toast.error(getApiErrorMessage(err))
    } finally {
      setSubmitting(null)
    }
  }

  if (isLoading) {
    return <LoadingScreen />
  }

  if (error) {
    return <ErrorState message={error} onRetry={() => void loadCurrencies()} />
  }

  const options = currencies.length > 0 ? currencies : CURRENCIES

  return (
    <PageContainer
      title="Cotações"
      subtitle="Moedas suportadas, cotação por par e tabela por moeda base."
    >
      <div className="grid gap-5 lg:grid-cols-[0.85fr_1.15fr]">
        <section className="space-y-4">
          <Card className="p-4">
            <SectionTitle title="Moedas suportadas" />
            <div className="mt-4 flex flex-wrap gap-2">
              {currencies.length === 0 ? (
                <EmptyState icon={Banknote} title="Nenhuma moeda retornada" />
              ) : (
                currencies.map((currency) => (
                  <span
                    key={currency}
                    className="rounded-lg border bg-card px-3 py-2 text-sm font-medium"
                  >
                    {currency}
                  </span>
                ))
              )}
            </div>
          </Card>

          <Card className="p-4">
            <SectionTitle title="Consultar par" />
            <form
              className="mt-4 space-y-3"
              onSubmit={pairForm.handleSubmit(consultPair)}
            >
              <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2">
                <FormSelect
                  label="Origem"
                  error={pairForm.formState.errors.origem?.message}
                  {...pairForm.register("origem")}
                >
                  {options.map((currency) => (
                    <option key={currency} value={currency}>
                      {currency}
                    </option>
                  ))}
                </FormSelect>
                <div className="mb-2 flex size-9 items-center justify-center rounded-lg bg-secondary">
                  <ArrowRightLeft className="size-4" />
                </div>
                <FormSelect
                  label="Destino"
                  error={pairForm.formState.errors.destino?.message}
                  {...pairForm.register("destino")}
                >
                  {options.map((currency) => (
                    <option key={currency} value={currency}>
                      {currency}
                    </option>
                  ))}
                </FormSelect>
              </div>
              <Button
                type="submit"
                className="w-full"
                disabled={submitting === "pair"}
              >
                Consultar par
              </Button>
            </form>
            {pair ? (
              <div className="mt-4 rounded-lg border p-3">
                <InfoRow label="Origem" value={pair.moedaOrigem} />
                <InfoRow label="Destino" value={pair.moedaDestino} />
                <InfoRow label="Taxa" value={pair.taxa} />
                <InfoRow label="Fonte" value={pair.fonte} />
                <InfoRow
                  label="Atualizado em"
                  value={formatDateTime(pair.atualizadoEm)}
                />
              </div>
            ) : null}
          </Card>
        </section>

        <Card className="p-4">
          <SectionTitle title="Tabela por base" />
          <form
            className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end"
            onSubmit={baseForm.handleSubmit(consultBase)}
          >
            <div className="flex-1">
              <FormSelect
                label="Moeda base"
                error={baseForm.formState.errors.base?.message}
                {...baseForm.register("base")}
              >
                {options.map((currency) => (
                  <option key={currency} value={currency}>
                    {currency}
                  </option>
                ))}
              </FormSelect>
            </div>
            <Button type="submit" disabled={submitting === "base"}>
              Consultar tabela
            </Button>
          </form>
          {baseTable ? (
            <div className="mt-4">
              <div className="mb-3 rounded-lg border bg-muted/40 p-3 text-sm">
                Base {baseTable.moedaBase} · {baseTable.fonte} ·{" "}
                {formatDateTime(baseTable.atualizadoEm)}
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {Object.entries(baseTable.taxas).map(([currency, rate]) => (
                  <div
                    key={currency}
                    className="flex items-center justify-between rounded-lg border p-3 text-sm"
                  >
                    <span className="font-medium">{currency}</span>
                    <span>{rate}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="mt-4">
              <EmptyState icon={Banknote} title="Consulte uma moeda base" />
            </div>
          )}
        </Card>
      </div>
    </PageContainer>
  )
}
