"use client";

// Avisos do sistema, no leiaute novo (claro e escuro):
// - sucesso e informação aparecem como um aviso discreto no canto, que some sozinho;
// - erro e atenção abrem uma janela no centro, que pede um clique para fechar.
import React, { useEffect } from "react";
import {
  CheckCircleIcon,
  ExclamationTriangleIcon,
  InformationCircleIcon,
  XCircleIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";

export type AlertType = "success" | "error" | "warning" | "info";

interface AlertModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: AlertType;
  title: string;
  message: string;
}

const estilos: Record<AlertType, { icone: React.ComponentType<React.SVGProps<SVGSVGElement>>; circulo: string; barra: string }> = {
  success: { icone: CheckCircleIcon, circulo: "bg-emerald-50 text-emerald-600", barra: "bg-emerald-500" },
  info: { icone: InformationCircleIcon, circulo: "bg-brand-50 text-brand-600", barra: "bg-brand-500" },
  warning: { icone: ExclamationTriangleIcon, circulo: "bg-amber-50 text-amber-600", barra: "bg-amber-500" },
  error: { icone: XCircleIcon, circulo: "bg-rose-50 text-rose-600", barra: "bg-rose-500" },
};

const TEMPO_AVISO_MS = 3500;

export default function AlertModal({ isOpen, onClose, type, title, message }: AlertModalProps) {
  const discreto = type === "success" || type === "info";
  const { icone: Icone, circulo, barra } = estilos[type];

  // O aviso discreto some sozinho; a janela fecha com Esc.
  useEffect(() => {
    if (!isOpen) return;
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", tecla);
    const tempo = discreto ? window.setTimeout(onClose, TEMPO_AVISO_MS) : undefined;
    return () => {
      window.removeEventListener("keydown", tecla);
      if (tempo) window.clearTimeout(tempo);
    };
  }, [isOpen, discreto, onClose, message]);

  if (!isOpen) return null;

  if (discreto) {
    return (
      <div className="pointer-events-none fixed inset-x-0 top-4 z-[60] flex justify-center px-4 sm:inset-x-auto sm:right-6 sm:top-20 sm:justify-end">
        <div
          role="status"
          aria-live="polite"
          className="animar-entrada pointer-events-auto relative flex w-full max-w-sm items-start gap-3 overflow-hidden rounded-xl border border-slate-200 bg-white p-4 pl-5 shadow-elevado"
        >
          <span className={`absolute inset-y-0 left-0 w-1 ${barra}`} />
          <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full ${circulo}`}>
            <Icone className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1 pt-0.5">
            <p className="text-sm font-semibold text-slate-900">{title}</p>
            {message && <p className="mt-0.5 text-sm text-slate-600">{message}</p>}
          </div>
          <button type="button" onClick={onClose} className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Fechar aviso">
            <XMarkIcon className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4" role="alertdialog" aria-modal="true" aria-labelledby="aviso-titulo">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-[1px]" onClick={onClose} />
      <div className="animar-entrada relative w-full max-w-md rounded-[var(--radius-card)] border border-slate-200 bg-white p-6 shadow-elevado">
        <div className="flex items-start gap-4">
          <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-full ${circulo}`}>
            <Icone className="h-6 w-6" />
          </span>
          <div className="min-w-0 flex-1">
            <h3 id="aviso-titulo" className="font-display text-lg font-semibold text-slate-900">
              {title}
            </h3>
            <p className="mt-1 text-sm text-slate-600 whitespace-pre-line">{message}</p>
          </div>
        </div>
        <div className="mt-6 flex justify-end">
          <button
            type="button"
            autoFocus
            onClick={onClose}
            className="inline-flex h-10 items-center rounded-lg bg-brand-600 px-5 text-sm font-medium text-white shadow-sm hover:bg-brand-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
          >
            Entendi
          </button>
        </div>
      </div>
    </div>
  );
}
