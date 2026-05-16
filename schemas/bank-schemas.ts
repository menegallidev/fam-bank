import { z } from "zod"

import { onlyDigits, parseMoneyToCents, toApiDateTime } from "@/lib/formatters"

export const currencySchema = z.enum([
  "BRL",
  "USD",
  "EUR",
  "GBP",
  "JPY",
  "CAD",
  "AUD",
  "CHF",
  "CNY",
])

export const uuidSchema = z.string().trim().uuid("Informe um ID válido.")

export const moneyCentsSchema = z
  .string()
  .trim()
  .min(1, "Informe um valor.")
  .transform(parseMoneyToCents)
  .pipe(z.number().int().positive("Informe um valor maior que zero."))

export const optionalMoneyCentsSchema = z
  .string()
  .trim()
  .optional()
  .transform((value) => (value ? parseMoneyToCents(value) : undefined))

export const loginSchema = z.object({
  clienteId: uuidSchema,
  contaId: uuidSchema,
})

export const registerSchema = z.object({
  nome: z.string().trim().min(3, "Informe seu nome completo."),
  cpf: z
    .string()
    .trim()
    .transform(onlyDigits)
    .pipe(z.string().length(11, "CPF deve ter 11 dígitos.")),
  tipo: z.string().trim().min(2, "Informe o tipo da conta."),
  moeda: currencySchema,
  saldoInicialEmCentavos: optionalMoneyCentsSchema,
  limiteChequeEspecialEmCentavos: optionalMoneyCentsSchema,
})

export const openAccountSchema = z.object({
  clienteId: uuidSchema,
  tipo: z.string().trim().min(2, "Informe o tipo da conta."),
  moeda: currencySchema,
  saldoInicialEmCentavos: optionalMoneyCentsSchema,
  limiteChequeEspecialEmCentavos: optionalMoneyCentsSchema,
})

export const accountMovementSchema = z.object({
  valorEmCentavos: moneyCentsSchema,
  moeda: currencySchema,
})

export const statementFilterSchema = z
  .object({
    inicio: z.string().optional(),
    fim: z.string().optional(),
  })
  .refine(
    (data) => !data.inicio || !data.fim || data.inicio <= data.fim,
    "A data inicial deve ser anterior à data final."
  )

export const transferSchema = z.object({
  contaOrigemId: uuidSchema,
  contaDestinoId: uuidSchema,
  valorEmCentavos: moneyCentsSchema,
  moeda: currencySchema,
})

export const pixKeySchema = z.object({
  contaId: uuidSchema,
  tipo: z.string().trim().min(2, "Informe o tipo da chave."),
  valor: z.string().trim().min(3, "Informe o valor da chave."),
})

export const pixLookupSchema = z.object({
  valor: z.string().trim().min(3, "Informe a chave Pix."),
})

export const pixPayByKeySchema = z.object({
  contaOrigemId: uuidSchema,
  chaveDestino: z.string().trim().min(3, "Informe a chave de destino."),
  valorEmCentavos: moneyCentsSchema,
  moeda: currencySchema,
  descricao: z.string().trim().optional(),
})

export const pixGenerateQrCodeSchema = z.object({
  chaveDestino: z.string().trim().min(3, "Informe a chave de destino."),
  valorEmCentavos: moneyCentsSchema,
  moeda: currencySchema,
  descricao: z.string().trim().optional(),
  validadeEmMinutos: z.coerce
    .number()
    .int()
    .positive("Informe a validade.")
    .optional(),
})

export const pixPayQrCodeSchema = z.object({
  contaOrigemId: uuidSchema,
  payloadQrCode: z.string().trim().min(6, "Cole o payload do QR Code."),
  valorEmCentavos: moneyCentsSchema,
})

export const cardCreateSchema = z.object({
  contaId: uuidSchema,
  nomeImpresso: z.string().trim().min(2, "Informe o nome impresso."),
  bandeira: z.string().trim().min(2, "Informe a bandeira."),
  moeda: currencySchema,
  limiteEmCentavos: moneyCentsSchema,
  validadeEmMinutos: z.coerce
    .number()
    .int()
    .positive("Informe a validade em minutos."),
  maxUsos: z.coerce.number().int().positive("Informe a quantidade de usos."),
})

