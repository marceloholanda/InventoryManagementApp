import { useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Download,
  History,
  Pencil,
  Search,
  Undo2,
} from "lucide-react";
import {
  baixo,
  buscar,
  csv,
  dataBR,
  estado,
  filtrarMes,
  fmt,
  mesNome,
  unicos,
} from "../utils/painel";
import { RodapeLista, type Contexto, type Lista } from "./Shared";

export function PainelEstoque({
  produtos,
  abrir,
  editar,
  bloqueado,
  filtro,
}: Contexto & { filtro: Lista }) {
  const alertas = filtro.tela === "alertas";
  const [termo, busca] = useState(filtro.termo || "");
  const [mes, periodo] = useState("");
  const [resp, responsavel] = useState("");
  const [situacao, status] = useState(filtro.status || "");
  const [id, selecionar] = useState(filtro.produto || "");
  const [pagina, paginar] = useState(1);
  const base = produtos.filter((p) =>
    alertas
      ? !p.arquivado && baixo(p)
      : p.arquivado === (situacao === "Arquivado"),
  );
  const lista = base.filter(
    (p) =>
      (!id || p.id === id) &&
      buscar(termo, p.descricao, p.notaFiscal, p.responsavel) &&
      (!mes || mes === filtrarMes(p.dataEntrada)) &&
      (!resp || resp === p.responsavel) &&
      (!situacao || situacao === estado(p)),
  );
  const atual = Math.min(pagina, Math.max(1, Math.ceil(lista.length / 20)));
  const exportar = () =>
    csv("estoque", [
      [
        "Entrada",
        "Produto",
        "Nota fiscal",
        "Responsável",
        "Saldo",
        "Mínimo",
        "Situação",
      ],
      ...lista.map((p) => [
        dataBR(p.dataEntrada),
        p.descricao,
        p.notaFiscal,
        p.responsavel,
        p.quantitativo,
        p.limiteEstoqueBaixo,
        estado(p),
      ]),
    ]);
  return (
    <>
      <div className="barra">
        <label className="busca">
          <Search />
          <input
            type="search"
            aria-label="Pesquisar no estoque"
            placeholder="Produto, nota fiscal ou responsável"
            value={termo}
            onChange={(e) => {
              busca(e.target.value);
              selecionar("");
              paginar(1);
            }}
          />
        </label>
        <select
          aria-label="Mês de entrada"
          value={mes}
          onChange={(e) => {
            periodo(e.target.value);
            paginar(1);
          }}
        >
          <option value="">Todos os meses</option>
          {unicos(base.map((p) => filtrarMes(p.dataEntrada)))
            .reverse()
            .map((d) => (
              <option key={d} value={d}>
                {mesNome(d)}
              </option>
            ))}
        </select>
        <select
          aria-label="Responsável pelo produto"
          value={resp}
          onChange={(e) => {
            responsavel(e.target.value);
            paginar(1);
          }}
        >
          <option value="">Responsáveis</option>
          {unicos(base.map((p) => p.responsavel)).map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
        <select
          aria-label="Situação"
          value={situacao}
          onChange={(e) => {
            status(e.target.value);
            paginar(1);
            selecionar("");
            responsavel("");
            periodo("");
          }}
        >
          <option value="">{alertas ? "Todos os alertas" : "Ativos"}</option>
          {!alertas && <option>Normal</option>}
          <option>Baixo</option>
          <option>Sem estoque</option>
          {!alertas && <option>Arquivado</option>}
        </select>
        {(id || mes || resp || termo || situacao) && (
          <button
            className="texto"
            onClick={() => {
              periodo("");
              responsavel("");
              busca("");
              status("");
              selecionar("");
              paginar(1);
            }}
          >
            Limpar
          </button>
        )}
        <button className="sec" onClick={exportar} disabled={!lista.length}>
          <Download />
          CSV
        </button>
        <button
          className="primario"
          onClick={() => editar({ modo: "entrada" })}
          disabled={bloqueado}
        >
          <ArrowDownLeft />
          Entrada
        </button>
        <button
          className="sec"
          onClick={() => editar({ modo: "saida" })}
          disabled={bloqueado}
        >
          <ArrowUpRight />
          Saída
        </button>
      </div>
      <div className="dados" key={atual}>
        <table>
          <thead>
            <tr>
              <th>Produto</th>
              <th>Entrada</th>
              <th>Nota fiscal</th>
              <th>Responsável</th>
              <th className="numero">Saldo</th>
              <th className="numero">Mínimo</th>
              <th>Situação</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            {lista.slice((atual - 1) * 20, atual * 20).map((p) => (
              <tr key={p.id}>
                <td data-label="Produto">
                  <button
                    className="nome"
                    onClick={() => abrir({ tela: "historico", produto: p.id })}
                  >
                    {p.descricao}
                  </button>
                </td>
                <td data-label="Entrada">{dataBR(p.dataEntrada)}</td>
                <td data-label="Nota fiscal">{p.notaFiscal || "—"}</td>
                <td data-label="Responsável">{p.responsavel || "—"}</td>
                <td data-label="Saldo" className="numero">
                  <strong>{fmt(p.quantitativo)}</strong>
                </td>
                <td data-label="Mínimo" className="numero">
                  {fmt(p.limiteEstoqueBaixo)}
                </td>
                <td data-label="Situação">
                  <span
                    className={
                      "tag " + (baixo(p) && !p.arquivado ? "atencao" : "")
                    }
                  >
                    {estado(p)}
                  </span>
                </td>
                <td data-label="Ações">
                  <div className="acoes">
                    {p.arquivado ? (
                      <button
                        title="Reativar"
                        aria-label={"Reativar " + p.descricao}
                        className="ibtn"
                        onClick={() => editar({ modo: "arquivar", produto: p })}
                        disabled={bloqueado}
                      >
                        <Undo2 />
                      </button>
                    ) : (
                      <>
                        <button
                          title="Registrar entrada"
                          aria-label={"Entrada de " + p.descricao}
                          className="ibtn"
                          onClick={() =>
                            editar({ modo: "entrada", produto: p })
                          }
                          disabled={bloqueado}
                        >
                          <ArrowDownLeft />
                        </button>
                        <button
                          title="Registrar saída"
                          aria-label={"Saída de " + p.descricao}
                          className="ibtn"
                          onClick={() => editar({ modo: "saida", produto: p })}
                          disabled={!p.quantitativo || bloqueado}
                        >
                          <ArrowUpRight />
                        </button>
                        <button
                          title="Editar produto"
                          aria-label={"Editar " + p.descricao}
                          className="ibtn"
                          onClick={() => editar({ modo: "editar", produto: p })}
                          disabled={bloqueado}
                        >
                          <Pencil />
                        </button>
                      </>
                    )}
                    <button
                      title="Ver histórico"
                      aria-label={"Histórico de " + p.descricao}
                      className="ibtn"
                      onClick={() =>
                        abrir({ tela: "historico", produto: p.id })
                      }
                    >
                      <History />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!lista.length && (
          <div className="vazio">
            {alertas && !base.length
              ? "Todos os produtos estão acima ou no limite mínimo."
              : "Nenhum produto encontrado."}
          </div>
        )}
      </div>
      <RodapeLista total={lista.length} pagina={atual} mudar={paginar} />
    </>
  );
}
