"use client"

import { formResolver } from "@/lib/form-resolver"
import { Copy, KeyRound, QrCode, Search, Send } from "lucide-react"
import * as React from "react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import type { z } from "zod"

import {
  FormInput,
  FormSelect,
  FormTextarea,
  MoneyInput,
} from "@/components/bank/form-field"
import { InfoRow } from "@/components/bank/info-row"
import { PageContainer } from "@/components/bank/page-container"
import { SectionTitle } from "@/components/bank/section-title"
import { StatusBadge } from "@/components/bank/status-badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { useBankSession } from "@/hooks/use-bank-session"
import { getApiErrorMessage } from "@/lib/api"
import { CURRENCIES, PIX_KEY_TYPES } from "@/lib/constants"
import { formatDateTime, formatMoney } from "@/lib/formatters"
import {
  getStoredPixKeys,
  replaceStoredPixKeys,
  upsertStoredPixKey,
} from "@/lib/pix-key-store"
import { pixService } from "@/services/pix-service"
import {
  pixGenerateQrCodeSchema,
  pixKeySchema,
  pixLookupSchema,
  pixPayByKeySchema,
  pixPayQrCodeSchema,
} from "@/schemas/bank-schemas"
import type {
  ChavePixResponse,
  PagamentoPixResponse,
  QrCodePixResponse,
} from "@/types/api"

type PixKeyInput = z.input<typeof pixKeySchema>
type PixLookupInput = z.input<typeof pixLookupSchema>
type PixPayByKeyInput = z.input<typeof pixPayByKeySchema>
type PixGenerateQrInput = z.input<typeof pixGenerateQrCodeSchema>
type PixPayQrInput = z.input<typeof pixPayQrCodeSchema>