export const cardPurchaseSchema = z.object({
  cartaoId: uuidSchema,
  valorEmCentavos: moneyCentsSchema,
  moeda: currencySchema,
  descricao: z.string().trim().optional(),
})

export const vaultCreateSchema = z.object({
  clienteCriadorId: uuidSchema,
  nome: z.string().trim().min(2, "Informe o nome do cofre."),
  moeda: currencySchema,
})

export const vaultMovementSchema = z.object({
  cofreId: uuidSchema,
  contaOrigemId: uuidSchema.optional(),
  contaDestinoId: uuidSchema.optional(),
  valorEmCentavos: moneyCentsSchema,
  moeda: currencySchema,
  descricao: z.string().trim().optional(),
})

export const vaultMemberSchema = z.object({
  cofreId: uuidSchema,
  clienteId: uuidSchema,
  papel: z.string().trim().min(2, "Informe o papel do membro."),
})

export const loanSchema = z.object({
  contaId: uuidSchema,
  valorSolicitadoEmCentavos: moneyCentsSchema,
  quantidadeParcelas: z.coerce
    .number()
    .int()
    .min(1, "Informe ao menos 1 parcela."),
  moeda: currencySchema,
})

export const autoDebitSchema = z.object({
  contaPagadoraId: uuidSchema,
  contaRecebedoraId: uuidSchema,
  valorEmCentavos: moneyCentsSchema,
  moeda: currencySchema,
  descricao: z.string().trim().optional(),
  diaVencimento: z.coerce
    .number()
    .int()
    .min(1, "Dia mínimo: 1.")
    .max(28, "Use até o dia 28 para evitar vencimentos inválidos."),
})

export const scheduleSchema = z.object({
  tipo: z.string().trim().min(2, "Informe o tipo do agendamento."),
  contaOrigemId: uuidSchema,
  contaDestinoId: z.string().trim().optional(),
  chavePixDestino: z.string().trim().optional(),
  valorEmCentavos: moneyCentsSchema,
  moeda: currencySchema,
  descricao: z.string().trim().optional(),
  agendadoPara: z
    .string()
    .min(1, "Informe data e hora.")
    .transform(toApiDateTime),
})

export const investmentSchema = z.object({
  contaOrigemId: uuidSchema,
  contaInvestimentoId: uuidSchema,
  moeda: currencySchema,
  baseArredondamentoEmCentavos: moneyCentsSchema,
})

export const disputeOpenSchema = z.object({
  transacaoId: uuidSchema,
  solicitanteClienteId: uuidSchema,
  motivo: z.string().trim().min(3, "Informe o motivo."),
  detalhes: z.string().trim().optional(),
})

export const disputeDecisionSchema = z.object({
  contestacaoId: uuidSchema,
  analistaId: uuidSchema,
  parecer: z.string().trim().min(3, "Informe o parecer."),
})

export const disputeCancelSchema = z.object({
  contestacaoId: uuidSchema,
  solicitanteClienteId: uuidSchema,
  motivo: z.string().trim().min(3, "Informe o motivo."),
})

export const offlineTransferSchema = z.object({
  contaOrigemId: uuidSchema,
  contaDestinoId: uuidSchema,
  valorEmCentavos: moneyCentsSchema,
  moeda: currencySchema,
  descricao: z.string().trim().optional(),
})

export const offlinePixSchema = z.object({
  contaOrigemId: uuidSchema,
  chaveDestino: z.string().trim().min(3, "Informe a chave Pix."),
  valorEmCentavos: moneyCentsSchema,
  moeda: currencySchema,
  descricao: z.string().trim().optional(),
})

export const operationIdSchema = z.object({
  id: uuidSchema,
})

export const quotePairSchema = z.object({
  origem: currencySchema,
  destino: currencySchema,
})
