"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Heart,
  Loader2,
  Lock,
  ShieldCheck,
  Sparkles,
  Star,
  Upload,
  Video,
  Volume2,
  VolumeX,
  Wand2,
} from "lucide-react";
import {
  BUMP_PRICE_CENTS,
  formatPriceBRL,
  MAIN_ORIGINAL_PRICE_LABEL,
  MAIN_PRICE_CENTS,
} from "@/lib/stripe";
import { trackMetaEvent } from "@/lib/meta-pixel";

async function compressPhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const maxDim = 1200;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        const ratio = Math.min(maxDim / width, maxDim / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      }
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return reject(new Error("Canvas indisponível."));
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL("image/jpeg", 0.88));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Não foi possível ler essa imagem."));
    };
    img.src = url;
  });
}

const TESTIMONIALS = [
  {
    name: "Fernanda S.",
    city: "São Paulo, SP",
    text: "Mostrei pra minha mãe o vídeo do meu avô sorrindo de uma foto de 1984. Ela chorou de emoção na hora.",
  },
  {
    name: "Carlos Eduardo",
    city: "Belo Horizonte, MG",
    text: "Tirei foto com o celular de uma foto rasgada dos meus pais. Ficou nítida parecendo câmera profissional!",
  },
  {
    name: "Juliana M.",
    city: "Salvador, BA",
    text: "Paguei no Pix, em menos de 1 minuto já baixei a foto HD e o vídeo no celular. Sem assinatura chata.",
  },
];

const FAQS = [
  {
    q: "Tem mensalidade ou assinatura escondida?",
    a: "Não! Você paga uma única vez (R$ 29,90 no Pix ou Cartão) e baixa sua foto em Alta Definição + vídeo MP4 para sempre.",
  },
  {
    q: "Posso tirar foto de uma foto antiga de papel com o celular?",
    a: "Sim! Mesmo fotos tiradas de álbuns antigos, amareladas, borradas ou em preto e branco funcionam perfeitamente.",
  },
  {
    q: "Quanto tempo demora para ficar pronto?",
    a: "Assim que o Pix confirma (na hora), nossa IA processa e entrega sua foto 2x HD e o vídeo animado em cerca de 30 a 60 segundos.",
  },
  {
    q: "E se eu não gostar do resultado?",
    a: "Você tem garantia total de 7 dias pelo Código de Defesa do Consumidor.",
  },
];

