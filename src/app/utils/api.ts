import { z } from "zod";
import { supabase } from "../lib/supabase";
import type {
  Movimentacao,
  NovaMovimentacao,
  Produto,
  Correcao,
} from "../types";

const productRowSchema = z.object({
  id: z.string().uuid(),
  description: z.string(),
  archived_at: z.string().nullable(),
  invoice_number: z.string().nullable(),
  quantity: z.number().int().nonnegative(),
  low_stock_limit: z.number().int().positive(),
  responsible: z.string().nullable(),
  first_entry_date: z.string().nullable(),
});

const movementRowSchema = z.object({
  id: z.string().uuid(),
  product_id: z.string().uuid(),
  happened_on: z.string(),
  delta: z.number().int(),
  created_at: z.string(),
  observation: z.string().nullable(),
  description_snapshot: z.string(),
  quantity: z.number().int().positive(),
  movement_type: z.enum(["entrada", "saida", "estorno"]),
  invoice_number: z.string().nullable(),
  responsible: z.string(),
  reason: z.string().nullable(),
  corrected_at: z.string().nullable(),
  related_movement_id: z.string().uuid().nullable(),
});

function unwrap<T>(data: T | null, error: { message: string } | null): T {
  if (error) throw new Error(error.message);
  if (data === null)
    throw new Error("O servidor não retornou os dados esperados.");
  return data;
}

function mapProduct(row: z.infer<typeof productRowSchema>): Produto {
  return {
    id: row.id,
    arquivado: Boolean(row.archived_at),
    dataEntrada: row.first_entry_date ?? "",
    descricao: row.description,
    notaFiscal: row.invoice_number ?? "",
    quantitativo: row.quantity,
    limiteEstoqueBaixo: row.low_stock_limit,
    responsavel: row.responsible ?? "",
  };
}

function mapMovement(row: z.infer<typeof movementRowSchema>): Movimentacao {
  return {
    id: row.id,
    productId: row.product_id,
    observacao: row.observation ?? "",
    criadoEm: row.created_at,
    delta: row.delta,
    dataSaida: row.happened_on,
    descricao: row.description_snapshot,
    quantitativo: row.quantity,
    tipo: row.movement_type,
    notaFiscal: row.invoice_number ?? undefined,
    responsavel: row.responsible,
    motivo: row.reason ?? undefined,
    corrigida: Boolean(row.corrected_at),
    movimentoRelacionadoId: row.related_movement_id ?? undefined,
  };
}

// Stable ordering lets us fetch the entire ledger beyond the Data API row limit.
async function pages<T>(
  read: (
    from: number,
    to: number,
  ) => PromiseLike<{
    data: T[] | null;
    error: { message: string } | null;
  }>,
): Promise<T[]> {
  const out: T[] = [];
  for (;;) {
    const { data, error } = await read(out.length, out.length + 499);
    const rows = unwrap(data, error);
    out.push(...rows);
    if (rows.length < 500) return out;
  }
}

export const api = {
  async getProdutos(): Promise<Produto[]> {
    const data = await pages((a, b) =>
      supabase
        .from("products")
        .select(
          "id, description, invoice_number, quantity, low_stock_limit, responsible, first_entry_date, archived_at",
        )
        .order("description")
        .order("id")
        .range(a, b),
    );
    return productRowSchema.array().parse(data).map(mapProduct);
  },

  async getMovimentacoes(): Promise<Movimentacao[]> {
    const data = await pages((a, b) =>
      supabase
        .from("inventory_movements")
        .select(
          "id, product_id, happened_on, description_snapshot, quantity, delta, movement_type, invoice_number, responsible, reason, corrected_at, related_movement_id, observation, created_at",
        )
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .range(a, b),
    );
    return movementRowSchema.array().parse(data).map(mapMovement);
  },

  async getCorrecoes(): Promise<Correcao[]> {
    return pages<Correcao>((a, b) =>
      supabase
        .from("inventory_corrections")
        .select(
          "original_movement_id, replacement_movement_id, reversal_movement_id, reason, corrected_by, created_at",
        )
        .order("id")
        .range(a, b),
    );
  },

  async arquivar(id: string, restaurar: boolean) {
    const { error } = await supabase.rpc(
      restaurar ? "restore_inventory_product" : "archive_inventory_product",
      { p_product_id: id },
    );
    if (error) throw new Error(error.message);
  },

  async cancelar(id: string, motivo: string, responsavel: string) {
    const { error } = await supabase.rpc("cancel_inventory_movement", {
      p_movement_id: id,
      p_reason: motivo,
      p_responsible: responsavel,
    });
    if (error) throw new Error(error.message);
  },

  async observar(id: string, observacao: string) {
    const { data, error } = await supabase
      .from("inventory_movements")
      .update({ observation: observacao.trim() || null })
      .eq("id", id)
      .select("id")
      .single();
    unwrap(data, error);
  },

  async registrarMovimentacao(
    productId: string,
    movimento: NovaMovimentacao,
  ): Promise<void> {
    const { error } = await supabase.rpc("register_inventory_movement", {
      p_product_id: productId,
      p_movement_type: movimento.tipo,
      p_quantity: movimento.quantitativo,
      p_happened_on: movimento.dataSaida,
      p_responsible: movimento.responsavel,
      p_invoice_number: movimento.notaFiscal ?? null,
      p_observation: movimento.observacao?.trim() || null,
    });
    if (error) throw new Error(error.message);
  },

  async criarProdutoComEntrada(movimento: NovaMovimentacao): Promise<void> {
    const { error } = await supabase.rpc("create_product_with_initial_stock", {
      p_description: movimento.descricao,
      p_quantity: movimento.quantitativo,
      p_happened_on: movimento.dataSaida,
      p_responsible: movimento.responsavel,
      p_invoice_number: movimento.notaFiscal ?? null,
      p_observation: movimento.observacao?.trim() || null,
      p_low_stock_limit: movimento.limiteEstoqueBaixo ?? 10,
    });
    if (error) throw new Error(error.message);
  },

  async corrigirMovimentacao(
    movementId: string,
    newQuantity: number,
    reason: string,
    responsible: string,
  ): Promise<void> {
    const { error } = await supabase.rpc("correct_inventory_movement", {
      p_movement_id: movementId,
      p_new_quantity: newQuantity,
      p_reason: reason,
      p_responsible: responsible,
    });
    if (error) throw new Error(error.message);
  },

  async atualizarProduto(produto: Produto): Promise<void> {
    const { data, error } = await supabase
      .from("products")
      .update({
        description: produto.descricao.trim(),
        invoice_number: produto.notaFiscal.trim() || null,
        low_stock_limit: produto.limiteEstoqueBaixo,
        responsible: produto.responsavel.trim() || null,
        first_entry_date: produto.dataEntrada || null,
      })
      .eq("id", produto.id)
      .select("id")
      .single();
    unwrap(data, error);
  },
};
