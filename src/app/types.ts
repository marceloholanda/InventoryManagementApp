export interface Produto {
  id: string;
  dataEntrada: string;
  arquivado: boolean;
  descricao: string;
  notaFiscal: string;
  quantitativo: number;
  limiteEstoqueBaixo: number;
  responsavel: string;
}

export type TipoMovimentacao = "entrada" | "saida" | "estorno";

export interface Movimentacao {
  id: string;
  productId: string;
  criadoEm: string;
  delta: number;
  dataSaida: string;
  observacao?: string;
  descricao: string;
  quantitativo: number;
  tipo: TipoMovimentacao;
  notaFiscal?: string;
  limiteEstoqueBaixo?: number;
  responsavel: string;
  motivo?: string;
  corrigida?: boolean;
  movimentoRelacionadoId?: string;
}

export interface NovaMovimentacao {
  dataSaida: string;
  observacao?: string;
  descricao: string;
  quantitativo: number;
  tipo: "entrada" | "saida";
  notaFiscal?: string;
  limiteEstoqueBaixo?: number;
  responsavel: string;
}

export interface Correcao {
  original_movement_id: string;
  replacement_movement_id: string;
  reversal_movement_id: string;
  reason: string;
  corrected_by: string;
  created_at: string;
}

export interface Inventario {
  produtos: Produto[];
  movimentos: Movimentacao[];
  correcoes: Correcao[];
}
