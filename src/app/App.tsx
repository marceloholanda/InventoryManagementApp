import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import type { Session } from "@supabase/supabase-js";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Bell,
  Boxes,
  ChartNoAxesColumn,
  History,
  KeyRound,
  LayoutGrid,
  LoaderCircle,
  LogOut,
  RefreshCw,
  Search,
  Users,
} from "lucide-react";
import { Toaster, toast } from "sonner";
import { LoginForm } from "./components/LoginForm";
import { AlterarSenhaDialog } from "./components/AlterarSenhaDialog";
import { Vinhedo, Pino } from "./components/Vinhedo";
import { Painel } from "./components/Painel";
import { PainelEstoque } from "./components/PainelEstoque";
import { PainelMovimentacao } from "./components/PainelMovimentacao";
import { Relatorios } from "./components/Relatorios";
import {
  Janela,
  Marca,
  type Lista,
  type Editor,
  type Contexto,
  type Salvar,
} from "./components/Shared";
import { isSupabaseConfigured, supabase } from "./lib/supabase";
import type { Inventario } from "./types";
import { baixo, buscar, fmt, iniciais } from "./utils/painel";

const EditProdutoDialog = lazy(() =>
  import("./components/EditProdutoDialog").then((m) => ({
    default: m.EditProdutoDialog,
  })),
);
const getApi = () => import("./utils/api").then((m) => m.api);
const telas = {
  estoque: { nome: "Estoque", icone: Boxes },
  alertas: { nome: "Alertas", icone: Bell },
  responsaveis: { nome: "Responsáveis", icone: Users },
  historico: { nome: "Histórico", icone: History },
  relatorio: { nome: "Relatório", icone: ChartNoAxesColumn },
};
const rotas = Object.keys(telas) as Lista["tela"][];

