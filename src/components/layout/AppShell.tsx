"use client";

// Estrutura das telas internas: barra lateral recolhível à esquerda e barra do topo com busca,
// "Nova OS" e o menu do usuário. Login, cadastro e a página inicial abrem sem ela.
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import {
  Bars3Icon,
  XMarkIcon,
  MagnifyingGlassIcon,
  PlusIcon,
  ChevronDoubleLeftIcon,
  ChevronDoubleRightIcon,
  ArrowRightStartOnRectangleIcon,
  SunIcon,
  MoonIcon,
  ComputerDesktopIcon,
} from "@heroicons/react/24/outline";
import { createClient } from "@/utils/supabase/client";
import { MENU, ROTAS_SEM_MENU, itemAtivo } from "./menu";
import { CHAVE_TEMA, aplicarTema, type Tema } from "./tema";

const CHAVE_RECOLHIDO = "wss:menu-recolhido";

function iniciais(nome: string) {
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return "?";
  return (partes[0][0] + (partes.length > 1 ? partes[partes.length - 1][0] : "")).toUpperCase();
}

function Marca({ recolhido }: { recolhido: boolean }) {
  return (
    <Link href="/painel" className="flex items-center gap-3 px-2 h-16 shrink-0" title="WSS Service Solutions">
      <span className="grid place-items-center w-9 h-9 rounded-xl bg-[#ffffff] shadow-card shrink-0 overflow-hidden">
        <Image src="/logo2.png" alt="" width={36} height={36} className="scale-150" />
      </span>
      {!recolhido && (
        <span className="leading-tight">
          <span className="block font-display font-semibold text-white tracking-tight">WSS Service</span>
          <span className="block text-[11px] uppercase tracking-[0.18em] text-brand-300">Solutions</span>
        </span>
      )}
    </Link>
  );
}

