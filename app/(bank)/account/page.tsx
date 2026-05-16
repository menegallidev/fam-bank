"use client"

import { formResolver } from "@/lib/form-resolver"
import { LockKeyhole, UnlockKeyhole } from "lucide-react"
import * as React from "react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import type { z } from "zod"

import { BalanceCard } from "@/components/bank/balance-card"
import { ErrorState } from "@/components/bank/error-state"
import { FormInput, FormSelect, MoneyInput } from "@/components/bank/form-field"
import { InfoRow } from "@/components/bank/info-row"
import { LoadingScreen } from "@/components/bank/loading-screen"
import { PageContainer } from "@/components/bank/page-container"
import { SectionTitle } from "@/components/bank/section-title"
import { TransactionList } from "@/components/bank/transaction-list"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { useBankSession } from "@/hooks/use-bank-session"
import { getApiErrorMessage } from "@/lib/api"
import { CURRENCIES } from "@/lib/constants"
import { formatMoney } from "@/lib/formatters"
import { accountService } from "@/services/account-service"
import {
  accountMovementSchema,
  statementFilterSchema,
} from "@/schemas/bank-schemas"
import type { ContaResponse, ExtratoResponse } from "@/types/api"

type MovementInput = z.input<typeof accountMovementSchema>
type StatementFilterInput = z.input<typeof statementFilterSchema>

