"use client"

import { formResolver } from "@/lib/form-resolver"
import { CreditCard, Search, ShieldOff, ShieldCheck } from "lucide-react"
import * as React from "react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"

import { CardPreview } from "@/components/bank/card-preview"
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
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { useBankSession } from "@/hooks/use-bank-session"
import { getApiErrorMessage } from "@/lib/api"
import { CARD_BRANDS, CURRENCIES } from "@/lib/constants"
import { formatDateTime, formatMoney, normalizeList } from "@/lib/formatters"
import { cardService } from "@/services/card-service"
import {
  cardCreateSchema,
  cardPurchaseSchema,
  uuidSchema,
} from "@/schemas/bank-schemas"
import type {
  CartaoVirtualResponse,
  CompraCartaoVirtualResponse,
  ProcessamentoExpiracaoCartaoVirtualResponse,
} from "@/types/api"

const cardLookupSchema = z.object({
  cartaoId: uuidSchema,
})

type CardCreateInput = z.input<typeof cardCreateSchema>
type CardPurchaseInput = z.input<typeof cardPurchaseSchema>
type CardLookupInput = z.input<typeof cardLookupSchema>

export default function CardsPage() {
  const { session } = useBankSession()
  const [cards, setCards] = React.useState<CartaoVirtualResponse[]>([])
  const [lookupCard, setLookupCard] =
    React.useState<CartaoVirtualResponse | null>(null)
  const [purchase, setPurchase] =
    React.useState<CompraCartaoVirtualResponse | null>(null)
  const [expiration, setExpiration] =
    React.useState<ProcessamentoExpiracaoCartaoVirtualResponse | null>(null)
  const [isLoading, setIsLoading] = React.useState(true)
  const [submitting, setSubmitting] = React.useState<string | null>(null)

  const createForm = useForm<CardCreateInput>({
    resolver: formResolver(cardCreateSchema),
    defaultValues: {
      contaId: session?.contaId ?? "",
      nomeImpresso: "",
      bandeira: "VISA",
      moeda: "BRL",
      limiteEmCentavos: "",
      validadeEmMinutos: 60,
      maxUsos: 3,
    },
  })
  const purchaseForm = useForm<CardPurchaseInput>({
    resolver: formResolver(cardPurchaseSchema),
    defaultValues: {
      cartaoId: "",
      valorEmCentavos: "",
      moeda: "BRL",
      descricao: "",
    },
  })
  const lookupForm = useForm<CardLookupInput>({
    resolver: formResolver(cardLookupSchema),
    defaultValues: { cartaoId: "" },
  })

  const load = React.useCallback(async () => {
    if (!session) {
      return
    }

    setIsLoading(true)

    try {
      const result = await cardService.listVirtualByAccount(session.contaId)
      setCards(normalizeList(result))
      createForm.setValue("contaId", session.contaId)
    } catch (err) {
      toast.error(getApiErrorMessage(err))
      setCards([])
    } finally {
      setIsLoading(false)
    }
  }, [createForm, session])

  React.useEffect(() => {
    void load()
  }, [load])

  async function createCard(values: CardCreateInput) {
    const parsed = cardCreateSchema.parse(values)
    setSubmitting("create")

    try {
      await cardService.createVirtual(parsed)
      toast.success("Cartão virtual criado.")
      createForm.reset({
        contaId: session?.contaId ?? "",
        nomeImpresso: "",
        bandeira: parsed.bandeira,
        moeda: parsed.moeda,
        limiteEmCentavos: "",
        validadeEmMinutos: 60,
        maxUsos: 3,
      })
      await load()
    } catch (err) {
      toast.error(getApiErrorMessage(err))
    } finally {
      setSubmitting(null)
    }
  }

  async function changeStatus(id: string, action: "block" | "unblock") {
    setSubmitting(id)

    try {
      await (action === "block"
        ? cardService.blockVirtual(id)
        : cardService.unblockVirtual(id))
      toast.success(
        action === "block" ? "Cartão bloqueado." : "Cartão desbloqueado."
      )
      await load()
    } catch (err) {
      toast.error(getApiErrorMessage(err))
    } finally {
      setSubmitting(null)
    }
  }

  async function authorizePurchase(values: CardPurchaseInput) {
    const parsed = cardPurchaseSchema.parse(values)
    setSubmitting("purchase")

    try {
      const result = await cardService.authorizePurchase(parsed.cartaoId, {
        valorEmCentavos: parsed.valorEmCentavos,
        moeda: parsed.moeda,
        descricao: parsed.descricao,
      })
      setPurchase(result)
      toast.success("Compra autorizada.")
      await load()
    } catch (err) {
      toast.error(getApiErrorMessage(err))
    } finally {
      setSubmitting(null)
    }
  }

  async function lookup(values: CardLookupInput) {
    const parsed = cardLookupSchema.parse(values)
    setSubmitting("lookup")

    try {
      const result = await cardService.getVirtualById(parsed.cartaoId)
      setLookupCard(result)
      toast.success("Cartão encontrado.")
    } catch (err) {
      setLookupCard(null)
      toast.error(getApiErrorMessage(err))
    } finally {
      setSubmitting(null)
    }
  }

  async function processExpiration() {
    setSubmitting("expiration")

    try {
      const result = await cardService.processExpiration()
      setExpiration(result)
      toast.success("Expiração processada.")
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
      title="Cartões virtuais"
      subtitle="Criação, consulta, bloqueio, desbloqueio, compras e expiração de cartões temporários."
      actions={
        <Button
          type="button"
          variant="outline"
          onClick={() => void processExpiration()}
          disabled={submitting === "expiration"}
        >
          Processar expiração
        </Button>
      }
    >
      <div className="grid gap-5 xl:grid-cols-[1fr_0.9fr]">
        <section className="space-y-4">
          <SectionTitle title="Seus cartões" />
          {cards.length === 0 ? (
            <EmptyState
              icon={CreditCard}
              title="Nenhum cartão virtual"
              description="Crie um cartão temporário para compras com limite e usos controlados."
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {cards.map((card) => (
                <div key={card.id} className="space-y-3">
                  <CardPreview card={card} />
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => void changeStatus(card.id, "block")}
                      disabled={submitting === card.id}
                    >
                      <ShieldOff />
                      Bloquear
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => void changeStatus(card.id, "unblock")}
                      disabled={submitting === card.id}
                    >
                      <ShieldCheck />
                      Desbloquear
                    </Button>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    className="w-full"
                    onClick={() => purchaseForm.setValue("cartaoId", card.id)}
                  >
                    Usar neste cartão
                  </Button>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="space-y-4">
          <Card className="p-4">
            <SectionTitle title="Criar cartão" />
            <form
              className="mt-4 space-y-3"
              onSubmit={createForm.handleSubmit(createCard)}
            >
              <FormInput
                label="Conta"
                error={createForm.formState.errors.contaId?.message}
                {...createForm.register("contaId")}
              />
              <FormInput
                label="Nome impresso"
                error={createForm.formState.errors.nomeImpresso?.message}
                {...createForm.register("nomeImpresso")}
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <FormSelect
                  label="Bandeira"
                  error={createForm.formState.errors.bandeira?.message}
                  {...createForm.register("bandeira")}
                >
                  {CARD_BRANDS.map((brand) => (
                    <option key={brand} value={brand}>
                      {brand}
                    </option>
                  ))}
                </FormSelect>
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
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <MoneyInput
                  label="Limite"
                  error={createForm.formState.errors.limiteEmCentavos?.message}
                  {...createForm.register("limiteEmCentavos")}
                />
                <FormInput
                  label="Validade"
                  type="number"
                  error={createForm.formState.errors.validadeEmMinutos?.message}
                  {...createForm.register("validadeEmMinutos")}
                />
                <FormInput
                  label="Usos"
                  type="number"
                  error={createForm.formState.errors.maxUsos?.message}
                  {...createForm.register("maxUsos")}
                />
              </div>
              <Button
                type="submit"
                className="w-full"
                disabled={submitting === "create"}
              >
                Criar cartão virtual
              </Button>
            </form>
          </Card>

          <Card className="p-4">
            <SectionTitle title="Autorizar compra" />
            <form
              className="mt-4 space-y-3"
              onSubmit={purchaseForm.handleSubmit(authorizePurchase)}
            >
              <FormInput
                label="ID do cartão"
                error={purchaseForm.formState.errors.cartaoId?.message}
                {...purchaseForm.register("cartaoId")}
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <MoneyInput
                  label="Valor"
                  error={purchaseForm.formState.errors.valorEmCentavos?.message}
                  {...purchaseForm.register("valorEmCentavos")}
                />
                <FormSelect
                  label="Moeda"
                  error={purchaseForm.formState.errors.moeda?.message}
                  {...purchaseForm.register("moeda")}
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
                error={purchaseForm.formState.errors.descricao?.message}
                {...purchaseForm.register("descricao")}
              />
              <Button
                type="submit"
                className="w-full"
                disabled={submitting === "purchase"}
              >
                Autorizar compra
              </Button>
            </form>
            {purchase ? (
              <div className="mt-4 rounded-lg border p-3">
                <InfoRow
                  label="Valor autorizado"
                  value={formatMoney(
                    purchase.valorAutorizadoEmCentavos,
                    purchase.moeda
                  )}
                />
                <InfoRow
                  label="Limite após"
                  value={formatMoney(
                    purchase.limiteDisponivelCartaoAposEmCentavos,
                    purchase.moeda
                  )}
                />
                <InfoRow
                  label="Saldo após"
                  value={formatMoney(
                    purchase.saldoContaAposEmCentavos,
                    purchase.moeda
                  )}
                />
                <InfoRow
                  label="Data"
                  value={formatDateTime(purchase.dataHora)}
                />
              </div>
            ) : null}
          </Card>

          <Card className="p-4">
            <SectionTitle title="Buscar cartão" />
            <form
              className="mt-4 space-y-3"
              onSubmit={lookupForm.handleSubmit(lookup)}
            >
              <FormInput
                label="ID do cartão"
                error={lookupForm.formState.errors.cartaoId?.message}
                {...lookupForm.register("cartaoId")}
              />
              <Button type="submit" variant="outline" className="w-full">
                <Search />
                Buscar cartão
              </Button>
            </form>
            {lookupCard ? (
              <div className="mt-4">
                <CardPreview card={lookupCard} />
              </div>
            ) : null}
            {expiration ? (
              <div className="mt-4 rounded-lg border bg-muted/40 p-3 text-sm">
                {expiration.totalAnalisados} analisados;{" "}
                {expiration.expiradosMarcados} expirados marcados.
              </div>
            ) : null}
          </Card>
        </section>
      </div>
    </PageContainer>
  )
}