export default function PixPage() {
  const { session } = useBankSession()
  const [submitting, setSubmitting] = React.useState<string | null>(null)
  const [createdKey, setCreatedKey] = React.useState<ChavePixResponse | null>(
    null
  )
  const [savedKeys, setSavedKeys] = React.useState<ChavePixResponse[]>([])
  const [foundKey, setFoundKey] = React.useState<ChavePixResponse | null>(null)
  const [qrCode, setQrCode] = React.useState<QrCodePixResponse | null>(null)
  const [payment, setPayment] = React.useState<PagamentoPixResponse | null>(
    null
  )

  const keyForm = useForm<PixKeyInput>({
    resolver: formResolver(pixKeySchema),
    defaultValues: { contaId: session?.contaId ?? "", tipo: "CPF", valor: "" },
  })
  const lookupForm = useForm<PixLookupInput>({
    resolver: formResolver(pixLookupSchema),
    defaultValues: { valor: "" },
  })
  const payKeyForm = useForm<PixPayByKeyInput>({
    resolver: formResolver(pixPayByKeySchema),
    defaultValues: {
      contaOrigemId: session?.contaId ?? "",
      chaveDestino: "",
      valorEmCentavos: "",
      moeda: "BRL",
      descricao: "",
    },
  })
  const qrForm = useForm<PixGenerateQrInput>({
    resolver: formResolver(pixGenerateQrCodeSchema),
    defaultValues: {
      chaveDestino: "",
      valorEmCentavos: "",
      moeda: "BRL",
      descricao: "",
      validadeEmMinutos: 30,
    },
  })
  const payQrForm = useForm<PixPayQrInput>({
    resolver: formResolver(pixPayQrCodeSchema),
    defaultValues: {
      contaOrigemId: session?.contaId ?? "",
      payloadQrCode: "",
      valorEmCentavos: "",
    },
  })

  React.useEffect(() => {
    if (session?.contaId) {
      keyForm.setValue("contaId", session.contaId)
      payKeyForm.setValue("contaOrigemId", session.contaId)
      payQrForm.setValue("contaOrigemId", session.contaId)
    }
  }, [keyForm, payKeyForm, payQrForm, session])

  React.useEffect(() => {
    if (!session?.contaId) {
      return
    }

    let cancelled = false
    const storedKeys = getStoredPixKeys(session.contaId)
    setSavedKeys(storedKeys)

    async function refreshStoredKeys() {
      const refreshed = await Promise.all(
        storedKeys.map(async (key) => {
          try {
            return await pixService.getKey(key.valor)
          } catch {
            return key
          }
        })
      )

      if (!cancelled && session?.contaId) {
        setSavedKeys(refreshed)
        replaceStoredPixKeys(session.contaId, refreshed)
      }
    }

    void refreshStoredKeys()

    return () => {
      cancelled = true
    }
  }, [session?.contaId])

  async function registerKey(values: PixKeyInput) {
    const parsed = pixKeySchema.parse(values)
    setSubmitting("key")

    try {
      const result = await pixService.registerKey(parsed)
      setCreatedKey(result)
      setSavedKeys(upsertStoredPixKey(result))
      toast.success("Chave Pix cadastrada.")
    } catch (err) {
      toast.error(getApiErrorMessage(err))
    } finally {
      setSubmitting(null)
    }
  }

  async function lookup(values: PixLookupInput) {
    const parsed = pixLookupSchema.parse(values)
    setSubmitting("lookup")

    try {
      const result = await pixService.getKey(parsed.valor)
      setFoundKey(result)
      if (result.contaId === session?.contaId) {
        setSavedKeys(upsertStoredPixKey(result))
      }
      toast.success("Chave encontrada.")
    } catch (err) {
      setFoundKey(null)
      toast.error(getApiErrorMessage(err))
    } finally {
      setSubmitting(null)
    }
  }

  async function payByKey(values: PixPayByKeyInput) {
    const parsed = pixPayByKeySchema.parse(values)
    setSubmitting("pay-key")

    try {
      const result = await pixService.payByKey(parsed)
      setPayment(result)
      toast.success("Pix enviado.")
    } catch (err) {
      toast.error(getApiErrorMessage(err))
    } finally {
      setSubmitting(null)
    }
  }

  async function generateQr(values: PixGenerateQrInput) {
    const parsed = pixGenerateQrCodeSchema.parse(values)
    setSubmitting("qr")

    try {
      const result = await pixService.generateQrCode(parsed)
      setQrCode(result)
      payQrForm.setValue("payloadQrCode", result.payloadCopiaECola)
      toast.success("QR Code Pix gerado.")
    } catch (err) {
      toast.error(getApiErrorMessage(err))
    } finally {
      setSubmitting(null)
    }
  }

  async function payQr(values: PixPayQrInput) {
    const parsed = pixPayQrCodeSchema.parse(values)
    setSubmitting("pay-qr")

    try {
      const result = await pixService.payByQrCode(parsed)
      setPayment(result)
      toast.success("Pix via QR Code pago.")
    } catch (err) {
      toast.error(getApiErrorMessage(err))
    } finally {
      setSubmitting(null)
    }
  }

  async function copyPayload() {
    if (!qrCode?.payloadCopiaECola) {
      return
    }

    await navigator.clipboard.writeText(qrCode.payloadCopiaECola)
    toast.success("Payload copiado.")
  }

  return (
    <PageContainer
      title="Pix"
      subtitle="Cadastro de chaves, pagamentos por chave, geração e pagamento via QR Code."
    >
      <div className="grid gap-5 xl:grid-cols-[0.9fr_1.1fr]">
        <section className="space-y-5">
          <Card className="p-4">
            <SectionTitle title="Cadastrar chave" />
            <form
              className="mt-4 space-y-3"
              onSubmit={keyForm.handleSubmit(registerKey)}
            >
              <FormInput
                label="Conta"
                error={keyForm.formState.errors.contaId?.message}
                {...keyForm.register("contaId")}
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <FormSelect
                  label="Tipo"
                  error={keyForm.formState.errors.tipo?.message}
                  {...keyForm.register("tipo")}
                >
                  {PIX_KEY_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </FormSelect>
                <FormInput
                  label="Valor"
                  error={keyForm.formState.errors.valor?.message}
                  {...keyForm.register("valor")}
                />
              </div>
              <Button
                type="submit"
                className="w-full"
                disabled={submitting === "key"}
              >
                <KeyRound />
                {submitting === "key" ? "Cadastrando..." : "Cadastrar chave"}
              </Button>
            </form>
            {createdKey ? (
              <div className="mt-4 rounded-lg border p-3">
                <div className="mb-2 flex items-center justify-between">
                  <p className="font-medium">{createdKey.valor}</p>
                  <StatusBadge
                    status={createdKey.ativa ? "ATIVA" : "INATIVA"}
                  />
                </div>
                <InfoRow label="Tipo" value={createdKey.tipo} />
                <InfoRow
                  label="Criada em"
                  value={formatDateTime(createdKey.criadaEm)}
                />
              </div>
            ) : null}
            {savedKeys.length > 0 ? (
              <div className="mt-4 space-y-2">
                <SectionTitle title="Chaves cadastradas" />
                {savedKeys.map((key) => (
                  <button
                    key={key.id}
                    type="button"
                    className="w-full rounded-lg border p-3 text-left transition hover:bg-muted/60"
                    onClick={() => {
                      payKeyForm.setValue("chaveDestino", key.valor)
                      qrForm.setValue("chaveDestino", key.valor)
                    }}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">
                          {key.valor}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {key.tipo} · {formatDateTime(key.criadaEm)}
                        </p>
                      </div>
                      <StatusBadge status={key.ativa ? "ATIVA" : "INATIVA"} />
                    </div>
                  </button>
                ))}
              </div>
            ) : null}
          </Card>

          <Card className="p-4">
            <SectionTitle title="Buscar chave" />
            <form
              className="mt-4 space-y-3"
              onSubmit={lookupForm.handleSubmit(lookup)}
            >
              <FormInput
                label="Chave Pix"
                error={lookupForm.formState.errors.valor?.message}
                {...lookupForm.register("valor")}
              />
              <Button
                type="submit"
                variant="outline"
                className="w-full"
                disabled={submitting === "lookup"}
              >
                <Search />
                Buscar chave
              </Button>
            </form>
            {foundKey ? (
              <div className="mt-4 rounded-lg border p-3">
                <InfoRow label="Conta" value={foundKey.contaId} compact />
                <InfoRow label="Tipo" value={foundKey.tipo} />
                <InfoRow label="Valor" value={foundKey.valor} />
              </div>
            ) : null}
          </Card>

          {payment ? (
            <Card className="p-4">
              <SectionTitle title="Último pagamento Pix" />
              <div className="mt-2">
                <InfoRow label="TX ID" value={payment.txId} compact />
                <InfoRow
                  label="Destino"
                  value={payment.contaDestinoId}
                  compact
                />
                <InfoRow
                  label="Debitado"
                  value={formatMoney(
                    payment.valorDebitadoEmCentavos,
                    payment.moedaDebito
                  )}
                />
                <InfoRow
                  label="Saldo após"
                  value={formatMoney(
                    payment.saldoOrigemAposEmCentavos,
                    payment.moedaDebito
                  )}
                />
              </div>
            </Card>
          ) : null}
        </section>

        <section className="space-y-5">
          <Card className="p-4">
            <SectionTitle title="Pagar por chave" />
            <form
              className="mt-4 space-y-3"
              onSubmit={payKeyForm.handleSubmit(payByKey)}
            >
              <FormInput
                label="Conta origem"
                error={payKeyForm.formState.errors.contaOrigemId?.message}
                {...payKeyForm.register("contaOrigemId")}
              />
              <FormInput
                label="Chave destino"
                error={payKeyForm.formState.errors.chaveDestino?.message}
                {...payKeyForm.register("chaveDestino")}
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <MoneyInput
                  label="Valor"
                  error={payKeyForm.formState.errors.valorEmCentavos?.message}
                  {...payKeyForm.register("valorEmCentavos")}
                />
                <FormSelect
                  label="Moeda"
                  error={payKeyForm.formState.errors.moeda?.message}
                  {...payKeyForm.register("moeda")}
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
                error={payKeyForm.formState.errors.descricao?.message}
                {...payKeyForm.register("descricao")}
              />
              <Button
                type="submit"
                className="w-full"
                disabled={submitting === "pay-key"}
              >
                <Send />
                {submitting === "pay-key" ? "Pagando..." : "Pagar por chave"}
              </Button>
            </form>
          </Card>

          <Card className="p-4">
            <SectionTitle title="Gerar QR Code" />
            <form
              className="mt-4 space-y-3"
              onSubmit={qrForm.handleSubmit(generateQr)}
            >
              <FormInput
                label="Chave destino"
                error={qrForm.formState.errors.chaveDestino?.message}
                {...qrForm.register("chaveDestino")}
              />
              <div className="grid gap-3 sm:grid-cols-3">
                <MoneyInput
                  label="Valor"
                  error={qrForm.formState.errors.valorEmCentavos?.message}
                  {...qrForm.register("valorEmCentavos")}
                />
                <FormSelect
                  label="Moeda"
                  error={qrForm.formState.errors.moeda?.message}
                  {...qrForm.register("moeda")}
                >
                  {CURRENCIES.map((currency) => (
                    <option key={currency} value={currency}>
                      {currency}
                    </option>
                  ))}
                </FormSelect>
                <FormInput
                  label="Validade"
                  type="number"
                  error={qrForm.formState.errors.validadeEmMinutos?.message}
                  {...qrForm.register("validadeEmMinutos")}
                />
              </div>
              <FormTextarea
                label="Descrição"
                error={qrForm.formState.errors.descricao?.message}
                {...qrForm.register("descricao")}
              />
              <Button
                type="submit"
                variant="outline"
                className="w-full"
                disabled={submitting === "qr"}
              >
                <QrCode />
                Gerar QR Code
              </Button>
            </form>
            {qrCode ? (
              <div className="mt-4 rounded-lg border p-3">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <p className="font-medium">Payload copia e cola</p>
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="outline"
                    onClick={copyPayload}
                    aria-label="Copiar payload"
                  >
                    <Copy />
                  </Button>
                </div>
                <p className="rounded-lg bg-muted p-3 font-mono text-xs break-all">
                  {qrCode.payloadCopiaECola}
                </p>
                <InfoRow
                  label="Expira em"
                  value={formatDateTime(qrCode.expiraEm)}
                />
              </div>
            ) : null}
          </Card>

          <Card className="p-4">
            <SectionTitle title="Pagar QR Code" />
            <form
              className="mt-4 space-y-3"
              onSubmit={payQrForm.handleSubmit(payQr)}
            >
              <FormInput
                label="Conta origem"
                error={payQrForm.formState.errors.contaOrigemId?.message}
                {...payQrForm.register("contaOrigemId")}
              />
              <FormTextarea
                label="Payload"
                error={payQrForm.formState.errors.payloadQrCode?.message}
                {...payQrForm.register("payloadQrCode")}
              />
              <MoneyInput
                label="Valor"
                error={payQrForm.formState.errors.valorEmCentavos?.message}
                {...payQrForm.register("valorEmCentavos")}
              />
              <Button
                type="submit"
                className="w-full"
                disabled={submitting === "pay-qr"}
              >
                Pagar QR Code
              </Button>
            </form>
          </Card>
        </section>
      </div>
    </PageContainer>
  )
}
