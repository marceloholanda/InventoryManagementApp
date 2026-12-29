import { useState, type FormEvent } from "react";
import { KeyRound, LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { acessoTemporario, supabase } from "../lib/supabase";
import { CampoSenha } from "./CampoSenha";
import { Janela } from "./Shared";

export function AlterarSenhaDialog({
  email,
  fechar,
}: {
  email?: string;
  fechar: () => void;
}) {
  const [erro, avisar] = useState("");
  const [ocupado, enviando] = useState(false);

  async function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (ocupado) return;
    const dados = new FormData(e.currentTarget);
    const conta = email || String(dados.get("email")).trim();
    const atual = String(dados.get("atual"));
    const nova = String(dados.get("nova"));
    if (nova.length < 8 || !nova.trim())
      return avisar("Use pelo menos 8 caracteres na nova senha.");
    if (nova !== dados.get("confirmacao"))
      return avisar("As novas senhas não coincidem.");
    if (nova === atual) return avisar("Escolha uma senha diferente da atual.");

    avisar("");
    enviando(true);
    const auth = email ? supabase.auth : acessoTemporario;
    let autenticado = false;
    try {
      // A exigência de senha atual no updateUser depende da configuração do projeto.
      const acesso = await auth.signInWithPassword({
        email: conta,
        password: atual,
      });
      if (acesso.error) {
        if (acesso.error.status === 429)
          return avisar("Muitas tentativas. Aguarde um momento.");
        if (
          acesso.error.code === "invalid_credentials" ||
          acesso.error.status === 400
        )
          return avisar(
            email
              ? "Senha atual incorreta."
              : "E-mail ou senha atual incorretos.",
          );
        return avisar("Não foi possível confirmar o acesso. Tente novamente.");
      }
      autenticado = true;
      const { error } = await auth.updateUser({
        current_password: atual,
        password: nova,
      });
      if (error) {
        if (error.code === "same_password")
          return avisar("Escolha uma senha diferente da atual.");
        if (error.code === "weak_password")
          return avisar(
            "Use uma senha mais forte, com letras, números e símbolos.",
          );
        if (error.status === 429)
          return avisar("Muitas tentativas. Aguarde um momento.");
        return avisar("Não foi possível alterar a senha. Tente novamente.");
      }
      fechar();
      toast.success(
        email
          ? "Senha alterada com sucesso."
          : "Senha alterada. Entre com a nova senha.",
      );
    } catch {
      avisar("Não foi possível confirmar a alteração. Verifique a conexão.");
    } finally {
      enviando(false);
      if (!email && autenticado)
        await auth.signOut({ scope: "local" }).catch(() => {});
    }
  }

  return (
    <Janela
      titulo="Alterar senha"
      subtitulo="Inventário BNB"
      fechar={fechar}
      ocupado={ocupado}
    >
      <form
        className="form editor"
        onSubmit={salvar}
        onChange={() => avisar("")}
      >
        <fieldset disabled={ocupado}>
          <label>
            E-mail
            <input
              type="email"
              name="email"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              defaultValue={email}
              readOnly={!!email}
              placeholder="Seu e-mail"
              required
            />
          </label>
          <CampoSenha nome="atual" rotulo="Senha atual" />
          <CampoSenha
            nome="nova"
            rotulo="Nova senha"
            dica="Pelo menos 8 caracteres"
            nova
          />
          <CampoSenha nome="confirmacao" rotulo="Confirmar nova senha" nova />
        </fieldset>
        {erro && <div role="alert">{erro}</div>}
        <div className="formfim">
          <button
            type="button"
            className="sec"
            onClick={fechar}
            disabled={ocupado}
          >
            Cancelar
          </button>
          <button type="submit" className="primario" disabled={ocupado}>
            {ocupado ? <LoaderCircle className="girar" /> : <KeyRound />}
            {ocupado ? "Salvando…" : "Salvar senha"}
          </button>
        </div>
      </form>
    </Janela>
  );
}
