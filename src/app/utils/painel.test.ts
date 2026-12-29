import { describe, it, expect } from "vitest";
import { baixo, buscar, dataBR, estado, serieMensal } from "./painel";
import type { Movimentacao, Produto } from "../types";

describe("Painel do inventário", () => {
  it("separa saldos normais, baixos, zerados e arquivados", () => {
    const p = {
      quantitativo: 10,
      limiteEstoqueBaixo: 10,
      arquivado: false,
    } as Produto;
    expect(baixo(p)).toBe(false);
    expect(estado({ ...p, quantitativo: 9 })).toBe("Baixo");
    expect(estado({ ...p, quantitativo: 0 })).toBe("Sem estoque");
    expect(estado({ ...p, arquivado: true })).toBe("Arquivado");
  });
  it("busca sem diferenciar acentos ou caixa", () => {
    expect(buscar("  LapIS ", "Lápis preto")).toBe(true);
  });
  it("preserva a data original sem conversão para outro fuso ou século", () => {
    expect(dataBR("2026-01-01")).toBe("01/01/2026");
    expect(dataBR("22025-01-16")).toBe("16/01/22025");
  });
  it("agrupa lançamentos por mês incluindo a virada do ano e meses vazios", () => {
    const m = [
      { tipo: "entrada", dataSaida: "2025-12-04" },
      { tipo: "saida", dataSaida: "2026-01-10" },
      { tipo: "estorno", dataSaida: "2026-01-12" },
      { tipo: "saida", dataSaida: "22025-01-16" },
    ] as Movimentacao[];
    expect(serieMensal(m, 3, "", "2026-02-01").map((v) => v.n)).toEqual([
      1, 2, 0,
    ]);
    expect(serieMensal(m, 3, "saida", "2026-02-01").map((v) => v.n)).toEqual([
      0, 1, 0,
    ]);
  });
});
