export type CurrencyCode =
  | "BRL"
  | "USD"
  | "EUR"
  | "GBP"
  | "JPY"
  | "CAD"
  | "AUD"
  | "CHF"
  | "CNY"

export type MaybeArray<T> = T | T[]

export type ApiErrorResponse = {
  codigo?: string
  mensagem?: string
}

export type ClienteResponse = {
  id: string
  nome: string
  cpf: string
  status: string
}

export type CriarClienteRequest = {
  nome?: string
  cpf?: string
}

export type ContaResponse = {
  id: string
  clienteId: string
  tipo: string
  moeda: CurrencyCode
  saldoEmCentavos: number
  limiteChequeEspecialEmCentavos: number
  status: string
}

export type AbrirContaRequest = {
  clienteId: string
  tipo: string
  moeda: CurrencyCode
  saldoInicialEmCentavos?: number
  limiteChequeEspecialEmCentavos?: number
}

export type DepositoRequest = {
  valorEmCentavos?: number
  moeda: CurrencyCode
}

export type SaqueRequest = DepositoRequest

export type SaldoResponse = {
  contaId: string
  saldoAtualEmCentavos: number
  moeda: CurrencyCode
}

export type TransferenciaRequest = {
  contaOrigemId: string
  contaDestinoId: string
  valorEmCentavos?: number
  moeda: CurrencyCode
}

export type TransacaoResponse = {
  id: string
  contaOrigemId?: string
  contaDestinoId?: string
  tipo: string
  valorEmCentavos: number
  moeda: CurrencyCode
  dataHora: string
  descricao?: string
}

export type ExtratoResponse = {
  contaId: string
  saldoAtualEmCentavos: number
  moeda: CurrencyCode
  transacoes: TransacaoResponse[]
}

export type CadastrarChavePixRequest = {
  contaId: string
  tipo: string
  valor?: string
}

export type ChavePixResponse = {
  id: string
  contaId: string
  tipo: string
  valor: string
  ativa: boolean
  criadaEm: string
}

export type GerarQrCodePixRequest = {
  chaveDestino?: string
  valorEmCentavos?: number
  moeda: CurrencyCode
  descricao?: string
  validadeEmMinutos?: number
}

export type QrCodePixResponse = {
  txId: string
  chaveDestino: string
  valorEmCentavos: number
  moeda: CurrencyCode
  descricao?: string
  expiraEm: string
  payloadCopiaECola: string
}

export type PagarPixPorChaveRequest = {
  contaOrigemId: string
  chaveDestino?: string
  valorEmCentavos?: number
  moeda: CurrencyCode
  descricao?: string
}

export type PagarPixPorQrCodeRequest = {
  contaOrigemId: string
  payloadQrCode?: string
  valorEmCentavos?: number
}

export type PagamentoPixResponse = {
  txId: string
  contaOrigemId: string
  contaDestinoId: string
  valorDebitadoEmCentavos: number
  moedaDebito: CurrencyCode
  valorCreditadoEmCentavos: number
  moedaCredito: CurrencyCode
  saldoOrigemAposEmCentavos: number
}

export type CriarCartaoVirtualTemporarioRequest = {
  contaId: string
  nomeImpresso?: string
  bandeira: string
  moeda: CurrencyCode
  limiteEmCentavos?: number
  validadeEmMinutos?: number
  maxUsos?: number
}

export type CartaoVirtualResponse = {
  id: string
  contaId: string
  numeroMascarado: string
  nomeImpresso: string
  bandeira: string
  moeda: CurrencyCode
  limiteTotalEmCentavos: number
  limiteDisponivelEmCentavos: number
  expiraEm: string
  criadoEm: string
  maxUsos: number
  usosRealizados: number
  status: string
}

export type AutorizarCompraCartaoVirtualRequest = {
  valorEmCentavos?: number
  moeda: CurrencyCode
  descricao?: string
}

export type CompraCartaoVirtualResponse = {
  cartaoId: string
  contaId: string
  valorAutorizadoEmCentavos: number
  moeda: CurrencyCode
  limiteDisponivelCartaoAposEmCentavos: number
  saldoContaAposEmCentavos: number
  statusCartaoApos: string
  dataHora: string
}

export type ProcessamentoExpiracaoCartaoVirtualResponse = {
  totalAnalisados: number
  expiradosMarcados: number
}

export type CriarCofreRequest = {
  clienteCriadorId: string
  nome?: string
  moeda: CurrencyCode
}

export type CofreResponse = {
  id: string
  clienteCriadorId: string
  nome: string
  moeda: CurrencyCode
  saldoEmCentavos: number
  criadoEm: string
  status: string
}

export type AporteCofreRequest = {
  contaOrigemId: string
  valorEmCentavos?: number
  moeda: CurrencyCode
  descricao?: string
}

export type SaqueCofreRequest = {
  contaDestinoId: string
  valorEmCentavos?: number
  moeda: CurrencyCode
  descricao?: string
}

export type MovimentacaoCofreResponse = {
  cofreId: string
  saldoCofreAposEmCentavos: number
  moeda: CurrencyCode
  saldoContaAposEmCentavos: number
  contaMovimentadaId: string
}

export type AdicionarMembroCofreRequest = {
  clienteId: string
  papel: string
}

export type MembroCofreResponse = {
  id: string
  cofreId: string
  clienteId: string
  papel: string
  criadoEm: string
  status: string
}

export type SimularEmprestimoRequest = {
  contaId: string
  valorSolicitadoEmCentavos?: number
  quantidadeParcelas?: number
  moeda: CurrencyCode
}

