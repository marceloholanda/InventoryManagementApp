import { useState } from "react";
import { Download, Search, ChevronRight, Plus } from "lucide-react";
import {
  buscar,
  csv,
  dataBR,
  filtrarMes,
  fmt,
  mesNome,
  tipos,
  unicos,
} from "../utils/painel";
import { RodapeLista, type Contexto, type Lista } from "./Shared";

export function PainelMovimentacao({
  movimentos,
  produtos,
  correcoes,
  filtro,
  editar,
  bloqueado,
}: Contexto & { filtro: Lista }) {
  const [termo, busca] = useState(filtro.termo || "");
  const [id, produto] = useState(filtro.produto || "");
  const [resp, pessoa] = useState(filtro.pessoa || "");
  const [tipo, trocar] = useState(filtro.tipo || "");
  const [mes, periodo] = useState(filtro.mes || "");
  const [inicio, de] = useState("");
  const [fim, ate] = useState("");
  const [status, mudar] = useState(filtro.status || "");
  const [pagina, paginar] = useState(1);
  const corrigidos = new Set(correcoes.map((c) => c.original_movement_id));
  const situacao = (m: (typeof movimentos)[number]) =>
    m.corrigida
      ? corrigidos.has(m.id)
        ? "Corrigido"
        : "Cancelado"
      : m.tipo === "estorno"
        ? "Estorno"
        : m.movimentoRelacionadoId
          ? "Substituto"
          : "Válido";
  const lista = movimentos.filter(
    (m) =>
      (!id || id === m.productId) &&
      (!tipo || m.tipo === tipo) &&
      (!resp || resp === m.responsavel) &&
      (!mes || filtrarMes(m.dataSaida) === mes) &&
      (!inicio || m.dataSaida >= inicio) &&
      (!fim || m.dataSaida <= fim) &&
      (!status ||
        (status === "validos"
          ? !m.corrigida && m.tipo !== "estorno"
          : m.corrigida)) &&
      buscar(
        termo,
        m.descricao,
        m.notaFiscal,
        m.responsavel,
        m.motivo,
        m.observacao,
      ),
  );
  const atual = Math.min(pagina, Math.max(1, Math.ceil(lista.length / 20)));
  const exportar = () =>
    csv("movimentacoes", [
      [
        "Data",
        "Produto",
        "Tipo",
        "Qtd.",
        "Variação",
        "Nota fiscal",
        "Responsável",
        "Situação",
        "Observação",
        "Motivo",
        "ID",
        "Lançamento relacionado",
      ],
      ...lista.map((m) => [
        dataBR(m.dataSaida),
        m.descricao,
        tipos[m.tipo],
        m.quantitativo,
        m.delta,
        m.notaFiscal,
        m.responsavel,
        situacao(m),
        m.observacao,
        m.motivo,
        m.id,
        m.movimentoRelacionadoId,
      ]),
    ]);
  return (
    <>
      <div className="barra" onChange={() => paginar(1)}>
        <label className="busca">
          <Search />
          <input
            type="search"
            aria-label="Pesquisar no histórico"
            placeholder="Pesquisar no histórico"
            value={termo}
            onChange={(e) => busca(e.target.value)}
          />
        </label>
        <select
          aria-label="Produto do histórico"
          value={id}
          onChange={(e) => produto(e.target.value)}
        >
          <option value="">Todos os produtos</option>
          {produtos.map((p) => (
            <option key={p.id} value={p.id}>
              {p.descricao}
            </option>
          ))}
        </select>
        <select
          aria-label="Tipo de movimentação"
          value={tipo}
          onChange={(e) => trocar(e.target.value)}
        >
          <option value="">Todos os tipos</option>
          {Object.entries(tipos).map(([k, t]) => (
            <option key={k} value={k}>
              {t}
            </option>
          ))}
        </select>
        <select
          aria-label="Responsável pelo lançamento"
          value={resp}
          onChange={(e) => pessoa(e.target.value)}
        >
          <option value="">Responsáveis</option>
          {unicos(movimentos.map((m) => m.responsavel)).map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
        <button className="sec" onClick={exportar} disabled={!lista.length}>
          <Download />
          CSV
        </button>
        <button
          className="primario"
          onClick={() => editar({ modo: "entrada" })}
          disabled={bloqueado}
        >
          <Plus />
          Registrar
        </button>
      </div>
      <div className="barra datas" onChange={() => paginar(1)}>
        <select
          aria-label="Estado do lançamento"
          value={status}
          onChange={(e) => mudar(e.target.value)}
        >
          <option value="">Todos os registros</option>
          <option value="validos">Somente válidos</option>
          <option value="revistos">Corrigidos ou cancelados</option>
        </select>
        {mes && (
          <button
            className="sec"
            onClick={() => {
              periodo("");
              paginar(1);
            }}
          >
            {mesNome(mes)} ×
          </button>
        )}
        <label>
          De
          <input
            type="date"
            max={fim || "9999-12-31"}
            value={inicio}
            onChange={(e) => {
              de(e.target.value);
              periodo("");
            }}
          />
        </label>
        <label>
          Até
          <input
            type="date"
            min={inicio}
            max="9999-12-31"
            value={fim}
            onChange={(e) => {
              ate(e.target.value);
              periodo("");
            }}
          />
        </label>
        {(mes || inicio || fim || status || id || tipo || resp || termo) && (
          <button
            className="texto"
            onClick={() => {
              periodo("");
              de("");
              ate("");
              mudar("");
              produto("");
              trocar("");
              pessoa("");
              busca("");
              paginar(1);
            }}
          >
            Limpar filtros
          </button>
        )}
      </div>
      <div className="dados" key={atual}>
        <table>
          <thead>
            <tr>
              <th>Data</th>
              <th>Produto</th>
              <th>Tipo</th>
              <th className="numero">Qtd.</th>
              <th>Nota fiscal</th>
              <th>Responsável</th>
              <th>Observação</th>
              <th>Detalhes</th>
            </tr>
          </thead>
          <tbody>
            {lista.slice((atual - 1) * 20, atual * 20).map((m) => (
              <tr key={m.id}>
                <td data-label="Data">{dataBR(m.dataSaida)}</td>
                <td data-label="Produto">
                  <button
                    className="nome"
                    onClick={() => editar({ modo: "detalhe", mov: m })}
                  >
                    {m.descricao}
                  </button>
                  {situacao(m) !== "Válido" && m.tipo !== "estorno" && (
                    <small>{situacao(m)}</small>
                  )}
                </td>
                <td data-label="Tipo">
                  <span className={"tag " + m.tipo}>{tipos[m.tipo]}</span>
                </td>
                <td data-label="Qtd." className="numero">
                  <strong>
                    {m.delta > 0 ? "+" : ""}
                    {fmt(m.delta)}
                  </strong>
                </td>
                <td data-label="Nota fiscal">{m.notaFiscal || "—"}</td>
                <td data-label="Responsável">{m.responsavel}</td>
                <td data-label="Observação" className="obs">
                  {m.observacao || m.motivo || "—"}
                </td>
                <td data-label="Detalhes">
                  <button
                    className="ibtn"
                    aria-label={"Detalhes de " + m.descricao}
                    onClick={() => editar({ modo: "detalhe", mov: m })}
                  >
                    <ChevronRight />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!lista.length && (
          <div className="vazio">Nenhum lançamento encontrado.</div>
        )}
      </div>
      <RodapeLista total={lista.length} pagina={atual} mudar={paginar} />
    </>
  );
}
