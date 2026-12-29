import { useId, useState } from "react";
import { Eye, EyeOff } from "lucide-react";

export function CampoSenha({
  nome,
  rotulo,
  dica,
  nova = false,
}: {
  nome: string;
  rotulo: string;
  dica?: string;
  nova?: boolean;
}) {
  const id = useId();
  const [visivel, mostrar] = useState(false);
  return (
    <>
      <label htmlFor={id}>{rotulo}</label>
      <div className="senha">
        <input
          id={id}
          type={visivel ? "text" : "password"}
          name={nome}
          autoComplete={nova ? "new-password" : "current-password"}
          autoCapitalize="none"
          spellCheck={false}
          placeholder={dica}
          required
        />
        <button
          type="button"
          onClick={() => mostrar(!visivel)}
          aria-label={
            (visivel ? "Ocultar " : "Mostrar ") + rotulo.toLowerCase()
          }
          aria-controls={id}
        >
          {visivel ? <EyeOff /> : <Eye />}
        </button>
      </div>
    </>
  );
}
