import { useEffect, useRef, type ReactNode } from "react";

// Coordinates in the reference artwork, so the outline stays on the same field after cropping.
const pontos = [
  [1180, 765],
  [1270, 685],
  [1420, 635],
  [1570, 605],
  [1720, 580],
  [1870, 542],
  [1970, 525],
  [2070, 540],
  [2140, 575],
  [2145, 610],
  [2100, 660],
  [2020, 720],
  [1920, 765],
  [1820, 795],
  [1720, 820],
  [1620, 855],
  [1540, 895],
  [1490, 910],
  [1420, 890],
  [1320, 840],
  [1230, 800],
];
const contorno =
  pontos.reduce((d, p, i, v) => {
    const a = v[(i + v.length - 1) % v.length],
      b = v[(i + 1) % v.length],
      c = v[(i + 2) % v.length];
    return (
      d +
      " C" +
      [
        p[0] + (b[0] - a[0]) / 6,
        p[1] + (b[1] - a[1]) / 6,
        b[0] - (c[0] - p[0]) / 6,
        b[1] - (c[1] - p[1]) / 6,
        ...b,
      ].join(" ")
    );
  }, "M1180 765") + "Z";

function Nevoa() {
  const primeiro = useRef<HTMLVideoElement>(null),
    segundo = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const players = [primeiro.current!, segundo.current!];
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let timer = 0,
      ativo = 0,
      frame = 0,
      versao = 0;
    function parar() {
      versao++;
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      for (const v of players) {
        v.pause();
        v.classList.remove("on");
      }
    }
    function animar() {
      parar();
      if (motion.matches || document.hidden) return;
      const controle = versao;
      async function iniciar() {
        const atual = players[ativo],
          anterior = players[1 - ativo];
        if (!atual.hasAttribute("src")) atual.src = "/nevoa.mp4";
        atual.currentTime = 0;
        try {
          await atual.play();
        } catch {
          return;
        }
        if (controle !== versao) return;
        atual.style.zIndex = "1";
        anterior.style.zIndex = "0";
        atual.classList.add("on");
        timer = window.setTimeout(() => {
          anterior.classList.remove("on");
          anterior.pause();
        }, 240);
        function proximo() {
          if (controle !== versao) return;
          if (atual.currentTime >= 4.9 || atual.ended) {
            ativo = 1 - ativo;
            void iniciar();
          } else frame = requestAnimationFrame(proximo);
        }
        proximo();
      }
      void iniciar();
    }
    animar();
    motion.addEventListener("change", animar);
    document.addEventListener("visibilitychange", animar);
    return () => {
      parar();
      motion.removeEventListener("change", animar);
      document.removeEventListener("visibilitychange", animar);
    };
  }, []);
  return (
    <>
      <video
        className="bgv"
        ref={primeiro}
        muted
        playsInline
        aria-hidden="true"
      />
      <video
        className="bgv"
        ref={segundo}
        muted
        playsInline
        aria-hidden="true"
      />
    </>
  );
}

export function Vinhedo({
  pinos,
  children,
}: {
  pinos?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="map">
      <div className="world">
        <img className="plate" src="/vinhedo.webp" alt="" />
        <Nevoa />
        <svg
          className="fieldsvg"
          viewBox="0 0 2575 1456"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path className="field-line" d={contorno} pathLength="1" />
        </svg>
        <div className="vignette" />
        {pinos || (
          <div className="mk ready pin-login">
            <div className="dot" />
          </div>
        )}
      </div>
      {children}
    </div>
  );
}

export function Pino({
  n,
  titulo,
  sub,
  onClick,
}: {
  n: number;
  titulo: string;
  sub: string;
  onClick: () => void;
}) {
  return (
    <div className={"mk pino-" + n + (n === 3 ? " ready" : "")}>
      <div className="stem" />
      <div className="dot" />
      <button className="pill" onClick={onClick}>
        <i />
        {titulo}
        <em>· {sub}</em>
      </button>
    </div>
  );
}
