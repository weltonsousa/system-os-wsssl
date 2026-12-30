"use client";
import { useAlert } from "@/components/ui/AlertContext";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/utils/supabase/client";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const { showError } = useAlert();
  const supabase = createClient();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    if (!email || !password) {
      showError("Por favor, preencha todos os campos.");
      setIsLoading(false);
      return;
    }

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        throw error;
      }

      router.push("/painel");
      router.refresh();
    } catch (error) {
      console.error("Login Error:", error);
      showError("Login ou senha inválidos");
    } finally {
      setIsLoading(false);
    }
  };

  const campo =
    "w-full h-11 px-3 rounded-lg border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100 transition disabled:opacity-60";

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      <section className="relative hidden lg:flex flex-col justify-between overflow-hidden bg-gradient-to-br from-brand-800 via-brand-900 to-brand-950 p-12 text-white">
        <div
          aria-hidden
          className="absolute -right-32 -top-32 w-[28rem] h-[28rem] rounded-full bg-brand-500/20 blur-3xl"
        />
        <div
          aria-hidden
          className="absolute -left-24 bottom-0 w-80 h-80 rounded-full bg-brand-300/10 blur-3xl"
        />
        <div className="relative flex items-center gap-3">
          <span className="grid place-items-center w-11 h-11 rounded-xl bg-[#ffffff] overflow-hidden">
            <Image src="/logo2.png" alt="" width={44} height={44} className="scale-150" />
          </span>
          <span className="leading-tight">
            <span className="block font-display text-lg font-semibold text-white">WSS Service</span>
            <span className="block text-[11px] uppercase tracking-[0.2em] text-brand-200">Solutions</span>
          </span>
        </div>
        <div className="relative max-w-md space-y-4">
          <h1 className="font-display text-4xl font-semibold leading-tight text-white">
            Ordens de serviço, vendas e financeiro num só lugar.
          </h1>
          <p className="text-brand-100/80">
            Acompanhe cada atendimento do equipamento à entrega, e veja o que entra e sai do caixa da empresa.
          </p>
        </div>
        <p className="relative text-xs text-brand-200/70">© {new Date().getFullYear()} WSS Service Solutions</p>
      </section>

      <section className="flex items-center justify-center p-6 sm:p-12 bg-white">
        <div className="w-full max-w-sm">
          <div className="lg:hidden mb-8 flex justify-center">
            <Image src="/logo2.png" alt="WSS Service Solutions" width={120} height={120} />
          </div>
          <h2 className="font-display text-2xl font-semibold text-slate-900">Acessar o sistema</h2>
          <p className="mt-1 mb-8 text-sm text-slate-500">Entre com o e-mail e a senha da sua conta.</p>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="email" className="block mb-1.5 text-sm font-medium text-slate-700">
                E-mail
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="seu@email.com"
                className={campo}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={isLoading}
              />
            </div>
            <div>
              <label htmlFor="senha" className="block mb-1.5 text-sm font-medium text-slate-700">
                Senha
              </label>
              <input
                id="senha"
                type="password"
                autoComplete="current-password"
                placeholder="Sua senha"
                className={campo}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={isLoading}
              />
            </div>
            <button
              type="submit"
              disabled={isLoading}
              className="w-full h-11 rounded-lg bg-brand-600 text-white font-medium shadow-sm hover:bg-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
            >
              {isLoading ? "Entrando..." : "Entrar"}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
