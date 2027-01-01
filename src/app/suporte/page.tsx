"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Mail,
  Receipt,
  RefreshCw,
  Search,
  ShieldCheck,
} from "lucide-react";

const SUPPORT_EMAIL = "gabriel-pontes09@hotmail.com";

interface OrderItem {
  paymentIntentId: string;
  title: string;
  amountCents: number;
  createdAt: string;
  refunded: boolean;
  refundId: string | null;
  canRefund: boolean;
  receiptUrl: string | null;
  jobId: string | null;
}

export default function SupportPage() {
  const [email, setEmail] = useState("");
  const [searching, setSearching] = useState(false);
  const [orders, setOrders] = useState<OrderItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refundingId, setRefundingId] = useState<string | null>(null);
  const [refundNotice, setRefundNotice] = useState<string | null>(null);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSearching(true);
    setError(null);
    setRefundNotice(null);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "lookup", email: email.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Não foi possível consultar.");
        return;
      }
      setOrders(data.orders || []);
    } catch {
      setError("Erro de conexão. Tente novamente ou envie e-mail para " + SUPPORT_EMAIL);
    } finally {
      setSearching(false);
    }
  };

  const handleRefund = async (paymentIntentId: string) => {
    if (!window.confirm("Confirmar cancelamento e reembolso integral na Stripe?")) return;
    setRefundingId(paymentIntentId);
    setError(null);
    setRefundNotice(null);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "refund",
          email: email.trim(),
          paymentIntentId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Não foi possível estornar agora.");
        return;
      }
      setRefundNotice(
        `${data.message || "Reembolso solicitado!"} (Protocolo Stripe: ${data.refundId || "confirmado"})`
      );
      setOrders((prev) =>
        prev
          ? prev.map((o) =>
              o.paymentIntentId === paymentIntentId
                ? { ...o, refunded: true, canRefund: false, refundId: data.refundId || o.refundId }
                : o
            )
          : prev
      );
    } catch {
      setError("Erro ao processar reembolso. Envie e-mail para " + SUPPORT_EMAIL);
    } finally {
      setRefundingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#0C0A09] px-4 py-10 text-stone-100 sm:py-16">
      <div className="mx-auto max-w-2xl">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs font-bold text-stone-300 transition hover:bg-white/10 hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Voltar para o RevivaFoto
        </Link>

        <div className="mt-6 rounded-3xl border border-white/10 bg-stone-900/80 p-6 shadow-2xl sm:p-10">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-500/15 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-emerald-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            Garantia 7 Dias (CDC) • Reembolso em 1 Clique
          </span>

          <h1 className="mt-4 text-2xl font-extrabold text-white sm:text-3xl">
            Central de Suporte &amp; Reembolso
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-stone-400">
            Digite o e-mail usado na sua compra para ver o recibo da Stripe ou
            solicitar <strong>reembolso integral automático em 1 clique</strong>{" "}
            dentro dos 7 dias de garantia.
          </p>

          <form onSubmit={handleLookup} className="mt-6 flex flex-col gap-3 sm:flex-row">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="seuemail@exemplo.com"
              className="flex-1 rounded-xl border border-white/15 bg-stone-950 px-4 py-3 text-sm text-white placeholder:text-stone-500 focus:border-amber-400 focus:outline-none"
            />
            <button
              type="submit"
              disabled={searching}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-black text-white transition hover:bg-emerald-500 disabled:opacity-60"
            >
              {searching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
              Buscar pedidos
            </button>
          </form>

          {error && (
            <p className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs font-bold text-red-300">
              {error}
            </p>
          )}
          {refundNotice && (
            <p className="mt-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs font-bold text-emerald-300">
              <CheckCircle2 className="mr-1.5 inline h-4 w-4" />
              {refundNotice}
            </p>
          )}

          {orders !== null && (
            <div className="mt-6 space-y-3">
              {orders.length === 0 ? (
                <p className="rounded-xl border border-white/10 bg-stone-950/60 p-4 text-xs text-stone-400">
                  Nenhuma compra paga encontrada para <strong>{email}</strong>.
                </p>
              ) : (
                orders.map((o) => (
                  <div
                    key={o.paymentIntentId}
                    className="rounded-2xl border border-white/10 bg-stone-950/70 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-extrabold text-white">{o.title}</p>
                        <p className="text-xs text-stone-400">
                          {(o.amountCents / 100).toLocaleString("pt-BR", {
                            style: "currency",
                            currency: "BRL",
                          })}{" "}
                          • {new Date(o.createdAt).toLocaleString("pt-BR")}
                        </p>
                      </div>
                      {o.refunded ? (
                        <span className="rounded-full bg-amber-500/20 px-3 py-1 text-xs font-extrabold text-amber-300">
                          Reembolsado
                        </span>
                      ) : (
                        <span className="rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-extrabold text-emerald-300">
                          Pago
                        </span>
                      )}
                    </div>

                    <div className="mt-3 flex flex-wrap gap-2">
                      {o.receiptUrl && (
                        <a
                          href={o.receiptUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-2 text-xs font-bold text-white hover:bg-white/20"
                        >
                          <Receipt className="h-3.5 w-3.5" />
                          Ver recibo Stripe
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                      {o.canRefund && (
                        <button
                          type="button"
                          disabled={refundingId === o.paymentIntentId}
                          onClick={() => handleRefund(o.paymentIntentId)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-red-600/90 px-3 py-2 text-xs font-extrabold text-white hover:bg-red-500 disabled:opacity-60"
                        >
                          {refundingId === o.paymentIntentId ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <RefreshCw className="h-3.5 w-3.5" />
                          )}
                          Pedir reembolso 100%
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          <div className="mt-8 border-t border-white/10 pt-5 text-xs text-stone-400">
            <p className="flex items-center gap-1.5">
              <Mail className="h-3.5 w-3.5 text-amber-300" />
              Atendimento direto:{" "}
              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                className="font-bold text-amber-300 hover:underline"
              >
                {SUPPORT_EMAIL}
              </a>
            </p>
            <p className="mt-2 text-[11px] text-stone-500">
              Desenvolvido e garantido por{" "}
              <strong className="text-stone-300">juser.dev</strong> • Pagamentos
              processados com segurança pela Stripe.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
