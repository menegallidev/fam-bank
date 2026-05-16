"use client"

import { formResolver } from "@/lib/form-resolver"
import { CalendarClock, RotateCcw } from "lucide-react"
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
import { CURRENCIES, SCHEDULE_TYPES } from "@/lib/constants"
import {
  formatDate,
  formatDateTime,
  formatMoney,
  normalizeList,
  toDateTimeLocalInput,
} from "@/lib/formatters"
import { paymentService } from "@/services/payment-service"
import { autoDebitSchema, scheduleSchema } from "@/schemas/bank-schemas"
import type {
  AgendamentoResponse,
  DebitoAutomaticoResponse,
  ProcessamentoAgendamentosResponse,
  ProcessamentoDebitoAutomaticoResponse,
} from "@/types/api"

type AutoDebitInput = z.input<typeof autoDebitSchema>
type ScheduleInput = z.input<typeof scheduleSchema>

function defaultScheduleDate() {
  const date = new Date()
  date.setDate(date.getDate() + 1)
  date.setMinutes(0, 0, 0)
  return toDateTimeLocalInput(date)
}

export default function PaymentsPage() {
  const { session } = useBankSession()
  const [autoDebits, setAutoDebits] = React.useState<
    DebitoAutomaticoResponse[]
  >([])
  const [schedules, setSchedules] = React.useState<AgendamentoResponse[]>([])
  const [autoProcessing, setAutoProcessing] =
    React.useState<ProcessamentoDebitoAutomaticoResponse | null>(null)
  const [scheduleProcessing, setScheduleProcessing] =
    React.useState<ProcessamentoAgendamentosResponse | null>(null)
  const [isLoading, setIsLoading] = React.useState(true)
  const [submitting, setSubmitting] = React.useState<string | null>(null)

  const autoForm = useForm<AutoDebitInput>({
    resolver: formResolver(autoDebitSchema),
    defaultValues: {
      contaPagadoraId: session?.contaId ?? "",
      contaRecebedoraId: "",
      valorEmCentavos: "",
      moeda: "BRL",
      descricao: "",
      diaVencimento: 10,
    },
  })
  const scheduleForm = useForm<ScheduleInput>({
    resolver: formResolver(scheduleSchema),
    defaultValues: {
      tipo: "PIX",
      contaOrigemId: session?.contaId ?? "",
      contaDestinoId: "",
      chavePixDestino: "",
      valorEmCentavos: "",
      moeda: "BRL",
      descricao: "",
      agendadoPara: defaultScheduleDate(),
    },
  })

  const load = React.useCallback(async () => {
    if (!session) {
      return
    }

    setIsLoading(true)

    try {
      const [debits, agenda] = await Promise.all([
        paymentService
          .listAutoDebitsByAccount(session.contaId)
          .catch(() => null),
        paymentService
          .listSchedulesByAccount(session.contaId)
          .catch(() => null),
      ])
      setAutoDebits(normalizeList(debits))
      setSchedules(normalizeList(agenda))
      autoForm.setValue("contaPagadoraId", session.contaId)
      scheduleForm.setValue("contaOrigemId", session.contaId)
    } finally {
      setIsLoading(false)
    }
  }, [autoForm, scheduleForm, session])

  React.useEffect(() => {
    void load()
  }, [load])

  async function createAutoDebit(values: AutoDebitInput) {
    const parsed = autoDebitSchema.parse(values)
    setSubmitting("auto")

    try {
      await paymentService.createAutoDebit(parsed)
      toast.success("Débito automático criado.")
      autoForm.reset({
        contaPagadoraId: session?.contaId ?? "",
        contaRecebedoraId: "",
        valorEmCentavos: "",
        moeda: parsed.moeda,
        descricao: "",
        diaVencimento: parsed.diaVencimento,
      })
      await load()
    } catch (err) {
      toast.error(getApiErrorMessage(err))
    } finally {
      setSubmitting(null)
    }
  }

  async function createSchedule(values: ScheduleInput) {
    const parsed = scheduleSchema.parse(values)
    setSubmitting("schedule")

    try {
      await paymentService.schedule(parsed)
      toast.success("Agendamento criado.")
      scheduleForm.reset({
        tipo: parsed.tipo,
        contaOrigemId: session?.contaId ?? "",
        contaDestinoId: "",
        chavePixDestino: "",
        valorEmCentavos: "",
        moeda: parsed.moeda,
        descricao: "",
        agendadoPara: defaultScheduleDate(),
      })
      await load()
    } catch (err) {
      toast.error(getApiErrorMessage(err))
    } finally {
      setSubmitting(null)
    }
  }

  async function cancelAutoDebit(id: string) {
    setSubmitting(id)

    try {
      await paymentService.cancelAutoDebit(id)
      toast.success("Débito cancelado.")
      await load()
    } catch (err) {
      toast.error(getApiErrorMessage(err))
    } finally {
      setSubmitting(null)
    }
  }

  async function cancelSchedule(id: string) {
    setSubmitting(id)

    try {
      await paymentService.cancelSchedule(id)
      toast.success("Agendamento cancelado.")
      await load()
    } catch (err) {
      toast.error(getApiErrorMessage(err))
    } finally {
      setSubmitting(null)
    }
  }

  async function processAutoDebits() {
    setSubmitting("process-auto")

    try {
      const result = await paymentService.processAutoDebits()
      setAutoProcessing(result)
      toast.success("Débitos processados.")
      await load()
    } catch (err) {
      toast.error(getApiErrorMessage(err))
    } finally {
      setSubmitting(null)
    }
  }

  async function processSchedules() {
    setSubmitting("process-schedule")

    try {
      const result = await paymentService.processSchedules()
      setScheduleProcessing(result)
      toast.success("Agendamentos processados.")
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
      title="Débitos e agenda"
      subtitle="Débito automático recorrente e agendamentos de transferências ou Pix."
      actions={
        <>
          <Button
            type="button"
            variant="outline"
            onClick={() => void processAutoDebits()}
            disabled={submitting === "process-auto"}
          >
            Processar débitos
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => void processSchedules()}
            disabled={submitting === "process-schedule"}
          >
            Processar agenda
          </Button>
        </>
      }
    >
      <div className="grid gap-5 xl:grid-cols-2">
        <section className="space-y-4">
          <Card className="p-4">
            <SectionTitle title="Criar débito automático" />
            <form
              className="mt-4 space-y-3"
              onSubmit={autoForm.handleSubmit(createAutoDebit)}
            >
              <FormInput
                label="Conta pagadora"
                error={autoForm.formState.errors.contaPagadoraId?.message}
                {...autoForm.register("contaPagadoraId")}
              />
              <FormInput
                label="Conta recebedora"
                error={autoForm.formState.errors.contaRecebedoraId?.message}
                {...autoForm.register("contaRecebedoraId")}
              />
              <div className="grid gap-3 sm:grid-cols-3">
                <MoneyInput
                  label="Valor"
                  error={autoForm.formState.errors.valorEmCentavos?.message}
                  {...autoForm.register("valorEmCentavos")}
                />
                <FormSelect
                  label="Moeda"
                  error={autoForm.formState.errors.moeda?.message}
                  {...autoForm.register("moeda")}
                >
                  {CURRENCIES.map((currency) => (
                    <option key={currency} value={currency}>
                      {currency}
                    </option>
                  ))}
                </FormSelect>
                <FormInput
                  label="Dia"
                  type="number"
                  error={autoForm.formState.errors.diaVencimento?.message}
                  {...autoForm.register("diaVencimento")}
                />
              </div>
              <FormTextarea
                label="Descrição"
                error={autoForm.formState.errors.descricao?.message}
                {...autoForm.register("descricao")}
              />
              <Button
                type="submit"
                className="w-full"
                disabled={submitting === "auto"}
              >
                Criar débito
              </Button>
            </form>
          </Card>

          <Card className="p-4">
            <SectionTitle title="Débitos cadastrados" />
            <div className="mt-4 space-y-3">
              {autoDebits.length === 0 ? (
                <EmptyState icon={RotateCcw} title="Sem débitos automáticos" />
              ) : (
                autoDebits.map((debit) => (
                  <div key={debit.id} className="rounded-lg border p-3">
                    <div className="mb-2 flex items-start justify-between gap-3">
                      <div>
                        <p className="font-medium">
                          {debit.descricao || "Débito automático"}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {formatMoney(debit.valorEmCentavos, debit.moeda)}
                        </p>
                      </div>
                      <StatusBadge status={debit.status} />
                    </div>
                    <InfoRow
                      label="Próxima execução"
                      value={formatDate(debit.proximaExecucao)}
                    />
                    <InfoRow label="ID" value={debit.id} compact />
                    <Button
                      type="button"
                      variant="outline"
                      className="mt-3 w-full"
                      onClick={() => void cancelAutoDebit(debit.id)}
                      disabled={submitting === debit.id}
                    >
                      Cancelar
                    </Button>
                  </div>
                ))
              )}
            </div>
          </Card>

          {autoProcessing ? (
            <Card className="p-4">
              <SectionTitle title="Resultado dos débitos" />
              <InfoRow label="Processados" value={autoProcessing.processados} />
              <InfoRow label="Executados" value={autoProcessing.executados} />
              <InfoRow label="Falharam" value={autoProcessing.falharam} />
            </Card>
          ) : null}
        </section>

        <section className="space-y-4">
          <Card className="p-4">
            <SectionTitle title="Criar agendamento" />
            <form
              className="mt-4 space-y-3"
              onSubmit={scheduleForm.handleSubmit(createSchedule)}
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <FormSelect
                  label="Tipo"
                  error={scheduleForm.formState.errors.tipo?.message}
                  {...scheduleForm.register("tipo")}
                >
                  {SCHEDULE_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </FormSelect>
                <FormInput
                  label="Quando"
                  type="datetime-local"
                  error={scheduleForm.formState.errors.agendadoPara?.message}
                  {...scheduleForm.register("agendadoPara")}
                />
              </div>
              <FormInput
                label="Conta origem"
                error={scheduleForm.formState.errors.contaOrigemId?.message}
                {...scheduleForm.register("contaOrigemId")}
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <FormInput
                  label="Conta destino"
                  error={scheduleForm.formState.errors.contaDestinoId?.message}
                  {...scheduleForm.register("contaDestinoId")}
                />
                <FormInput
                  label="Chave Pix destino"
                  error={scheduleForm.formState.errors.chavePixDestino?.message}
                  {...scheduleForm.register("chavePixDestino")}
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <MoneyInput
                  label="Valor"
                  error={scheduleForm.formState.errors.valorEmCentavos?.message}
                  {...scheduleForm.register("valorEmCentavos")}
                />
                <FormSelect
                  label="Moeda"
                  error={scheduleForm.formState.errors.moeda?.message}
                  {...scheduleForm.register("moeda")}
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
                error={scheduleForm.formState.errors.descricao?.message}
                {...scheduleForm.register("descricao")}
              />
              <Button
                type="submit"
                className="w-full"
                disabled={submitting === "schedule"}
              >
                <CalendarClock />
                Agendar
              </Button>
            </form>
          </Card>

          <Card className="p-4">
            <SectionTitle title="Agendamentos" />
            <div className="mt-4 space-y-3">
              {schedules.length === 0 ? (
                <EmptyState icon={CalendarClock} title="Sem agendamentos" />
              ) : (
                schedules.map((schedule) => (
                  <div key={schedule.id} className="rounded-lg border p-3">
                    <div className="mb-2 flex items-start justify-between gap-3">
                      <div>
                        <p className="font-medium">{schedule.tipo}</p>
                        <p className="text-sm text-muted-foreground">
                          {formatMoney(
                            schedule.valorEmCentavos,
                            schedule.moeda
                          )}
                        </p>
                      </div>
                      <StatusBadge status={schedule.status} />
                    </div>
                    <InfoRow
                      label="Agendado para"
                      value={formatDateTime(schedule.agendadoPara)}
                    />
                    <InfoRow label="ID" value={schedule.id} compact />
                    <Button
                      type="button"
                      variant="outline"
                      className="mt-3 w-full"
                      onClick={() => void cancelSchedule(schedule.id)}
                      disabled={submitting === schedule.id}
                    >
                      Cancelar
                    </Button>
                  </div>
                ))
              )}
            </div>
          </Card>

          {scheduleProcessing ? (
            <Card className="p-4">
              <SectionTitle title="Resultado da agenda" />
              <InfoRow
                label="Processados"
                value={scheduleProcessing.processados}
              />
              <InfoRow
                label="Executados"
                value={scheduleProcessing.executados}
              />
              <InfoRow label="Falharam" value={scheduleProcessing.falharam} />
            </Card>
          ) : null}
        </section>
      </div>
    </PageContainer>
  )
}
