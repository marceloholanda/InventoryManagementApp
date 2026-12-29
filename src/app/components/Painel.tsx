import { useState } from "react";
import {
  ArrowUpRight,
  ChevronRight,
  Maximize2,
  PackagePlus,
} from "lucide-react";
import {
  baixo,
  dataBR,
  fmt,
  iniciais,
  serieMensal,
  tipos,
} from "../utils/painel";
import type { Contexto } from "./Shared";
import { Composicao, Curva, Hastes, Medidor, Mensal } from "./Graficos";

export function Painel({
  produtos,
  movimentos,
  abrir,
  editar,
  bloqueado,
}: Contexto) {
  const [indice, avancar] = useState(0);
  const ativos = produtos.filter((p) => !p.arquivado);
  const total = ativos.reduce((s, p) => s + p.quantitativo, 0);
  const reposicao = ativos
    .filter(baixo)
    .sort(
      (a, b) =>
        a.quantitativo / a.limiteEstoqueBaixo -
        b.quantitativo / b.limiteEstoqueBaixo,
    );
  const produto = reposicao[indice % reposicao.length];
  const percentual = produto
    ? Math.round((produto.quantitativo / produto.limiteEstoqueBaixo) * 100)
    : 100;
  const cobertura = ativos.length
    ? Math.round((100 * (ativos.length - reposicao.length)) / ativos.length)
    : 0;
  const ids = new Set(ativos.map((p) => p.id));
  const saldo = [total];
  for (const m of movimentos) {
    if (ids.has(m.productId)) saldo.push(saldo[saldo.length - 1] - m.delta);
    if (saldo.length >= 12) break;
  }
  const saidas = movimentos.filter((m) => m.tipo === "saida" && !m.corrigida);
  const retiradas = saidas.reduce((s, m) => s + m.quantitativo, 0);
  const abrirEstoque = () => abrir({ tela: "estoque" });
  const historico = () => abrir({ tela: "historico" });
  return (
    <>
      <section className="card ov">
        <div className="hd">
          <h2 className="ttl">Visão geral do estoque</h2>
          <button
            className="ibtn"
            aria-label="Abrir estoque"
            onClick={abrirEstoque}
          >
            <Maximize2 />
          </button>
        </div>
        <div className="grid4">
          <button
            className="tile"
            onClick={abrirEstoque}
            title="Saldo atual e evolução nos últimos lançamentos"
          >
            <span className="lb">
              Em estoque<span className="info">i</span>
            </span>
            <span className="val">
              <span className="num">
                {fmt(total)}
                <small>un.</small>
              </span>
              <span className="chip">{ativos.length} prod.</span>
            </span>
            <Curva valores={saldo.reverse()} />
          </button>
          <button
            className="tile"
            onClick={historico}
            title="Total de registros e volume mensal nos últimos 12 meses"
          >
            <span className="lb">
              Lançamentos<span className="info">i</span>
            </span>
            <span className="val">
              <span className="num">{fmt(movimentos.length)}</span>
              <span className="chip">Total</span>
            </span>
            <Hastes valores={serieMensal(movimentos, 12, "").map((x) => x.n)} />
          </button>
          <button
            className="tile"
            onClick={() =>
              abrir({ tela: "historico", tipo: "saida", status: "validos" })
            }
            title="Total de unidades retiradas, sem saídas estornadas. A curva mostra as últimas retiradas."
          >
            <span className="lb">
              Saídas válidas<span className="info">i</span>
            </span>
            <span className="val">
              <span className="num">
                {fmt(retiradas)}
                <small>un.</small>
              </span>
              <span className="chip">{saidas.length} mov.</span>
            </span>
            <Curva
              valores={saidas
                .slice(0, 11)
                .reverse()
                .map((m) => m.quantitativo)}
              pontos
            />
          </button>
          <button
            className="tile"
            onClick={() => abrir({ tela: "estoque", status: "Normal" })}
            title="Percentual de produtos ativos com saldo igual ou superior ao mínimo"
          >
            <span className="lb">
              Estoque normal<span className="info">i</span>
            </span>
            <Medidor valor={cobertura} />
          </button>
        </div>
      </section>
      <section className="card wo">
        <div className="row">
          <div className="prioridade">
            <span className="k">
              {produto
                ? "Reposição · " +
                  ((indice % reposicao.length) + 1) +
                  " de " +
                  reposicao.length
                : "Reposição"}
            </span>
            <button
              className="t"
              onClick={() =>
                produto
                  ? abrir({ tela: "estoque", produto: produto.id })
                  : abrirEstoque()
              }
            >
              {produto?.descricao || "Nenhuma pendência"}
            </button>
          </div>
          <div className="lead">
            <span className="av">
              {produto ? iniciais(produto.responsavel) : "BN"}
            </span>
            <div>
              <span className="k">Responsável</span>
              <b>{produto?.responsavel || "—"}</b>
            </div>
            {reposicao.length > 1 && (
              <button
                className="ibtn"
                aria-label="Próximo produto abaixo do mínimo"
                onClick={() => avancar((i) => i + 1)}
              >
                <ChevronRight />
              </button>
            )}
            <button
              className="ibtn"
              aria-label="Registrar reposição"
              disabled={bloqueado}
              onClick={() => editar({ modo: "entrada", produto })}
            >
              <PackagePlus />
            </button>
          </div>
        </div>
        <div className="prog">
          <span>
            {produto
              ? fmt(produto.quantitativo) +
                " de " +
                fmt(produto.limiteEstoqueBaixo) +
                " un. mínimas"
              : "Estoque dentro do limite"}
          </span>
          <span>{percentual}%</span>
        </div>
        <div className="segs">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="seg">
              <i
                style={{
                  width:
                    Math.max(0, Math.min(100, percentual * 4 - i * 100)) + "%",
                }}
              />
            </div>
          ))}
        </div>
      </section>
      <section className="card msgs">
        <div className="hd">
          <h2 className="ttl">Últimos registros</h2>
          <button className="va" onClick={historico}>
            Ver todos <ArrowUpRight />
          </button>
        </div>
        <ul className="mlist">
          {movimentos.slice(0, 3).map((m) => (
            <li key={m.id}>
              <button onClick={() => editar({ modo: "detalhe", mov: m })}>
                <span className="av">{iniciais(m.responsavel)}</span>
                <div className="tx">
                  <b>{m.responsavel}</b>
                  <p>
                    {tipos[m.tipo]} · {fmt(m.quantitativo)} × {m.descricao}
                  </p>
                </div>
                <time>{dataBR(m.dataSaida)}</time>
              </button>
            </li>
          ))}
        </ul>
        {!movimentos.length && <p className="sub">Nenhum lançamento.</p>}
      </section>
      <Composicao movimentos={movimentos} abrir={abrir} />
      <Mensal movimentos={movimentos} abrir={abrir} />
    </>
  );
}
