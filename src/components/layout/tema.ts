// Tema claro ou escuro, guardado no navegador. "sistema" segue o aparelho.
export type Tema = "claro" | "escuro" | "sistema";
export const CHAVE_TEMA = "wss:tema";

/** Script que roda antes da página aparecer, para não piscar o tema claro no modo escuro. */
export const SCRIPT_TEMA = `(function(){try{var t=localStorage.getItem('${CHAVE_TEMA}')||'sistema';var e=t==='escuro'||(t==='sistema'&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',e);}catch(_){}})();`;

export function aplicarTema(tema: Tema) {
  const escuro =
    tema === "escuro" || (tema === "sistema" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", escuro);
}