function Sistema({
  session,
  alterarSenha,
}: {
  session: Session;
  alterarSenha: () => void;
}) {
  const [base, dados] = useState<Inventario>();
  const [carregando, carregar] = useState(true);
  const [falha, indisponivel] = useState(false);
  const [lista, navegar] = useState<Lista>();
  const [editor, editar] = useState<Editor>();
  const [conta, mostrarConta] = useState(false);
  const [termo, busca] = useState("");
  const [buscando, pesquisar] = useState(false);
  const sequencia = useRef(0);
  const sair = async () => {
    const { error } = await supabase.auth.signOut({ scope: "local" });
    if (error) toast.error("Não foi possível encerrar a sessão.");
  };
  const atualizar = useCallback(async () => {
    const carga = ++sequencia.current;
    carregar(true);
    try {
      const api = await getApi();
      const [produtos, movimentos, correcoes] = await Promise.all([
        api.getProdutos(),
        api.getMovimentacoes(),
        api.getCorrecoes(),
      ]);
      if (carga === sequencia.current) {
        dados({ produtos, movimentos, correcoes });
        indisponivel(false);
      }
    } catch {
      if (carga === sequencia.current) indisponivel(true);
    } finally {
      if (carga === sequencia.current) carregar(false);
    }
  }, []);
  useEffect(() => {
    void atualizar();
    return () => {
      sequencia.current++;
    };
  }, [atualizar]);
  useEffect(() => {
    const escapar = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        pesquisar(false);
        mostrarConta(false);
      }
    };
    const fora = (e: PointerEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest(".usuario")) mostrarConta(false);
      if (!target.closest(".pesquisa")) pesquisar(false);
    };
    document.addEventListener("keydown", escapar);
    document.addEventListener("pointerdown", fora);
    return () => {
      document.removeEventListener("keydown", escapar);
      document.removeEventListener("pointerdown", fora);
    };
  }, []);
  const salvar: Salvar = async (op, ok) => {
    await op();
    editar(undefined);
    toast.success(ok);
    await atualizar();
  };
  function abrir(pagina?: Lista) {
    pesquisar(false);
    mostrarConta(false);
    busca("");
    navegar(pagina);
  }
  const nome = String(
    session.user.user_metadata?.full_name ||
      session.user.email?.split("@")[0] ||
      "Operador",
  ).replace(/[_.]/g, " ");
  const partes = nome.split(/\s+/);
  const nomeCurto =
    partes.length > 1
      ? partes[0] + " " + partes.at(-1)?.slice(0, 1).toUpperCase() + "."
      : nome;
  const ativos = base?.produtos.filter((p) => !p.arquivado) || [];
  const alertas = ativos.filter(baixo);
  const encontrados = ativos.filter((p) =>
    buscar(termo, p.descricao, p.notaFiscal, p.responsavel),
  );
  const bloqueado = carregando || falha;
  const ctx: Contexto = {
    produtos: base?.produtos || [],
    movimentos: base?.movimentos || [],
    correcoes: base?.correcoes || [],
    abrir,
    editar,
    bloqueado,
  };
  const atualizarManual = () => {
    mostrarConta(false);
    void atualizar();
  };
  const placa = (
    <div className="estado" role="status">
      {falha ? (
        <>
          <b>Sem conexão com o inventário</b>
          <p>Confira os registros antes de repetir um lançamento.</p>
          <button
            className="primario"
            disabled={carregando}
            onClick={atualizarManual}
          >
            <RefreshCw />
            Tentar novamente
          </button>
          <button className="texto" onClick={sair}>
            Sair
          </button>
        </>
      ) : (
        <>
          <LoaderCircle className="girar" />
          Carregando inventário…
        </>
      )}
    </div>
  );
  return (
    <main className="app">
      <Vinhedo
        pinos={
          base && (
            <>
              <Pino
                n={1}
                titulo="Estoque"
                sub={ativos.length + " produtos"}
                onClick={() => abrir({ tela: "estoque" })}
              />
              <Pino
                n={2}
                titulo="Reposição"
                sub={
                  alertas.length +
                  " " +
                  (alertas.length === 1 ? "item" : "itens")
                }
                onClick={() => abrir({ tela: "alertas" })}
              />
              <Pino
                n={3}
                titulo="Movimentação"
                sub="Registrar"
                onClick={() => editar({ modo: "entrada" })}
              />
            </>
          )
        }
      >
        {base && (
          <>
            <div className="chips">
              <button
                className="lchip"
                disabled={bloqueado}
                onClick={() => editar({ modo: "entrada" })}
              >
                <ArrowDownLeft />
                Entrada
              </button>
              <button
                className="lchip"
                disabled={bloqueado}
                onClick={() => editar({ modo: "saida" })}
              >
                <ArrowUpRight />
                Saída
              </button>
            </div>
            <nav className="rail" aria-label="Navegação">
              <ul>
                <li>
                  <button
                    className={!lista ? "on" : ""}
                    aria-label="Visão geral"
                    onClick={() => {
                      abrir();
                      atualizarManual();
                    }}
                  >
                    <LayoutGrid />
                    <span>Visão geral</span>
                  </button>
                </li>
                {rotas.map((tela) => {
                  const { nome, icone: Icone } = telas[tela];
                  return (
                    <li key={tela}>
                      <button
                        className={lista?.tela === tela ? "on" : ""}
                        aria-label={nome}
                        onClick={() => abrir({ tela })}
                      >
                        <Icone />
                        {tela === "alertas" && !!alertas.length && (
                          <i className="bdg" />
                        )}
                        <span>{nome}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </nav>
          </>
        )}
      </Vinhedo>
      <header className="top">
        <div className="brand">
          <Marca />
          <div className="pesquisa">
            <form
              className="search"
              onSubmit={(e) => {
                e.preventDefault();
                abrir({
                  tela: encontrados.length ? "estoque" : "historico",
                  termo,
                });
              }}
            >
              <Search />
              <input
                type="search"
                placeholder="Buscar produtos, notas, responsáveis…"
                aria-label="Buscar no inventário"
                autoComplete="off"
                value={termo}
                onFocus={() => pesquisar(true)}
                onChange={(e) => {
                  pesquisar(true);
                  busca(e.target.value);
                }}
              />
            </form>
            {buscando && termo.trim() && (
              <div className="popup resultados">
                {encontrados.slice(0, 5).map((p) => (
                  <button
                    key={p.id}
                    onClick={() => abrir({ tela: "estoque", produto: p.id })}
                  >
                    <Boxes />
                    <span>{p.descricao}</span>
                    <small>{fmt(p.quantitativo)} un.</small>
                  </button>
                ))}
                <button onClick={() => abrir({ tela: "historico", termo })}>
                  <History />
                  Pesquisar no histórico
                </button>
              </div>
            )}
          </div>
        </div>
        <div className="user">
          <button
            className={"bell" + (alertas.length ? "" : " vazio-bell")}
            aria-label={"Alertas de estoque, " + alertas.length}
            onClick={() => abrir({ tela: "alertas" })}
          >
            <Bell />
          </button>
          <div className="usuario">
            <button
              className="me"
              aria-label="Minha conta"
              aria-expanded={conta}
              onClick={() => mostrarConta(!conta)}
            >
              <span className="av">{iniciais(nome)}</span>
              <span className="tx">
                <b title={nome}>{nomeCurto}</b>
                <small>Operador</small>
              </span>
            </button>
            {conta && (
              <div className="popup perfil">
                <small>{session.user.email}</small>
                <button onClick={atualizarManual} disabled={carregando}>
                  <RefreshCw />
                  Atualizar dados
                </button>
                <button
                  onClick={() => {
                    mostrarConta(false);
                    alterarSenha();
                  }}
                >
                  <KeyRound />
                  Alterar senha
                </button>
                <button onClick={sair}>
                  <LogOut />
                  Sair
                </button>
              </div>
            )}
          </div>
        </div>
      </header>
      {base && <Painel {...ctx} />}
      {(!base || falha) && <div className="fundo-estado">{placa}</div>}
      {lista && (
        <Janela
          ampla
          key={JSON.stringify(lista)}
          titulo={telas[lista.tela].nome}
          fechar={() => abrir()}
          subtitulo={
            lista.tela === "alertas"
              ? "Produtos com saldo abaixo do mínimo"
              : lista.tela === "historico"
                ? "Do registro mais recente ao mais antigo"
                : undefined
          }
        >
          {falha ? (
            placa
          ) : lista.tela === "estoque" || lista.tela === "alertas" ? (
            <PainelEstoque {...ctx} filtro={lista} />
          ) : lista.tela === "historico" ? (
            <PainelMovimentacao {...ctx} filtro={lista} />
          ) : (
            <Relatorios {...ctx} pessoas={lista.tela === "responsaveis"} />
          )}
        </Janela>
      )}
      {editor && (
        <Suspense
          fallback={
            <div className="fundo-estado">
              <LoaderCircle className="girar" />
            </div>
          }
        >
          <EditProdutoDialog
            {...ctx}
            key={editor.modo}
            editor={editor}
            fechar={() => editar(undefined)}
            salvar={salvar}
          />
        </Suspense>
      )}
    </main>
  );
}

export default function App() {
  const [sessao, definir] = useState<Session | null | undefined>(
    isSupabaseConfigured ? undefined : null,
  );
  const [trocarSenha, mostrarTroca] = useState(
    () => location.hash === "#alterar-senha",
  );
  useEffect(() => {
    const sincronizar = () => mostrarTroca(location.hash === "#alterar-senha");
    window.addEventListener("hashchange", sincronizar);
    return () => window.removeEventListener("hashchange", sincronizar);
  }, []);
  function fecharTroca() {
    mostrarTroca(false);
    if (location.hash === "#alterar-senha")
      history.replaceState(
        history.state,
        "",
        location.pathname + location.search,
      );
  }
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    const { data } = supabase.auth.onAuthStateChange((_event, s) => definir(s));
    return () => data.subscription.unsubscribe();
  }, []);
  return (
    <>
      {sessao ? (
        <Sistema
          key={sessao.user.id}
          session={sessao}
          alterarSenha={() => mostrarTroca(true)}
        />
      ) : (
        <div className="login">
          <Vinhedo />
          {sessao === undefined ? (
            <div className="fundo-estado">
              <LoaderCircle className="girar" />
            </div>
          ) : (
            <LoginForm
              configurationMissing={!isSupabaseConfigured}
              alterarSenha={() => mostrarTroca(true)}
            />
          )}
        </div>
      )}
      {trocarSenha && isSupabaseConfigured && sessao !== undefined && (
        <AlterarSenhaDialog email={sessao?.user.email} fechar={fecharTroca} />
      )}
      <Toaster theme="dark" position="top-center" duration={3000} />
    </>
  );
}
