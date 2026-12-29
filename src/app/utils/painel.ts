import type { Movimentacao, Produto } from "../types";

export const fmt = (n: number) => n.toLocaleString("pt-BR");
export const dataBR = (iso: string) =>
  iso ? iso.split("-").reverse().join("/") : "—";
export const horario = (iso: string) =>
  new Date(iso).toLocaleString("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "America/Fortaleza",
  });
export const hoje = () =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Fortaleza" }).format(
    new Date(),
  );
export const tipos = { entrada: "Entrada", saida: "Saída", estorno: "Estorno" };
export const iniciais = (nome: string) =>
  nome
    .split(/[\s._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase() || "BN";
export const pesquisa = (v: string) =>
  v
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
export const buscar = (texto: string, ...valores: (string | undefined)[]) =>
  pesquisa(valores.join(" ")).includes(pesquisa(texto));
export const baixo = (p: Produto) => p.quantitativo < p.limiteEstoqueBaixo;
export const estado = (p: Produto) =>
  p.arquivado
    ? "Arquivado"
    : !p.quantitativo
      ? "Sem estoque"
      : baixo(p)
        ? "Baixo"
        : "Normal";
export const filtrarMes = (dia: string) => dia.split("-").slice(0, 2).join("-");
export function mesNome(mes: string) {
  const [a, m] = mes.split("-");
  return (
    [
      "Jan",
      "Fev",
      "Mar",
      "Abr",
      "Mai",
      "Jun",
      "Jul",
      "Ago",
      "Set",
      "Out",
      "Nov",
      "Dez",
    ][Number(m) - 1] +
    "/" +
    a
  );
}
export const unicos = (values: string[]) =>
  [...new Set(values.filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, "pt-BR"),
  );
export function serieMensal(
  rows: Movimentacao[],
  meses: number,
  tipo: string,
  fim = hoje(),
) {
  const [ano, mes] = fim.split("-").map(Number);
  const totais = new Map<string, number>();
  for (const row of rows) {
    if (tipo && row.tipo !== tipo) continue;
    const chave = filtrarMes(row.dataSaida);
    totais.set(chave, (totais.get(chave) || 0) + 1);
  }
  return Array.from({ length: meses }, (_, i) => {
    const d = new Date(Date.UTC(ano, mes - meses + i, 1));
    const key = d.toISOString().slice(0, 7);
    return { key, n: totais.get(key) || 0, label: mesNome(key).split("/")[0] };
  });
}

export function mensagem(e: unknown) {
  const msg = e instanceof Error ? e.message : "";
  if (/duplicate key|products_owner_description_unique/.test(msg))
    return "Já existe um produto com essa descrição.";
  if (/failed to fetch|load failed|networkerror/i.test(msg))
    return "Falha de conexão. Confira a rede e tente de novo.";
  if (
    /^(A |O |Esta |Produto |Movimenta|Estoque |Motivo |Informe |Selecione |Quantidade |Já |Descrição |Data |Não |Reative |Limite )/.test(
      msg,
    )
  )
    return msg;
  return "Não foi possível concluir a operação. Confira os campos e sua conexão.";
}

export function csv(
  arquivo: string,
  linhas: (string | number | undefined)[][],
) {
  const conteudo = linhas
    .map((l) =>
      l
        .map((c) => {
          if (typeof c === "number") return String(c);
          const v = (c || "").replace(/"/g, '""');
          return '"' + (/^\s*[=+@-]/.test(v) ? "'" : "") + v + '"';
        })
        .join(";"),
    )
    .join("\r\n");
  const url = URL.createObjectURL(
    new Blob(["\uFEFF", conteudo], { type: "text/csv;charset=utf-8" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = arquivo + "-" + hoje() + ".csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
