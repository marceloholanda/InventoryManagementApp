import { Download } from "lucide-react";
import { csv, fmt, iniciais, unicos } from "../utils/painel";
import type { Contexto } from "./Shared";

export function Relatorios({
  produtos,
  movimentos,
  abrir,
  pessoas,
}: Contexto & { pessoas: boolean }) {
  const linhas = pessoas
    ? unicos(movimentos.map((m) => m.responsavel)).map((nome) => ({
        id: nome,
        nome,
      }))
    : produtos.map((p) => ({
        id: p.id,
        nome: p.descricao + (p.arquivado ? " (arquivado)" : ""),
      }));
  const dados = linhas
    .map((l) => {
      const registros = movimentos.filter((m) =>
        pessoas ? m.responsavel === l.nome : m.productId === l.id,
      );
      const soma = (tipo: string) =>
        registros.reduce((s, m) => s + (m.tipo === tipo ? m.delta : 0), 0);
      const entradas = soma("entrada"),
        saidas = -soma("saida"),
        estornos = soma("estorno");
      return {
        ...l,
        total: registros.length,
        entradas,
        saidas,
        estornos,
        saldo: entradas - saidas + estornos,
      };
    })
    .sort((a, b) => b.total - a.total);
  const colunas = [
    pessoas ? "Responsável" : "Produto",
    "Registros",
    "Entradas",
    "Saídas",
    "Estornos (±)",
    pessoas ? "Variação" : "Saldo",
  ];
  const exportar = () =>
    csv(pessoas ? "responsaveis" : "relatorio", [
      colunas,
      ...dados.map((l) => [
        l.nome,
        l.total,
        l.entradas,
        l.saidas,
        l.estornos,
        l.saldo,
      ]),
    ]);
  return (
    <>
      <div className="barra">
        <p>
          Quantidades em unidades. Os estornos compensam os lançamentos
          originais.
        </p>
        <button className="sec" onClick={exportar} disabled={!dados.length}>
          <Download />
          Exportar CSV
        </button>
      </div>
      <div className="dados">
        <table>
          <thead>
            <tr>
              {colunas.map((col, i) => (
                <th className={i ? "numero" : ""} key={col}>
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {dados.map((l) => (
              <tr key={l.id}>
                <td data-label={colunas[0]}>
                  <button
                    className="nome"
                    onClick={() =>
                      abrir(
                        pessoas
                          ? { tela: "historico", pessoa: l.nome }
                          : { tela: "historico", produto: l.id },
                      )
                    }
                  >
                    {pessoas && <span className="av">{iniciais(l.nome)}</span>}
                    {l.nome}
                  </button>
                </td>
                {[l.total, l.entradas, l.saidas, l.estornos, l.saldo].map(
                  (n, i) => (
                    <td key={i} data-label={colunas[i + 1]} className="numero">
                      {fmt(n)}
                    </td>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
        {!linhas.length && <p className="vazio">Nenhum registro encontrado.</p>}
      </div>
    </>
  );
}