function Navegacao({ recolhido, aoNavegar }: { recolhido: boolean; aoNavegar?: () => void }) {
  const caminho = usePathname() ?? "";
  return (
    <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
      {MENU.map((grupo) => (
        <div key={grupo.titulo}>
          {!recolhido && (
            <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-brand-300/80">
              {grupo.titulo}
            </p>
          )}
          <ul className="space-y-1">
            {grupo.itens.map((item) => {
              const ativo = itemAtivo(item, caminho);
              const Icone = item.icone;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={aoNavegar}
                    title={recolhido ? item.rotulo : undefined}
                    aria-current={ativo ? "page" : undefined}
                    className={`group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-150 ${
                      ativo
                        ? "bg-white/12 text-white shadow-[inset_2px_0_0_0_var(--color-brand-300)]"
                        : "text-brand-100/80 hover:bg-white/6 hover:text-white"
                    } ${recolhido ? "justify-center" : ""}`}
                  >
                    <Icone className={`w-5 h-5 shrink-0 ${ativo ? "text-white" : "text-brand-300 group-hover:text-white"}`} />
                    {!recolhido && <span className="truncate">{item.rotulo}</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function MenuUsuario({ user }: { user: User | null }) {
  const [aberto, setAberto] = useState(false);
  const router = useRouter();
  const ref = useRef<HTMLDivElement>(null);
  const nome: string = user?.user_metadata?.full_name || user?.email || "";

  useEffect(() => {
    if (!aberto) return;
    const fechar = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setAberto(false);
    };
    document.addEventListener("mousedown", fechar);
    return () => document.removeEventListener("mousedown", fechar);
  }, [aberto]);

  const sair = async () => {
    await createClient().auth.signOut();
    router.push("/login");
    router.refresh();
  };

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setAberto((v) => !v)}
        className="flex items-center gap-2 rounded-full pl-1 pr-2 py-1 hover:bg-slate-100 transition-colors"
        aria-haspopup="menu"
        aria-expanded={aberto}
      >
        <span className="grid place-items-center w-8 h-8 rounded-full bg-brand-600 text-white text-xs font-semibold">
          {iniciais(nome)}
        </span>
        <span className="hidden sm:block text-sm font-medium text-slate-700 max-w-[10rem] truncate">{nome}</span>
      </button>
      {aberto && (
        <div
          role="menu"
          className="animar-entrada absolute right-0 mt-2 w-56 rounded-xl border border-slate-200 bg-white p-1 shadow-elevado z-50"
        >
          <div className="px-3 py-2 border-b border-slate-100 mb-1">
            <p className="text-xs text-slate-500">Conectado como</p>
            <p className="text-sm font-medium text-slate-900 truncate">{nome}</p>
          </div>
          <button
            type="button"
            role="menuitem"
            onClick={sair}
            className="w-full flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-rose-600 hover:bg-rose-50"
          >
            <ArrowRightStartOnRectangleIcon className="w-4 h-4" />
            Sair
          </button>
        </div>
      )}
    </div>
  );
}

const PROXIMO_TEMA: Record<Tema, Tema> = { claro: "escuro", escuro: "sistema", sistema: "claro" };
const NOME_TEMA: Record<Tema, string> = { claro: "Tema claro", escuro: "Tema escuro", sistema: "Tema do aparelho" };

function BotaoTema() {
  const [tema, setTema] = useState<Tema>("sistema");

  useEffect(() => {
    const salvo = (localStorage.getItem(CHAVE_TEMA) as Tema | null) ?? "sistema";
    setTema(salvo);
    // No modo "sistema", acompanha a troca de claro/escuro do aparelho.
    const consulta = window.matchMedia("(prefers-color-scheme: dark)");
    const aoMudar = () => {
      if ((localStorage.getItem(CHAVE_TEMA) ?? "sistema") === "sistema") aplicarTema("sistema");
    };
    consulta.addEventListener("change", aoMudar);
    return () => consulta.removeEventListener("change", aoMudar);
  }, []);

  const trocar = () => {
    const novo = PROXIMO_TEMA[tema];
    localStorage.setItem(CHAVE_TEMA, novo);
    aplicarTema(novo);
    setTema(novo);
  };

  const Icone = tema === "claro" ? SunIcon : tema === "escuro" ? MoonIcon : ComputerDesktopIcon;
  return (
    <button
      type="button"
      onClick={trocar}
      title={`${NOME_TEMA[tema]} (clique para trocar)`}
      aria-label={`${NOME_TEMA[tema]}. Trocar tema`}
      className="grid place-items-center w-9 h-9 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
    >
      <Icone className="w-5 h-5" />
    </button>
  );
}

function BuscaGlobal() {
  const router = useRouter();
  const campo = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const atalho = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        campo.current?.focus();
      }
    };
    window.addEventListener("keydown", atalho);
    return () => window.removeEventListener("keydown", atalho);
  }, []);

  return (
    <form
      role="search"
      className="relative hidden md:block w-full max-w-md"
      onSubmit={(e) => {
        e.preventDefault();
        const termo = campo.current?.value.trim() ?? "";
        router.push(termo ? `/servicos?busca=${encodeURIComponent(termo)}` : "/servicos");
        campo.current?.blur();
      }}
    >
      <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
      <input
        ref={campo}
        type="search"
        placeholder="Buscar OS, cliente ou equipamento"
        className="w-full h-10 rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-16 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-brand-400 focus:ring-2 focus:ring-brand-100 outline-none transition"
      />
      <kbd className="absolute right-3 top-1/2 -translate-y-1/2 rounded border border-slate-200 bg-white px-1.5 text-[10px] font-medium text-slate-400">
        Ctrl K
      </kbd>
    </form>
  );
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  const caminho = usePathname() ?? "";
  const [user, setUser] = useState<User | null>(null);
  const [recolhido, setRecolhido] = useState(false);
  const [menuCelular, setMenuCelular] = useState(false);
  const semMenu = ROTAS_SEM_MENU.includes(caminho) || caminho.startsWith("/auth");

  useEffect(() => {
    setRecolhido(localStorage.getItem(CHAVE_RECOLHIDO) === "1");
  }, []);

  useEffect(() => {
    if (semMenu) return;
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => setUser(data.user));
    const { data } = supabase.auth.onAuthStateChange((_evento, sessao) => setUser(sessao?.user ?? null));
    return () => data.subscription.unsubscribe();
  }, [semMenu]);

  useEffect(() => setMenuCelular(false), [caminho]);

  if (semMenu) return <>{children}</>;

  const alternar = () => {
    setRecolhido((v) => {
      localStorage.setItem(CHAVE_RECOLHIDO, v ? "0" : "1");
      return !v;
    });
  };

  return (
    <div className="min-h-screen">
      {/* Barra lateral fixa (computador) */}
      <aside
        className={`hidden lg:flex fixed inset-y-0 left-0 z-40 flex-col bg-brand-950 bg-gradient-to-b from-brand-900 to-brand-950 transition-[width] duration-200 ${
          recolhido ? "w-[4.5rem]" : "w-64"
        }`}
      >
        <div className="px-3">
          <Marca recolhido={recolhido} />
        </div>
        <Navegacao recolhido={recolhido} />
        <button
          type="button"
          onClick={alternar}
          className="m-3 flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-brand-200 hover:bg-white/6 hover:text-white transition-colors"
          title={recolhido ? "Abrir menu" : "Recolher menu"}
        >
          {recolhido ? <ChevronDoubleRightIcon className="w-4 h-4" /> : <ChevronDoubleLeftIcon className="w-4 h-4" />}
          {!recolhido && "Recolher"}
        </button>
      </aside>

      {/* Menu do celular */}
      {menuCelular && (
        <div className="lg:hidden fixed inset-0 z-50">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setMenuCelular(false)} />
          <aside className="animar-entrada absolute inset-y-0 left-0 w-72 flex flex-col bg-gradient-to-b from-brand-900 to-brand-950">
            <div className="flex items-center justify-between px-3">
              <Marca recolhido={false} />
              <button
                type="button"
                onClick={() => setMenuCelular(false)}
                className="p-2 text-brand-200 hover:text-white"
                aria-label="Fechar menu"
              >
                <XMarkIcon className="w-6 h-6" />
              </button>
            </div>
            <Navegacao recolhido={false} aoNavegar={() => setMenuCelular(false)} />
          </aside>
        </div>
      )}

      <div className={`flex min-h-screen flex-col transition-[padding] duration-200 ${recolhido ? "lg:pl-[4.5rem]" : "lg:pl-64"}`}>
        <header className="sticky top-0 z-30 h-16 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
          <div className="h-full px-4 sm:px-6 lg:px-8 flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMenuCelular(true)}
              className="lg:hidden -ml-1 p-2 text-slate-600 hover:text-slate-900"
              aria-label="Abrir menu"
            >
              <Bars3Icon className="w-6 h-6" />
            </button>
            <BuscaGlobal />
            <div className="ml-auto flex items-center gap-2">
              <Link
                href="/servicos/cadastrar"
                className="inline-flex items-center gap-1.5 h-9 rounded-lg bg-brand-600 px-3 text-sm font-medium text-white shadow-sm hover:bg-brand-700 transition-colors"
              >
                <PlusIcon className="w-4 h-4" />
                <span>Nova OS</span>
              </Link>
              <BotaoTema />
              <MenuUsuario user={user} />
            </div>
          </div>
        </header>
        <main className="flex-1 w-full max-w-[96rem] mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">{children}</main>
        <footer className="px-4 sm:px-6 lg:px-8 py-4 text-xs text-slate-400">
          © {new Date().getFullYear()} WSS Service Solutions
        </footer>
      </div>
    </div>
  );
}
