"use client"

import { formResolver } from "@/lib/form-resolver"
import { Search, Users, Vault } from "lucide-react"
import * as React from "react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"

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
import { vaultService } from "@/services/vault-service"
import {
  uuidSchema,
  vaultCreateSchema,
  vaultMemberSchema,
  vaultMovementSchema,
} from "@/schemas/bank-schemas"
import type {
  CofreResponse,
  MembroCofreResponse,
  MovimentacaoCofreResponse,
} from "@/types/api"

const vaultLookupSchema = z.object({
  cofreId: uuidSchema,
})

type VaultCreateInput = z.input<typeof vaultCreateSchema>
type VaultMovementInput = z.input<typeof vaultMovementSchema>
type VaultMemberInput = z.input<typeof vaultMemberSchema>
type VaultLookupInput = z.input<typeof vaultLookupSchema>

export default function VaultsPage() {
  const { session } = useBankSession()
  const [vaults, setVaults] = React.useState<CofreResponse[]>([])
  const [lookupVault, setLookupVault] = React.useState<CofreResponse | null>(
    null
  )
  const [members, setMembers] = React.useState<MembroCofreResponse[]>([])
  const [movement, setMovement] =
    React.useState<MovimentacaoCofreResponse | null>(null)
  const [isLoading, setIsLoading] = React.useState(true)
  const [submitting, setSubmitting] = React.useState<string | null>(null)

  const createForm = useForm<VaultCreateInput>({
    resolver: formResolver(vaultCreateSchema),
    defaultValues: {
      clienteCriadorId: session?.clienteId ?? "",
      nome: "",
      moeda: "BRL",
    },
  })
  const depositForm = useForm<VaultMovementInput>({
    resolver: formResolver(vaultMovementSchema),
    defaultValues: {
      cofreId: "",
      contaOrigemId: session?.contaId ?? "",
      valorEmCentavos: "",
      moeda: "BRL",
      descricao: "",
    },
  })
  const withdrawForm = useForm<VaultMovementInput>({
    resolver: formResolver(vaultMovementSchema),
    defaultValues: {
      cofreId: "",
      contaDestinoId: session?.contaId ?? "",
      valorEmCentavos: "",
      moeda: "BRL",
      descricao: "",
    },
  })
  const memberForm = useForm<VaultMemberInput>({
    resolver: formResolver(vaultMemberSchema),
    defaultValues: { cofreId: "", clienteId: "", papel: "MEMBRO" },
  })
  const lookupForm = useForm<VaultLookupInput>({
    resolver: formResolver(vaultLookupSchema),
    defaultValues: { cofreId: "" },
  })

  const load = React.useCallback(async () => {
    if (!session) {
      return
    }

    setIsLoading(true)

    try {
      const result = await vaultService.listByClient(session.clienteId)
      setVaults(normalizeList(result))
      createForm.setValue("clienteCriadorId", session.clienteId)
      depositForm.setValue("contaOrigemId", session.contaId)
      withdrawForm.setValue("contaDestinoId", session.contaId)
    } catch (err) {
      setVaults([])
      toast.error(getApiErrorMessage(err))
    } finally {
      setIsLoading(false)
    }
  }, [createForm, depositForm, session, withdrawForm])

  React.useEffect(() => {
    void load()
  }, [load])

  async function createVault(values: VaultCreateInput) {
    const parsed = vaultCreateSchema.parse(values)
    setSubmitting("create")

    try {
      await vaultService.create(parsed)
      toast.success("Cofre criado.")
      createForm.reset({
        clienteCriadorId: session?.clienteId ?? "",
        nome: "",
        moeda: parsed.moeda,
      })
      await load()
    } catch (err) {
      toast.error(getApiErrorMessage(err))
    } finally {
      setSubmitting(null)
    }
  }

  async function deposit(values: VaultMovementInput) {
    const parsed = vaultMovementSchema.parse(values)
    if (!parsed.contaOrigemId) {
      toast.error("Informe a conta origem.")
      return
    }

    setSubmitting("deposit")

    try {
      const result = await vaultService.deposit(parsed.cofreId, {
        contaOrigemId: parsed.contaOrigemId,
        valorEmCentavos: parsed.valorEmCentavos,
        moeda: parsed.moeda,
        descricao: parsed.descricao,
      })
      setMovement(result)
      toast.success("Aporte realizado.")
      await load()
    } catch (err) {
      toast.error(getApiErrorMessage(err))
    } finally {
      setSubmitting(null)
    }
  }

  async function withdraw(values: VaultMovementInput) {
    const parsed = vaultMovementSchema.parse(values)
    if (!parsed.contaDestinoId) {
      toast.error("Informe a conta destino.")
      return
    }

    setSubmitting("withdraw")

    try {
      const result = await vaultService.withdraw(parsed.cofreId, {
        contaDestinoId: parsed.contaDestinoId,
        valorEmCentavos: parsed.valorEmCentavos,
        moeda: parsed.moeda,
        descricao: parsed.descricao,
      })
      setMovement(result)
      toast.success("Saque do cofre realizado.")
      await load()
    } catch (err) {
      toast.error(getApiErrorMessage(err))
    } finally {
      setSubmitting(null)
    }
  }

  async function addMember(values: VaultMemberInput) {
    const parsed = vaultMemberSchema.parse(values)
    setSubmitting("member")

    try {
      await vaultService.addMember(parsed.cofreId, {
        clienteId: parsed.clienteId,
        papel: parsed.papel,
      })
      toast.success("Membro adicionado.")
      await listMembers(parsed.cofreId)
    } catch (err) {
      toast.error(getApiErrorMessage(err))
    } finally {
      setSubmitting(null)
    }
  }

  async function lookup(values: VaultLookupInput) {
    const parsed = vaultLookupSchema.parse(values)
    setSubmitting("lookup")

    try {
      const result = await vaultService.getById(parsed.cofreId)
      setLookupVault(result)
      await listMembers(parsed.cofreId)
      toast.success("Cofre encontrado.")
    } catch (err) {
      setLookupVault(null)
      setMembers([])
      toast.error(getApiErrorMessage(err))
    } finally {
      setSubmitting(null)
    }
  }

  async function listMembers(cofreId: string) {
    try {
      const result = await vaultService.listMembers(cofreId)
      setMembers(normalizeList(result))
    } catch {
      setMembers([])
    }
  }

  function selectVault(id: string) {
    depositForm.setValue("cofreId", id)
    withdrawForm.setValue("cofreId", id)
    memberForm.setValue("cofreId", id)
    lookupForm.setValue("cofreId", id)
  }

  if (isLoading) {
    return <LoadingScreen />
  }

  return (
    <PageContainer
      title="Cofres compartilhados"
      subtitle="Crie cofres, aporte, saque, adicione membros e consulte membros."
    >
      <div className="grid gap-5 xl:grid-cols-[1fr_0.9fr]">
        <section className="space-y-4">
          <SectionTitle title="Meus cofres" />
          {vaults.length === 0 ? (
            <EmptyState
              icon={Vault}
              title="Nenhum cofre encontrado"
              description="Crie um cofre para organizar objetivos compartilhados."
            />
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {vaults.map((vault) => (
                <Card key={vault.id} className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold">{vault.nome}</p>
                      <p className="text-sm text-muted-foreground">
                        {formatMoney(vault.saldoEmCentavos, vault.moeda)}
                      </p>
                    </div>
                    <StatusBadge status={vault.status} />
                  </div>
                  <InfoRow label="ID" value={vault.id} compact />
                  <InfoRow
                    label="Criado em"
                    value={formatDateTime(vault.criadoEm)}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    className="mt-3 w-full"
                    onClick={() => selectVault(vault.id)}
                  >
                    Usar este cofre
                  </Button>
                </Card>
              ))}
            </div>
          )}

          {movement ? (
            <Card className="p-4">
              <SectionTitle title="Última movimentação" />
              <InfoRow
                label="Saldo do cofre após"
                value={formatMoney(
                  movement.saldoCofreAposEmCentavos,
                  movement.moeda
                )}
              />
              <InfoRow
                label="Saldo da conta após"
                value={formatMoney(
                  movement.saldoContaAposEmCentavos,
                  movement.moeda
                )}
              />
            </Card>
          ) : null}
        </section>

        <section className="space-y-4">
          <Card className="p-4">
            <SectionTitle title="Criar cofre" />
            <form
              className="mt-4 space-y-3"
              onSubmit={createForm.handleSubmit(createVault)}
            >
              <FormInput
                label="Cliente criador"
                error={createForm.formState.errors.clienteCriadorId?.message}
                {...createForm.register("clienteCriadorId")}
              />
              <FormInput
                label="Nome"
                error={createForm.formState.errors.nome?.message}
                {...createForm.register("nome")}
              />
              <FormSelect
                label="Moeda"
                error={createForm.formState.errors.moeda?.message}
                {...createForm.register("moeda")}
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
                disabled={submitting === "create"}
              >
                Criar cofre
              </Button>
            </form>
          </Card>

          <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
            <Card className="p-4">
              <SectionTitle title="Aportar" />
              <form
                className="mt-4 space-y-3"
                onSubmit={depositForm.handleSubmit(deposit)}
              >
                <FormInput
                  label="Cofre"
                  error={depositForm.formState.errors.cofreId?.message}
                  {...depositForm.register("cofreId")}
                />
                <FormInput
                  label="Conta origem"
                  error={depositForm.formState.errors.contaOrigemId?.message}
                  {...depositForm.register("contaOrigemId")}
                />
                <MoneyInput
                  label="Valor"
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
                <FormTextarea
                  label="Descrição"
                  error={depositForm.formState.errors.descricao?.message}
                  {...depositForm.register("descricao")}
                />
                <Button
                  type="submit"
                  className="w-full"
                  disabled={submitting === "deposit"}
                >
                  Aportar
                </Button>
              </form>
            </Card>

            <Card className="p-4">
              <SectionTitle title="Sacar do cofre" />
              <form
                className="mt-4 space-y-3"
                onSubmit={withdrawForm.handleSubmit(withdraw)}
              >
                <FormInput
                  label="Cofre"
                  error={withdrawForm.formState.errors.cofreId?.message}
                  {...withdrawForm.register("cofreId")}
                />
                <FormInput
                  label="Conta destino"
                  error={withdrawForm.formState.errors.contaDestinoId?.message}
                  {...withdrawForm.register("contaDestinoId")}
                />
                <MoneyInput
                  label="Valor"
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
                <FormTextarea
                  label="Descrição"
                  error={withdrawForm.formState.errors.descricao?.message}
                  {...withdrawForm.register("descricao")}
                />
                <Button
                  type="submit"
                  variant="outline"
                  className="w-full"
                  disabled={submitting === "withdraw"}
                >
                  Sacar
                </Button>
              </form>
            </Card>
          </div>

          <Card className="p-4">
            <SectionTitle title="Buscar e membros" />
            <form
              className="mt-4 space-y-3"
              onSubmit={lookupForm.handleSubmit(lookup)}
            >
              <FormInput
                label="ID do cofre"
                error={lookupForm.formState.errors.cofreId?.message}
                {...lookupForm.register("cofreId")}
              />
              <Button type="submit" variant="outline" className="w-full">
                <Search />
                Buscar cofre e membros
              </Button>
            </form>
            {lookupVault ? (
              <div className="mt-4 rounded-lg border p-3">
                <InfoRow label="Nome" value={lookupVault.nome} />
                <InfoRow
                  label="Saldo"
                  value={formatMoney(
                    lookupVault.saldoEmCentavos,
                    lookupVault.moeda
                  )}
                />
              </div>
            ) : null}
            <form
              className="mt-4 space-y-3"
              onSubmit={memberForm.handleSubmit(addMember)}
            >
              <FormInput
                label="Cofre"
                error={memberForm.formState.errors.cofreId?.message}
                {...memberForm.register("cofreId")}
              />
              <FormInput
                label="Cliente"
                error={memberForm.formState.errors.clienteId?.message}
                {...memberForm.register("clienteId")}
              />
              <FormInput
                label="Papel"
                error={memberForm.formState.errors.papel?.message}
                {...memberForm.register("papel")}
              />
              <Button
                type="submit"
                className="w-full"
                disabled={submitting === "member"}
              >
                <Users />
                Adicionar membro
              </Button>
            </form>
            <div className="mt-4 space-y-2">
              {members.map((member) => (
                <div key={member.id} className="rounded-lg border p-3 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span>{member.papel}</span>
                    <StatusBadge status={member.status} />
                  </div>
                  <p className="mt-1 break-all text-muted-foreground">
                    {member.clienteId}
                  </p>
                </div>
              ))}
            </div>
          </Card>
        </section>
      </div>
    </PageContainer>
  )
}