export default function HomePage() {
  const fileRef = useRef<HTMLInputElement>(null);
  const demoVideoRef = useRef<HTMLVideoElement>(null);
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [demoSlider, setDemoSlider] = useState(50);
  const [demoMuted, setDemoMuted] = useState(true);
  const [sliderPos, setSliderPos] = useState(50);
  const [includeBump, setIncludeBump] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const totalCents = MAIN_PRICE_CENTS + (includeBump ? BUMP_PRICE_CENTS : 0);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError(null);
    try {
      const compressed = await compressPhoto(file);
      setPhotoDataUrl(compressed);
      trackMetaEvent("ViewContent", {
        content_name: "Photo Uploaded",
        value: MAIN_PRICE_CENTS / 100,
        currency: "BRL",
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao carregar foto.");
    }
  };

  const handleCheckout = async () => {
    if (!photoDataUrl) {
      fileRef.current?.click();
      return;
    }
    setError(null);
    setLoading(true);
    try {
      trackMetaEvent("InitiateCheckout", {
        value: totalCents / 100,
        currency: "BRL",
      });
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ photoDataUrl, includeBump }),
      });
      const data = await res.json();
      if (!res.ok || !data.url) {
        throw new Error(data.error || "Não foi possível abrir o pagamento.");
      }
      window.location.href = data.url;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao iniciar Pix.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0C0A09] pb-24 text-stone-100 sm:pb-12">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0C0A09]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <img
              src="/logo.jpg"
              alt="RevivaFoto"
              className="h-10 w-10 rounded-xl object-cover shadow-lg ring-1 ring-amber-400/35"
            />
            <span className="text-lg font-extrabold tracking-tight text-white">
              Reviva<span className="text-amber-300">Foto</span>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/suporte"
              className="hidden rounded-full border border-white/10 bg-white/5 px-3.5 py-2 text-xs font-bold text-stone-300 transition hover:bg-white/10 hover:text-white sm:inline-flex"
            >
              Suporte &amp; Reembolso
            </Link>
            <a
              href="#restaurar"
              className="rounded-full bg-emerald-600 px-4 py-2 text-xs font-black text-white shadow-lg shadow-emerald-600/25 transition hover:bg-emerald-500"
            >
              Restaurar agora →
            </a>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 pt-6 sm:pt-10">
        {/* Hero Headline */}
        <div className="mx-auto max-w-2xl text-center">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-3.5 py-1 text-xs font-bold text-amber-300">
            <Sparkles className="h-3.5 w-3.5" />
            Restauração 2x HD + Vídeo Sorrindo com IA
          </div>

          <h1 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl">
            Veja quem você ama{" "}
            <span
              className="italic text-amber-300"
              style={{ fontFamily: "var(--font-serif)" }}
            >
              sorrir de novo
            </span>{" "}
            em 1 minuto
          </h1>

          <p className="mt-3 text-sm leading-relaxed text-stone-300 sm:text-base">
            Envie qualquer foto antiga, borrada ou de álbum de papel. Nossa IA
            restaura em <strong>Alta Definição</strong> e cria um{" "}
            <strong>vídeo realista</strong> da pessoa sorrindo e piscando —{" "}
            <strong>sem assinatura</strong>.
          </p>
        </div>

        {/* Direct-to-Action 2-Column Hero Grid: Upload First + Interactive Demo */}
        <section
          id="restaurar"
          className="mt-8 grid items-start gap-6 lg:grid-cols-12"
        >
          {/* Left: Direct 1-Click Upload & Pix Card */}
          <div className="rounded-3xl border border-amber-400/25 bg-stone-900/90 p-5 shadow-2xl sm:p-6 lg:col-span-7">
            {/* Bright, High-Contrast Offer Card */}
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-amber-300/80 bg-gradient-to-r from-amber-50 via-white to-emerald-50 px-4 py-3.5 text-stone-900 shadow-lg">
              <div>
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/25 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-amber-900">
                  ✨ Oferta Especial • Sem Assinatura
                </span>
                <p className="mt-1 text-xs font-bold text-stone-600">
                  Foto 2x HD + Vídeo Sorrindo MP4 (pagamento único)
                </p>
              </div>
              <div className="text-right">
                <p className="text-[11px] font-bold text-stone-400 line-through">
                  {MAIN_ORIGINAL_PRICE_LABEL}
                </p>
                <p className="text-2xl font-black leading-none text-emerald-600">
                  {formatPriceBRL(MAIN_PRICE_CENTS)}
                  <span className="ml-1 text-xs font-extrabold text-emerald-700">
                    Pix
                  </span>
                </p>
              </div>
            </div>

            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />

            {!photoDataUrl ? (
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="group flex w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-amber-400/50 bg-stone-950/70 px-6 py-11 text-center transition hover:border-amber-400 hover:bg-stone-950"
              >
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-400/15 text-amber-300 transition group-hover:scale-105">
                  <Upload className="h-8 w-8" />
                </div>
                <p className="mt-4 text-lg font-extrabold text-white">
                  Toque aqui para escolher a foto antiga
                </p>
                <p className="mt-1 text-xs text-stone-400">
                  Pode ser foto de álbum tirada com o celular • JPG, PNG ou HEIC
                </p>
              </button>
            ) : (
              <div className="space-y-3">
                <div className="relative aspect-[4/5] max-h-[400px] w-full overflow-hidden rounded-2xl border border-white/15 bg-black">
                  <img
                    src={photoDataUrl}
                    alt="Prévia restaurada"
                    className="h-full w-full object-cover"
                    style={{
                      filter: "contrast(1.12) saturate(1.18) brightness(1.04)",
                    }}
                  />
                  <div
                    className="absolute inset-0 overflow-hidden"
                    style={{ width: `${sliderPos}%` }}
                  >
                    <img
                      src={photoDataUrl}
                      alt="Original"
                      className="h-full w-full max-w-none object-cover"
                      style={{
                        width: "100%",
                        filter: "sepia(0.35) contrast(0.9) blur(0.6px)",
                      }}
                    />
                  </div>
                  <div
                    className="pointer-events-none absolute inset-y-0 w-0.5 bg-amber-300 shadow"
                    style={{ left: `${sliderPos}%` }}
                  />
                  <span className="absolute left-3 top-3 rounded-full bg-black/75 px-2.5 py-1 text-[10px] font-extrabold uppercase text-stone-300">
                    Sua foto
                  </span>
                  <span className="absolute right-3 top-3 rounded-full bg-emerald-600/90 px-2.5 py-1 text-[10px] font-extrabold uppercase text-white">
                    Prévia HD
                  </span>
                  <input
                    type="range"
                    min={5}
                    max={95}
                    value={sliderPos}
                    onChange={(e) => setSliderPos(Number(e.target.value))}
                    aria-label="Comparar antes e depois"
                    className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
                  />
                </div>
                <div className="flex items-center justify-between text-xs text-stone-400">
                  <span>👆 Arraste na foto para comparar</span>
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="font-bold text-amber-300 hover:underline"
                  >
                    Trocar foto
                  </button>
                </div>
              </div>
            )}

            {/* Included Deliverables */}
            <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
              <div className="flex items-center gap-2 rounded-xl bg-white/5 p-3">
                <Wand2 className="h-4 w-4 shrink-0 text-amber-300" />
                <span className="font-semibold text-stone-200">
                  Foto restaurada em 2x HD
                </span>
              </div>
              <div className="flex items-center gap-2 rounded-xl bg-white/5 p-3">
                <Video className="h-4 w-4 shrink-0 text-rose-400" />
                <span className="font-semibold text-stone-200">
                  Vídeo animado sorrindo
                </span>
              </div>
            </div>

            {/* Order Bump (+R$ 9,90) */}
            <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-2xl border border-amber-400/35 bg-amber-400/10 p-3.5 transition hover:bg-amber-400/15">
              <input
                type="checkbox"
                checked={includeBump}
                onChange={(e) => setIncludeBump(e.target.checked)}
                className="mt-1 h-4 w-4 accent-emerald-500"
              />
              <div className="text-xs">
                <p className="font-extrabold text-amber-200">
                  SIM! Levar Pack Família (+2 fotos extras em HD) por apenas{" "}
                  {formatPriceBRL(BUMP_PRICE_CENTS)}
                </p>
                <p className="mt-0.5 text-stone-300">
                  Economize 70% e restaure mais lembranças da família.
                </p>
              </div>
            </label>

            {error && (
              <p className="mt-3 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs font-bold text-red-300">
                {error}
              </p>
            )}

            {/* Main CTA */}
            <button
              type="button"
              disabled={loading}
              onClick={handleCheckout}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#16A34A] px-6 py-4 text-base font-black text-white shadow-xl shadow-emerald-600/25 transition hover:bg-[#15803d] disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Abrindo Pix seguro...
                </>
              ) : (
                <>
                  {photoDataUrl
                    ? `Restaurar + Animar por ${formatPriceBRL(totalCents)} no Pix`
                    : "Escolher foto para restaurar agora"}
                  <ArrowRight className="h-5 w-5" />
                </>
              )}
            </button>

            <div className="mt-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] font-semibold text-stone-400">
              <span className="inline-flex items-center gap-1">
                <Lock className="h-3 w-3 text-emerald-400" />
                Pagamento único (sem mensalidade)
              </span>
              <span>•</span>
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="h-3 w-3 text-amber-300" />
                Garantia de 7 dias
              </span>
            </div>
          </div>

          {/* Right: Live Auto-Playing Video Example */}
          <div className="rounded-3xl border border-white/10 bg-stone-900/70 p-4 shadow-xl lg:col-span-5">
            <div className="mb-3 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-amber-300">
                <Video className="h-4 w-4" />
                Veja como fica (ao vivo)
              </span>
              <button
                type="button"
                onClick={() => {
                  const next = !demoMuted;
                  setDemoMuted(next);
                  if (demoVideoRef.current) {
                    demoVideoRef.current.muted = next;
                  }
                }}
                className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-white/20"
              >
                {demoMuted ? (
                  <>
                    <VolumeX className="h-3.5 w-3.5" />
                    Ativar som
                  </>
                ) : (
                  <>
                    <Volume2 className="h-3.5 w-3.5 text-emerald-400" />
                    Som ligado
                  </>
                )}
              </button>
            </div>
            <div className="relative aspect-[9/16] max-h-[470px] w-full overflow-hidden rounded-2xl border border-white/10 bg-black">
              <video
                ref={demoVideoRef}
                src="/demo-reviva.mp4"
                autoPlay
                loop
                muted={demoMuted}
                playsInline
                controls
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </section>

        {/* Interactive Before / After Demo */}
        <section className="mx-auto mt-12 max-w-2xl rounded-3xl border border-white/10 bg-stone-900/70 p-5 shadow-xl">
          <div className="mb-3 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-400">
              <Wand2 className="h-4 w-4" />
              Teste o Antes &amp; Depois (arraste)
            </span>
            <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-300">
              2x Alta Definição
            </span>
          </div>
          <div className="relative aspect-[4/5] max-h-[400px] w-full overflow-hidden rounded-2xl border border-white/10 bg-black">
            <img
              src="/demo-couple.jpg"
              alt="Exemplo restaurado em HD"
              className="h-full w-full object-cover"
              style={{ filter: "contrast(1.12) saturate(1.18) brightness(1.04)" }}
            />
            <div
              className="absolute inset-0 overflow-hidden"
              style={{ width: `${demoSlider}%` }}
            >
              <img
                src="/demo-couple.jpg"
                alt="Exemplo foto antiga"
                className="h-full w-full max-w-none object-cover"
                style={{
                  width: "100%",
                  filter: "sepia(0.85) contrast(0.82) brightness(0.9) blur(2.5px)",
                }}
              />
            </div>
            <div
              className="pointer-events-none absolute inset-y-0 w-0.5 bg-amber-300 shadow"
              style={{ left: `${demoSlider}%` }}
            />
            <span className="absolute left-3 top-3 rounded-full bg-black/75 px-2.5 py-1 text-[10px] font-extrabold uppercase text-stone-300">
              Antes
            </span>
            <span className="absolute right-3 top-3 rounded-full bg-emerald-600/90 px-2.5 py-1 text-[10px] font-extrabold uppercase text-white">
              Depois (HD)
            </span>
            <input
              type="range"
              min={5}
              max={95}
              value={demoSlider}
              onChange={(e) => setDemoSlider(Number(e.target.value))}
              aria-label="Arraste para comparar exemplo antes e depois"
              className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
            />
          </div>
        </section>

        {/* How It Works (3 simple steps) */}
        <section className="mx-auto mt-12 max-w-4xl">
          <h2 className="text-center text-xl font-extrabold text-white sm:text-2xl">
            Como funciona em 3 passos simples
          </h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            {[
              {
                step: "1",
                title: "Escolha a foto",
                desc: "Suba direto da galeria do celular — pode ser foto antiga ou foto de álbum.",
              },
              {
                step: "2",
                title: "Pague 1x no Pix",
                desc: "Só R$ 29,90 pagamento único. Sem cadastro longo e sem mensalidade.",
              },
              {
                step: "3",
                title: "Baixe em 1 minuto",
                desc: "Receba a foto restaurada em 2x HD + o vídeo animado pronto pro WhatsApp.",
              },
            ].map((s) => (
              <div
                key={s.step}
                className="rounded-2xl border border-white/10 bg-stone-900/60 p-5"
              >
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-amber-400/20 text-sm font-black text-amber-300">
                  {s.step}
                </span>
                <h3 className="mt-3 text-sm font-extrabold text-white">
                  {s.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-stone-400">
                  {s.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Testimonials */}
        <section className="mx-auto mt-12 max-w-4xl">
          <h2 className="text-center text-xl font-extrabold text-white sm:text-2xl">
            Quem restaurou, emocionou a família
          </h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            {TESTIMONIALS.map((t) => (
              <div
                key={t.name}
                className="rounded-2xl border border-white/10 bg-stone-900/60 p-5"
              >
                <div className="flex gap-0.5 text-amber-400">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="h-3.5 w-3.5 fill-current" />
                  ))}
                </div>
                <p className="mt-3 text-xs leading-relaxed text-stone-200">
                  &ldquo;{t.text}&rdquo;
                </p>
                <p className="mt-3 text-[11px] font-bold text-stone-400">
                  {t.name} • {t.city}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Quick FAQ */}
        <section className="mx-auto mt-12 max-w-3xl">
          <h2 className="text-center text-xl font-extrabold text-white sm:text-2xl">
            Dúvidas frequentes
          </h2>
          <div className="mt-5 space-y-3">
            {FAQS.map((f) => (
              <div
                key={f.q}
                className="rounded-2xl border border-white/10 bg-stone-900/60 p-4"
              >
                <h3 className="flex items-center gap-2 text-sm font-extrabold text-white">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                  {f.q}
                </h3>
                <p className="mt-1.5 pl-6 text-xs leading-relaxed text-stone-400">
                  {f.a}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* 7-Day Guarantee + Signed by juser.dev Footer */}
        <section className="mx-auto mt-12 max-w-3xl rounded-3xl border border-emerald-500/25 bg-emerald-950/20 p-6 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-400">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h3 className="mt-3 text-lg font-extrabold text-white">
            Garantia Blindada de 7 Dias • Dinheiro de Volta em 1 Clique
          </h3>
          <p className="mx-auto mt-2 max-w-xl text-xs leading-relaxed text-stone-300">
            Sua compra é processada com segurança pela <strong>Stripe</strong>.
            Se você não ficar 100% emocionado com o resultado, pode pedir{" "}
            <strong>reembolso integral automático em 1 clique</strong> direto na
            nossa central de suporte, sem burocracia.
          </p>
          <Link
            href="/suporte"
            className="mt-4 inline-flex items-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-4 py-2.5 text-xs font-extrabold text-emerald-300 transition hover:bg-emerald-500/25"
          >
            <ShieldCheck className="h-4 w-4" />
            Acessar Central de Suporte &amp; Reembolso
          </Link>
        </section>

        <footer className="mx-auto mt-10 max-w-5xl border-t border-white/10 pt-6 text-center text-xs text-stone-400">
          <p className="font-semibold text-stone-300">
            RevivaFoto • Assinado e garantido por{" "}
            <span className="font-extrabold text-amber-300">juser.dev</span>
          </p>
          <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-stone-500">
            <Link href="/suporte" className="hover:text-amber-300 hover:underline">
              Suporte e Reembolso (7 dias CDC)
            </Link>
            <span>•</span>
            <span>Pagamento 100% seguro via Stripe</span>
            <span>•</span>
            <span>gabriel-pontes09@hotmail.com</span>
          </div>
        </footer>
      </main>

      {/* Mobile Sticky Bottom CTA */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#0C0A09]/95 p-3 backdrop-blur-xl sm:hidden">
        <a
          href="#restaurar"
          onClick={(e) => {
            if (!photoDataUrl) {
              e.preventDefault();
              fileRef.current?.click();
            }
          }}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#16A34A] px-4 py-3.5 text-sm font-black text-white shadow-lg"
        >
          Restaurar foto + Vídeo ({formatPriceBRL(totalCents)} Pix)
          <ArrowRight className="h-4 w-4" />
        </a>
      </div>
    </div>
  );
}
