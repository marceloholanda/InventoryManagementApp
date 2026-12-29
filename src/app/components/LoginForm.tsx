import { useState, type FormEvent } from "react";
import { ArrowRight, Eye, EyeOff, LoaderCircle } from "lucide-react";
import { supabase } from "../lib/supabase";
import { Marca } from "./Shared";

export function LoginForm({
  configurationMissing = false,
}: {
  configurationMissing?: boolean;
}) {
  const [erro, setErro] = useState("");
  const [visivel, mostrar] = useState(false);
  const [ocupado, carregar] = useState(false);
  async function entrar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (ocupado || configurationMissing) return;
    const dados = new FormData(e.currentTarget);
    setErro("");
    carregar(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: String(dados.get("email")).trim(),
        password: String(dados.get("password")),
      });
      if (error)
        setErro(
          error.status === 429
            ? "Muitas tentativas. Aguarde um momento."
            : error.status === 400
              ? "E-mail ou senha inválidos."
              : "Conexão indisponível. Tente novamente.",
        );
    } catch {
      setErro("Não foi possível acessar o servidor.");
    } finally {
      carregar(false);
    }
  }
  return (
    <main className="acesso">
      <section className="card credenciais">
        <h1>
          <Marca />
        </h1>
        <p>Entre para consultar o estoque e registrar movimentações.</p>
        <form className="form" onSubmit={entrar}>
          <label>
            E-mail
            <input
              type="email"
              name="email"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="Seu e-mail"
              required
            />
          </label>
          <label htmlFor="senha">Senha</label>
          <div className="senha">
            <input
              id="senha"
              type={visivel ? "text" : "password"}
              name="password"
              autoComplete="current-password"
              placeholder="Sua senha"
              required
            />
            <button
              type="button"
              onClick={() => mostrar(!visivel)}
              aria-label={visivel ? "Ocultar senha" : "Mostrar senha"}
            >
              {visivel ? <EyeOff /> : <Eye />}
            </button>
          </div>
          {(configurationMissing || erro) && (
            <div role="alert">
              {configurationMissing
                ? "A conexão com o inventário não foi configurada."
                : erro}
            </div>
          )}
          <button
            type="submit"
            className="primario"
            disabled={ocupado || configurationMissing}
          >
            {ocupado ? "Entrando…" : "Entrar"}
            {ocupado ? <LoaderCircle className="girar" /> : <ArrowRight />}
          </button>
        </form>
      </section>
    </main>
  );
}