export type ContratarEmprestimoRequest = SimularEmprestimoRequest

export type SimulacaoEmprestimoResponse = {
  contaId: string
  moeda: CurrencyCode
  aprovado: boolean
  motivoNegativa?: string
  scoreInterno: number
  classeRisco: string
  taxaJurosMensalEmBasisPoints: number
  cetMensalEmBasisPoints: number
  valorSolicitadoEmCentavos: number
  quantidadeParcelas: number
  valorParcelaEmCentavos: number
  valorTotalEmCentavos: number
  jurosTotalEmCentavos: number
  rendaMensalEstimadaEmCentavos: number
  limitePreAprovadoEmCentavos: number
  parcelaMaximaPermitidaEmCentavos: number
  componentesScore: unknown[]
}

export type EmprestimoResponse = {
  id: string
  contaId: string
  moeda: CurrencyCode
  valorPrincipalEmCentavos: number
  quantidadeParcelas: number
  parcelasPagas: number
  valorParcelaEmCentavos: number
  valorTotalEmCentavos: number
  taxaJurosMensalEmBasisPoints: number
  cetMensalEmBasisPoints: number
  scoreInterno: number
  classeRisco: string
  dataContratacao: string
  proximoVencimento: string
  ultimaCobrancaProcessadaEm?: string
  status: string
}

export type ProcessamentoEmprestimoResponse = {
  contratosAnalisados: number
  parcelasPagas: number
  marcadosInadimplentes: number
  falhasInesperadas: number
}

export type CriarDebitoAutomaticoRequest = {
  contaPagadoraId: string
  contaRecebedoraId: string
  valorEmCentavos?: number
  moeda: CurrencyCode
  descricao?: string
  diaVencimento?: number
}

export type DebitoAutomaticoResponse = {
  id: string
  contaPagadoraId: string
  contaRecebedoraId: string
  valorEmCentavos: number
  moeda: CurrencyCode
  descricao?: string
  diaVencimento: number
  proximaExecucao: string
  criadoEm: string
  status: string
}

export type ProcessamentoDebitoAutomaticoResponse = {
  processados: number
  executados: number
  falharam: number
}

export type AgendarPagamentoRequest = {
  tipo: string
  contaOrigemId: string
  contaDestinoId?: string
  chavePixDestino?: string
  valorEmCentavos?: number
  moeda: CurrencyCode
  descricao?: string
  agendadoPara: string
}

export type AgendamentoResponse = {
  id: string
  tipo: string
  contaOrigemId: string
  contaDestinoId?: string
  chavePixDestino?: string
  valorEmCentavos: number
  moeda: CurrencyCode
  descricao?: string
  agendadoPara: string
  status: string
  criadoEm: string
  processadoEm?: string
  erroProcessamento?: string
}

export type ProcessamentoAgendamentosResponse = {
  processados: number
  executados: number
  falharam: number
}

export type CriarInvestimentoAutomaticoRequest = {
  contaOrigemId: string
  contaInvestimentoId: string
  moeda: CurrencyCode
  baseArredondamentoEmCentavos?: number
}

export type InvestimentoAutomaticoResponse = {
  id: string
  contaOrigemId: string
  contaInvestimentoId: string
  moeda: CurrencyCode
  baseArredondamentoEmCentavos: number
  criadoEm: string
  status: string
}

export type ProcessamentoInvestimentoAutomaticoResponse = {
  investimentosAtivos: number
  transacoesDebitoAnalisadas: number
  aportesEfetivados: number
  valorTotalAportadoEmCentavos: number
  falhas: number
}

export type AbrirContestacaoRequest = {
  transacaoId: string
  solicitanteClienteId: string
  motivo?: string
  detalhes?: string
}

export type AnalisarContestacaoRequest = {
  analistaId: string
  parecer?: string
}

export type CancelarContestacaoRequest = {
  solicitanteClienteId: string
  motivo?: string
}

export type ContestacaoResponse = {
  id: string
  transacaoId: string
  contaId: string
  solicitanteClienteId: string
  valorEmCentavos: number
  moeda: CurrencyCode
  motivo?: string
  detalhes?: string
  status: string
  criadoEm: string
  analisadoEm?: string
  analistaId?: string
  parecerAnalise?: string
  estornoTransacaoId?: string
}

export type EnfileirarTransferenciaOfflineRequest = {
  contaOrigemId: string
  contaDestinoId: string
  valorEmCentavos?: number
  moeda: CurrencyCode
  descricao?: string
}

export type EnfileirarPixChaveOfflineRequest = {
  contaOrigemId: string
  chaveDestino?: string
  valorEmCentavos?: number
  moeda: CurrencyCode
  descricao?: string
}

export type OperacaoOfflineResponse = {
  id: string
  tipo: string
  contaOrigemId: string
  contaDestinoId?: string
  chavePixDestino?: string
  valorEmCentavos: number
  moeda: CurrencyCode
  descricao?: string
  status: string
  criadoEm: string
  processadoEm?: string
  tentativas: number
  ultimoErro?: string
}

export type ProcessamentoOperacoesOfflineResponse = {
  totalProcessadas: number
  efetivadas: number
  falharam: number
}

export type CotacaoParResponse = {
  moedaOrigem: CurrencyCode
  moedaDestino: CurrencyCode
  taxa: number
  atualizadoEm: string
  fonte: string
}

export type MoedasSuportadasResponse = {
  moedas: CurrencyCode[]
}

export type CotacoesBaseResponse = {
  moedaBase: CurrencyCode
  taxas: Record<string, number>
  atualizadoEm: string
  fonte: string
}
