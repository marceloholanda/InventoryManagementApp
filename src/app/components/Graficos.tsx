import { useId, useState, type CSSProperties } from "react";
import { Info, SlidersHorizontal } from "lucide-react";
import type { TipoMovimentacao } from "../types";
import { fmt, mesNome, serieMensal, tipos } from "../utils/painel";
import type { Contexto } from "./Shared";

export function Curva({
  valores,
  pontos = false,
}: {
  valores: number[];
  pontos?: boolean;
}) {
  const grad = useId();
  const v = valores.length >= 2 ? valores : [0, valores[0] || 0];
  const min = Math.min(...v),
    max = Math.max(...v);
  const xy = v.map((n, i) => [
    (i * 182) / (v.length - 1),
    52 - ((n - min) * 48) / (max - min || 1),
  ]);
  const d = xy.reduce((path, [x, y], i) => {
    if (!i) return "M0 " + y;
    const [px, py] = xy[i - 1],
      m = (px + x) / 2;
    return path + " C" + [m, py, m, y, x, y].join(" ");
  }, "");
  return (
    <div className="spark" aria-hidden="true">
      <svg viewBox="0 0 182 58" preserveAspectRatio="none">
        <defs>
          <linearGradient id={grad} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f6b558" stopOpacity=".75" />
            <stop offset="1" stopColor="#b77630" stopOpacity=".16" />
          </linearGradient>
        </defs>
        <path d={d + " L182 58 L0 58 Z"} fill={"url(#" + grad + ")"} />
        <path
          d={d}
          fill="none"
          stroke="#ffce84"
          strokeWidth="2"
          strokeDasharray={pontos ? "2 4" : undefined}
        />
        {pontos &&
          xy.map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="2.7" fill="#ffd089" />
          ))}
      </svg>
    </div>
  );
}

export function Hastes({ valores }: { valores: number[] }) {
  const max = Math.max(...valores, 1);
  return (
    <>
      <div className="maxl">
        <span className="chip">Máx. {fmt(Math.max(...valores, 0))}</span>
      </div>
      <div className="spark hastes" aria-hidden="true">
        <svg viewBox="0 0 182 46" preserveAspectRatio="none">
          {valores.map((v, i) => {
            const x = 6 + (i * 170) / (valores.length - 1),
              y = 46 - (v / max) * 40;
            return (
              <g key={i}>
                <line
                  x1={x}
                  x2={x}
                  y1="46"
                  y2={y}
                  stroke="#f6ead89e"
                  strokeWidth="1.4"
                />
                <circle cx={x} cy={y} r="3.2" fill="#f6c47a" />
              </g>
            );
          })}
        </svg>
      </div>
    </>
  );
}

export function Medidor({ valor }: { valor: number }) {
  return (
    <div className="gauge">
      <svg viewBox="0 0 182 86" aria-hidden="true">
        {Array.from({ length: 34 }, (_, i) => {
          const a = Math.PI * (1 - i / 33),
            x = Math.cos(a),
            y = Math.sin(a);
          return (
            <line
              key={i}
              x1={91 + 60 * x}
              y1={82 - 60 * y}
              x2={91 + 76 * x}
              y2={82 - 76 * y}
              stroke={
                i < Math.round(valor * 0.34)
                  ? "hsl(" +
                    (30 + (i / 34) * 8) +
                    ",78%," +
                    (52 + (i / 34) * 16) +
                    "%)"
                  : "#f6ead829"
              }
              strokeWidth="4.2"
              strokeLinecap="round"
            />
          );
        })}
      </svg>
      <div className="gv">{valor}%</div>
    </div>
  );
}