export default function AccountPage() {
  const { session } = useBankSession()
  const [account, setAccount] = React.useState<ContaResponse | null>(null)
  const [statement, setStatement] = React.useState<ExtratoResponse | null>(null)
  const [error, setError] = React.useState<string | null>(null)
  const [isLoading, setIsLoading] = React.useState(true)
  const [submitType, setSubmitType] = React.useState<string | null>(null)

  const depositForm = useForm<MovementInput>({
    resolver: formResolver(accountMovementSchema),
    defaultValues: { valorEmCentavos: "", moeda: "BRL" },
  })
  const withdrawForm = useForm<MovementInput>({
    resolver: formResolver(accountMovementSchema),
    defaultValues: { valorEmCentavos: "", moeda: "BRL" },
  })
  const filterForm = useForm<StatementFilterInput>({
    resolver: formResolver(statementFilterSchema),
    defaultValues: { inicio: "", fim: "" },
  })

  const load = React.useCallback(
    async (filters?: StatementFilterInput) => {
      if (!session) {
        return
      }

      setIsLoading(true)
      setError(null)

      try {
        const [nextAccount, nextStatement] = await Promise.all([
          accountService.getById(session.contaId),
          accountService.getStatement(session.contaId, filters),
        ])
        setAccount(nextAccount)
        setStatement(nextStatement)
        depositForm.reset({ valorEmCentavos: "", moeda: nextAccount.moeda })
        withdrawForm.reset({ valorEmCentavos: "", moeda: nextAccount.moeda })
      } catch (err) {
        setError(getApiErrorMessage(err))
      } finally {
        setIsLoading(false)
      }
    },
    [depositForm, session, withdrawForm]
  )

  React.useEffect(() => {
    void load()
  }, [load])

  async function runMovement(
    type: "deposit" | "withdraw",
    values: MovementInput
  ) {
    if (!session) {
      return
    }

    const parsed = accountMovementSchema.parse(values)
    setSubmitType(type)

    try {
      const result =
        type === "deposit"
          ? await accountService.deposit(session.contaId, parsed)
          : await accountService.withdraw(session.contaId, parsed)

      toast.success(
        type === "deposit" ? "Depósito realizado." : "Saque realizado."
      )
      setStatement((current) =>
        current
          ? {
              ...current,
              saldoAtualEmCentavos: result.saldoAtualEmCentavos,
            }
          : current
      )
      await load(filterForm.getValues())
    } catch (err) {
      toast.error(getApiErrorMessage(err))
    } finally {
      setSubmitType(null)
    }
  }

  async function changeStatus(action: "block" | "unblock") {
    if (!session) {
      return
    }

    setSubmitType(action)

    try {
      const nextAccount =
        action === "block"
          ? await accountService.block(session.contaId)
          : await accountService.unblock(session.contaId)
      setAccount(nextAccount)
      toast.success(
        action === "block" ? "Conta bloqueada." : "Conta desbloqueada."
      )
    } catch (err) {
      toast.error(getApiErrorMessage(err))
    } finally {
      setSubmitType(null)
    }
  }

  if (isLoading) {
    return <LoadingScreen />
  }

  if (error || !account || !statement) {
    return (
      <ErrorState
        message={error ?? "Conta indisponível."}
        onRetry={() => void load()}
      />
    )
  }

  return (
    <PageContainer
      title="Conta"
      subtitle="Saldo, dados da conta, depósitos, saques e bloqueio."
      actions={
        <>
          <Button
            type="button"
            variant="outline"
            onClick={() => void changeStatus("block")}
            disabled={submitType !== null}
          >
            <LockKeyhole />
            Bloquear
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => void changeStatus("unblock")}
            disabled={submitType !== null}
          >
            <UnlockKeyhole />
            Desbloquear
          </Button>
        </>
      }
    >
      <div className="grid gap-5 lg:grid-cols-[0.9fr_1.1fr]">
        <section className="space-y-4">
          <BalanceCard account={account} statement={statement} />
          <Card className="p-4">
            <SectionTitle title="Dados da conta" />
            <div className="mt-2">
              <InfoRow label="ID da conta" value={account.id} compact />
              <InfoRow
                label="ID do cliente"
                value={account.clienteId}
                compact
              />
              <InfoRow label="Tipo" value={account.tipo} />
              <InfoRow label="Moeda" value={account.moeda} />
              <InfoRow label="Status" value={account.status} />
              <InfoRow
                label="Limite cheque especial"
                value={formatMoney(
                  account.limiteChequeEspecialEmCentavos,
                  account.moeda
                )}
              />
            </div>
          </Card>
        </section>

        <section className="space-y-4">
          <Card className="p-4">
            <SectionTitle title="Movimentar saldo" />
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <form
                className="space-y-3 rounded-lg border p-3"
                onSubmit={depositForm.handleSubmit((values) =>
                  runMovement("deposit", values)
                )}
              >
                <MoneyInput
                  label="Depósito"
                  error={depositForm.formState.errors.valorEmCentavos?.message}
                  {...depositForm.register("valorEmCentavos")}
                />
                <FormSelect
                  label="Moeda"
                  error={depositForm.formState.errors.moeda?.message}
                  {...depositForm.register("moeda")}
                >
                  {CURRENCIES.map((currency) => (
                    <option key={currency} value={currency}>
                      {currency}
                    </option>
                  ))}
                </FormSelect>
                <Button
                  type="submit"
                  className="w-full"
                  disabled={submitType === "deposit"}
                >
                  {submitType === "deposit" ? "Enviando..." : "Depositar"}
                </Button>
              </form>

              <form
                className="space-y-3 rounded-lg border p-3"
                onSubmit={withdrawForm.handleSubmit((values) =>
                  runMovement("withdraw", values)
                )}
              >
                <MoneyInput
                  label="Saque"
                  error={withdrawForm.formState.errors.valorEmCentavos?.message}
                  {...withdrawForm.register("valorEmCentavos")}
                />
                <FormSelect
                  label="Moeda"
                  error={withdrawForm.formState.errors.moeda?.message}
                  {...withdrawForm.register("moeda")}
                >
                  {CURRENCIES.map((currency) => (
                    <option key={currency} value={currency}>
                      {currency}
                    </option>
                  ))}
                </FormSelect>
                <Button
                  type="submit"
                  variant="outline"
                  className="w-full"
                  disabled={submitType === "withdraw"}
                >
                  {submitType === "withdraw" ? "Enviando..." : "Sacar"}
                </Button>
              </form>
            </div>
          </Card>

          <Card className="p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <SectionTitle title="Extrato" />
              <form
                className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]"
                onSubmit={filterForm.handleSubmit(
                  (values) => void load(values)
                )}
              >
                <FormInput
                  label="Início"
                  type="date"
                  error={filterForm.formState.errors.inicio?.message}
                  {...filterForm.register("inicio")}
                />
                <FormInput
                  label="Fim"
                  type="date"
                  error={filterForm.formState.errors.fim?.message}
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
        </section>
      </div>
    </PageContainer>
  )
}
