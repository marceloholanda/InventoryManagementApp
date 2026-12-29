import { useEffect, useRef, type ReactNode, type FormEvent } from "react";
import { ChevronLeft, ChevronRight, Package, X } from "lucide-react";
import type { Movimentacao, Produto, Inventario } from "../types";
import { fmt } from "../utils/painel";

export type Editor =
  | { modo: "entrada" | "saida"; produto?: Produto }
  | { modo: "editar" | "arquivar"; produto: Produto }
  | { modo: "detalhe" | "corrigir" | "cancelar"; mov: Movimentacao };

export type Lista = {
  tela: "estoque" | "alertas" | "historico" | "responsaveis" | "relatorio";
  produto?: string;
  tipo?: string;
  termo?: string;
  mes?: string;
  pessoa?: string;
  status?: string;
};
export interface Contexto extends Inventario {
  abrir: (lista: Lista) => void;
  editar: (editor: Editor) => void;
  bloqueado: boolean;
}
export type Salvar = (
  op: () => Promise<void>,
  sucesso: string,
) => Promise<void>;

export function Marca() {
  return (
    <div className="logo">
      <span className="mark">
        <Package color="#2b1a06" strokeWidth={2} />
      </span>
      Inventário BNB
    </div>
  );
}

export function Janela({
  titulo,
  fechar,
  children,
  ampla = false,
  ocupado = false,
  subtitulo,
}: {
  titulo: string;
  fechar: () => void;
  children: ReactNode;
  ampla?: boolean;
  ocupado?: boolean;
  subtitulo?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={titulo}
      className={ampla ? "janela ampla" : "janela"}
      onCancel={(e) => {
        e.preventDefault();
        if (!ocupado) fechar();
      }}
    >
      <div className="janela-head">
        <div>
          <h2>{titulo}</h2>
          {subtitulo && <p>{subtitulo}</p>}
        </div>
        <button
          className="ibtn"
          aria-label="Fechar"
          disabled={ocupado}
          onClick={fechar}
        >
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}

export function RodapeLista({
  total,
  pagina,
  porPagina = 20,
  mudar,
}: {
  total: number;
  pagina: number;
  porPagina?: number;
  mudar: (n: number) => void;
}) {
  const n = Math.max(1, Math.ceil(total / porPagina));
  return (
    <footer className="paginacao">
      <span>
        {total
          ? fmt((pagina - 1) * porPagina + 1) +
            "–" +
            fmt(Math.min(pagina * porPagina, total)) +
            " de "
          : ""}
        {fmt(total)} registros
      </span>
      <div>
        <button
          className="ibtn"
          aria-label="Página anterior"
          disabled={pagina <= 1}
          onClick={() => mudar(pagina - 1)}
        >
          <ChevronLeft />
        </button>
        {pagina} / {n}
        <button
          className="ibtn"
          aria-label="Próxima página"
          disabled={pagina >= n}
          onClick={() => mudar(pagina + 1)}
        >
          <ChevronRight />
        </button>
      </div>
    </footer>
  );
}

export function campo(e: FormEvent<HTMLFormElement>) {
  const dados = new FormData(e.currentTarget);
  return (nome: string) => String(dados.get(nome) ?? "").trim();
}