const grupos = ["entrada", "saida", "estorno"] as const;
const cores = ["#f2b25c", "#c98a3a", "#f6ead8"];
export function Composicao({
  movimentos,
  abrir,
}: Pick<Contexto, "movimentos" | "abrir">) {
  const total = movimentos.length;
  const partes = grupos.map(
    (tipo) => movimentos.filter((m) => m.tipo === tipo).length,
  );
  return (
    <section className="card var">
      <h2 className="ttl">Movimentações</h2>
      <p className="sub">Participação por tipo</p>
      <div className="donutwrap">
        <div className="donut">
          <svg viewBox="0 0 184 184" aria-hidden="true">
            {partes.map((v, i) => {
              const r = 78 - i * 18,
                offset = r / Math.SQRT2;
              const d =
                "M" +
                (92 - offset) +
                " " +
                (92 + offset) +
                " A" +
                r +
                " " +
                r +
                " 0 1 1 " +
                (92 + offset) +
                " " +
                (92 + offset);
              return (
                <g key={i} fill="none" strokeWidth="13" strokeLinecap="round">
                  <path d={d} stroke="#f6ead817" />
                  {v > 0 && (
                    <path
                      className="arco"
                      d={d}
                      pathLength="100"
                      stroke={cores[i]}
                      strokeDasharray={(v / total) * 100 + " 100"}
                    />
                  )}
                </g>
              );
            })}
          </svg>
          <div className="c">
            <b>{fmt(total)}</b>
            <small>registros</small>
          </div>
        </div>
        <ul className="leg">
          {grupos.map((tipo, i) => (
            <li key={tipo} style={{ "--c": cores[i] } as CSSProperties}>
              <button
                onClick={() => abrir({ tela: "historico", tipo })}
                title={fmt(partes[i]) + " registros"}
              >
                {tipos[tipo]}s
                <b>{Math.round((partes[i] * 100) / (total || 1))}%</b>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function Mensal({
  movimentos,
  abrir,
}: Pick<Contexto, "movimentos" | "abrir">) {
  const [meses, mudarMeses] = useState(12);
  const [tipo, trocar] = useState<TipoMovimentacao | "">("");
  const [selecao, selecionar] = useState(-1);
  const serie = serieMensal(movimentos, meses, tipo);
  const max = Math.max(...serie.map((x) => x.n));
  const teto = Math.max(4, Math.ceil(max / 4) * 4);
  const ativo =
    selecao >= 0 && selecao < meses
      ? selecao
      : serie.findIndex((x) => x.n === max);
  const opcoes = ["", ...grupos] as const;
  const rotulo = tipo ? tipos[tipo] + "s" : "Movimentações";
  const grid = { gridTemplateColumns: "repeat(" + meses + ",minmax(0,1fr))" };
  return (
    <section className="card bo">
      <div className="hd">
        <div>
          <h2 className="ttl">Histórico mensal</h2>
          <p className="sub">{rotulo} por mês</p>
        </div>
        <div className="tools">
          <select
            className="dd"
            value={meses}
            aria-label="Período do gráfico"
            onChange={(e) => {
              selecionar(-1);
              mudarMeses(+e.target.value);
            }}
          >
            {[12, 6, 3].map((m) => (
              <option value={m} key={m}>
                {m} meses
              </option>
            ))}
          </select>
          <button
            className="ibtn"
            aria-label="Alternar tipo do gráfico"
            title="Alternar entre todos, entradas, saídas e estornos"
            onClick={() => {
              trocar(opcoes[(opcoes.indexOf(tipo) + 1) % 4]);
              selecionar(-1);
            }}
          >
            <SlidersHorizontal />
          </button>
          <button
            className="ibtn"
            aria-label="Abrir relatório"
            onClick={() => abrir({ tela: "relatorio" })}
          >
            <Info />
          </button>
        </div>
      </div>
      <div className="chart">
        <div className="yax">
          {Array.from({ length: 5 }, (_, i) => (
            <span key={i}>{fmt((teto * (4 - i)) / 4)}</span>
          ))}
        </div>
        <div className="bars" style={grid} onMouseLeave={() => selecionar(-1)}>
          {serie.map(({ key, n }, i) => (
            <button
              key={key}
              className={"bar" + (ativo === i ? " on" : "")}
              onMouseEnter={() => selecionar(i)}
              onFocus={() => selecionar(i)}
              aria-label={mesNome(key) + ", " + n + " registros"}
              onClick={() => abrir({ tela: "historico", mes: key, tipo })}
              style={
                {
                  "--h": (n / teto) * 100 + "%",
                  "--delay": i * 30 + "ms",
                } as CSSProperties
              }
            >
              <i />
            </button>
          ))}
          <div
            className="tip"
            style={{
              left: ((ativo + 0.5) * 100) / meses + "%",
              bottom: (serie[ativo].n * 100) / teto + "%",
              transform:
                "translate(" +
                (-100 * (ativo + 0.5)) / meses +
                "%,calc(var(--u)*-12))",
            }}
          >
            {mesNome(serie[ativo].key)} · {serie[ativo].n}
          </div>
        </div>
        <div className="xax" style={grid}>
          {serie.map((m) => (
            <span key={m.key}>{m.label}</span>
          ))}
        </div>
      </div>
    </section>
  );
}
