import { useState, type FormEvent } from "react";
import {
  Archive,
  ArrowDownLeft,
  ArrowUpRight,
  Pencil,
  Undo2,
} from "lucide-react";
import {
  campo,
  Janela,
  type Editor,
  type Salvar,
  type Contexto,
} from "./Shared";
import { api } from "../utils/api";
import {
  dataBR,
  fmt,
  hoje,
  horario,
  mensagem,
  tipos,
  unicos,
} from "../utils/painel";
import {
  normalizeDescription,
  quantityAfterCorrection,
} from "../utils/inventory";

const titulos = {
  entrada: "Registrar movimentação",
  saida: "Registrar movimentação",
  editar: "Editar produto",
  arquivar: "Arquivar produto",
  detalhe: "Detalhes do lançamento",
  cancelar: "Estornar lançamento",
  corrigir: "Corrigir lançamento",
};
const limite = 2147483647;

export function EditProdutoDialog({
  editor,
  fechar,
  salvar,
  produtos,
  movimentos,
  correcoes,
  editar,
  bloqueado,
}: Contexto & { editor: Editor; fechar: () => void; salvar: Salvar }) {
  const { modo } = editor;
  const [tipo, trocar] = useState<"entrada" | "saida">(
    modo === "saida" ? "saida" : "entrada",
  );
  const [id, escolher] = useState(
    ("produto" in editor && editor.produto?.id) || "",
  );
  const [erro, falhar] = useState("");
  const [ocupado, enviando] = useState(false);
  const [qtd, quantidade] = useState("");
  const [obs, anotar] = useState(
    "mov" in editor ? editor.mov.observacao || "" : "",
  );
  const m = "mov" in editor ? editor.mov : undefined;
  const p = produtos.find((item) => item.id === (m?.productId || id));
  const novo = id === "novo";
  const ativos = produtos.filter((item) => !item.arquivado);
  const responsaveis = unicos([
    ...movimentos.map((x) => x.responsavel),
    ...produtos.map((x) => x.responsavel),
  ]);
  const situacao =
    m &&
    correcoes.find((c) =>
      [
        c.original_movement_id,
        c.replacement_movement_id,
        c.reversal_movement_id,
      ].includes(m.id),
    );
  const anterior = movimentos.find(
    (x) => x.id === situacao?.original_movement_id,
  );
  const depois = movimentos.find(
    (x) => x.id === situacao?.replacement_movement_id,
  );
  const estorno =
    m?.corrigida &&
    movimentos.find(
      (x) => x.tipo === "estorno" && x.movimentoRelacionadoId === m.id,
    );
  const registrar = modo === "entrada" || modo === "saida";
  const revisar = modo === "corrigir" || modo === "cancelar";
  const reativar = modo === "arquivar" && p?.arquivado;
  const rotulo = registrar
    ? "Registrar " + (tipo === "entrada" ? "entrada" : "saída")
    : modo === "detalhe"
      ? "Salvar observação"
      : modo === "editar"
        ? "Salvar alterações"
        : modo === "arquivar"
          ? reativar
            ? "Reativar produto"
            : "Arquivar produto"
          : modo === "corrigir"
            ? "Registrar correção"
            : "Confirmar estorno";
  const alvo = tipo === "saida" ? -1 : 1;
  const saldo = registrar
    ? (p?.quantitativo || 0) + alvo * Number(qtd)
    : p && m
      ? p.quantitativo -
        m.delta +
        (modo === "corrigir" ? Math.sign(m.delta) * Number(qtd) : 0)
      : 0;

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (ocupado || bloqueado) return;
    const ler = campo(e);
    falhar("");
    enviando(true);
    try {
      const descricao = ler("descricao"),
        responsavel = ler("responsavel"),
        notaFiscal = ler("nota"),
        data = ler("data");
      const motivo = ler("motivo"),
        minimo = Number(ler("minimo"));
      if ((registrar || revisar) && !responsavel)
        throw new Error("Informe o responsável.");
      if ((novo || modo === "editar") && !descricao)
        throw new Error("Informe a descrição do produto.");
      if (revisar && !motivo) throw new Error("Informe o motivo.");
      if (registrar) {
        if (!p && !novo) throw new Error("Selecione o produto.");
        if (
          novo &&
          produtos.some(
            (item) =>
              normalizeDescription(item.descricao) ===
              normalizeDescription(descricao),
          )
        )
          throw new Error(
            "Já existe um produto com esse nome. Selecione-o na lista ou reative o cadastro arquivado.",
          );
        if (tipo === "entrada" && !notaFiscal)
          throw new Error("Informe a nota fiscal da entrada.");
        if (saldo < 0) throw new Error("Estoque insuficiente para essa saída.");
        const dados = {
          tipo,
          descricao: p?.descricao || descricao,
          quantitativo: Number(qtd),
          dataSaida: data,
          responsavel,
          notaFiscal: notaFiscal || undefined,
          observacao: obs,
          limiteEstoqueBaixo: minimo || 10,
        };
        await salvar(
          () =>
            p
              ? api.registrarMovimentacao(p.id, dados)
              : api.criarProdutoComEntrada(dados),
          tipos[tipo] + " registrada.",
        );
      } else if (modo === "editar" && p) {
        await salvar(
          () =>
            api.atualizarProduto({
              ...p,
              descricao,
              responsavel,
              notaFiscal,
              dataEntrada: data,
              limiteEstoqueBaixo: minimo,
            }),
          "Produto atualizado.",
        );
      } else if (modo === "arquivar" && p) {
        await salvar(
          () => api.arquivar(p.id, p.arquivado),
          p.arquivado ? "Produto reativado." : "Produto arquivado.",
        );
      } else if (m && modo === "detalhe") {
        await salvar(() => api.observar(m.id, obs), "Observação salva.");
      } else if (m && p && modo === "corrigir" && m.tipo !== "estorno") {
        if (+qtd === m.quantitativo)
          throw new Error("Informe uma quantidade diferente da original.");
        quantityAfterCorrection(p.quantitativo, m.tipo, m.quantitativo, +qtd);
        await salvar(
          () => api.corrigirMovimentacao(m.id, +qtd, motivo, responsavel),
          "Correção registrada com estorno.",
        );
      } else if (m && modo === "cancelar") {
        await salvar(
          () => api.cancelar(m.id, motivo, responsavel),
          "Estorno registrado.",
        );
      }
    } catch (err) {
      falhar(mensagem(err));
    } finally {
      enviando(false);
    }
  }

  return (
    <Janela
      titulo={reativar ? "Reativar produto" : titulos[modo]}
      fechar={fechar}
      ocupado={ocupado}
    >
      <form className="form editor" onSubmit={enviar}>
        <fieldset disabled={ocupado || bloqueado}>
          {registrar && (
            <>
              <div className="alternar">
                {(["entrada", "saida"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={tipo === t}
                    onClick={() => {
                      trocar(t);
                      falhar("");
                      if (novo) escolher("");
                    }}
                  >
                    {t === "entrada" ? <ArrowDownLeft /> : <ArrowUpRight />}
                    {tipos[t]}
                  </button>
                ))}
              </div>
              <label>
                Produto
                <select
                  required
                  name="produto"
                  value={id}
                  onChange={(e) => {
                    escolher(e.target.value);
                    falhar("");
                  }}
                >
                  <option value="" disabled>
                    Selecione um produto
                  </option>
                  {tipo === "entrada" && (
                    <option value="novo">+ Cadastrar novo produto</option>
                  )}
                  {ativos.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.descricao} · {fmt(x.quantitativo)} un.
                    </option>
                  ))}
                </select>
              </label>
            </>
          )}
          {(novo || modo === "editar") && (
            <label>
              Descrição do produto
              <input
                name="descricao"
                required
                defaultValue={p?.descricao}
                maxLength={240}
              />
            </label>
          )}
          {(registrar || modo === "editar") && (
            <div className="dupla">
              <label>
                {modo === "editar" ? "Primeira entrada" : "Data"}
                <input
                  type="date"
                  name="data"
                  min="0001-01-01"
                  max="9999-12-31"
                  required={registrar}
                  defaultValue={registrar ? hoje() : p?.dataEntrada}
                />
              </label>
              {registrar ? (
                <label>
                  Quantidade
                  <input
                    name="quantidade"
                    type="number"
                    inputMode="numeric"
                    value={qtd}
                    onChange={(e) => quantidade(e.target.value)}
                    required
                    step="1"
                    min="1"
                    max={limite}
                  />
                </label>
              ) : (
                <label>
                  Saldo atual
                  <input disabled value={fmt(p?.quantitativo || 0)} />
                </label>
              )}
            </div>
          )}
          {(modo === "editar" || (tipo === "entrada" && registrar)) && (
            <div className={novo || modo === "editar" ? "dupla" : ""}>
              <label>
                Nota fiscal
                <input
                  name="nota"
                  defaultValue={modo === "editar" ? p?.notaFiscal : ""}
                  required={registrar}
                  maxLength={120}
                />
              </label>
              {(novo || modo === "editar") && (
                <label>
                  Estoque mínimo
                  <input
                    type="number"
                    name="minimo"
                    defaultValue={p?.limiteEstoqueBaixo || 10}
                    required
                    min="1"
                    max={limite}
                    step="1"
                  />
                </label>
              )}
            </div>
          )}
          {p && modo === "arquivar" && (
            <p className="resumo">
              <strong>{p.descricao}</strong>
              <br />
              {reativar
                ? "O produto voltará à lista de ativos."
                : "O produto sairá da lista de ativos. Você poderá reativá-lo pelo filtro Arquivado."}{" "}
              O saldo de {fmt(p.quantitativo)} unidades e o histórico serão
              preservados.
            </p>
          )}
          {m && (
            <div className="resumo">
              <strong>{m.descricao}</strong>
              <p>
                {tipos[m.tipo]} · {fmt(m.quantitativo)} un. em{" "}
                {dataBR(m.dataSaida)}
              </p>
              <p>Responsável · {m.responsavel}</p>
              {m.notaFiscal && <p>Nota fiscal · {m.notaFiscal}</p>}
              <p>Registro · {horario(m.criadoEm)}</p>
              {m.motivo && <p>Motivo · {m.motivo}</p>}
              {situacao && (
                <p>
                  Correção de {anterior?.quantitativo} para{" "}
                  {depois?.quantitativo} un. por {situacao.corrected_by} em{" "}
                  {horario(situacao.created_at)}. {situacao.reason}
                </p>
              )}
              {!situacao && estorno && (
                <p>
                  Cancelado por {estorno.responsavel}. {estorno.motivo}
                </p>
              )}
            </div>
          )}
          {modo === "corrigir" && (
            <label>
              Nova quantidade
              <input
                name="quantidade"
                type="number"
                required
                min="1"
                max={limite}
                step="1"
                value={qtd}
                onChange={(e) => quantidade(e.target.value)}
              />
            </label>
          )}
          {revisar && (
            <label>
              Motivo do {modo === "corrigir" ? "ajuste" : "estorno"}
              <textarea name="motivo" required rows={2} maxLength={1500} />
            </label>
          )}
          {(registrar || revisar || modo === "editar") && (
            <>
              <label>
                Responsável
                <input
                  name="responsavel"
                  list="pessoas"
                  autoComplete="off"
                  defaultValue={modo === "editar" ? p?.responsavel : ""}
                  required={modo !== "editar"}
                  maxLength={180}
                />
              </label>
              <datalist id="pessoas">
                {responsaveis.map((v) => (
                  <option key={v} value={v} />
                ))}
              </datalist>
            </>
          )}
          {(registrar || modo === "detalhe") && (
            <label>
              Observação
              <textarea
                name="observacao"
                value={obs}
                onChange={(e) => anotar(e.target.value)}
                rows={2}
                maxLength={3000}
                placeholder="Opcional"
              />
            </label>
          )}
          {(registrar || revisar) &&
            (p || novo) &&
            (qtd || modo === "cancelar") && (
              <p className={saldo < 0 ? "aviso" : "resumo"}>
                {saldo < 0
                  ? "Estoque insuficiente para concluir."
                  : "Saldo após a operação · " + fmt(saldo) + " un."}
              </p>
            )}
          {modo === "cancelar" && (
            <p>
              O estorno anula o efeito do lançamento e preserva o histórico.
            </p>
          )}
          {modo === "detalhe" && m && !m.corrigida && m.tipo !== "estorno" && (
            <div className="acoes">
              <button
                type="button"
                className="sec"
                onClick={() => editar({ modo: "corrigir", mov: m })}
              >
                <Pencil />
                Corrigir
              </button>
              <button
                type="button"
                className="sec"
                onClick={() => editar({ modo: "cancelar", mov: m })}
              >
                <Undo2 />
                Estornar
              </button>
            </div>
          )}
          {modo === "editar" && p && (
            <button
              type="button"
              className="texto"
              onClick={() => editar({ modo: "arquivar", produto: p })}
            >
              <Archive />
              Arquivar produto
            </button>
          )}
        </fieldset>
        {erro && <p role="alert">{erro}</p>}
        <div className="formfim">
          <button
            type="button"
            className="sec"
            onClick={fechar}
            disabled={ocupado}
          >
            {modo === "detalhe" ? "Fechar" : "Cancelar"}
          </button>
          <button
            type="submit"
            className="primario"
            disabled={
              ocupado ||
              bloqueado ||
              (modo === "detalhe" && obs === (m?.observacao || "")) ||
              ((registrar || revisar) && saldo < 0)
            }
          >
            {ocupado ? "Salvando…" : rotulo}
          </button>
        </div>
      </form>
    </Janela>
  );
}
