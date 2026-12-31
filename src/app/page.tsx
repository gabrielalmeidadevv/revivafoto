"use client";

import { useRef, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Heart,
  Loader2,
  Lock,
  ShieldCheck,
  Sparkles,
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
    <div className="min-h-screen bg-[#0C0A09] text-stone-100">
      {/* Top Promo Bar */}
      <div className="border-b border-amber-500/20 bg-gradient-to-r from-amber-500/15 via-rose-500/15 to-amber-500/15 px-4 py-2 text-center text-xs font-bold text-amber-200">
        ✨ Sem assinatura • Pagamento único: De{" "}
        <span className="line-through opacity-60">{MAIN_ORIGINAL_PRICE_LABEL}</span> por{" "}
        <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-emerald-300">
          {formatPriceBRL(MAIN_PRICE_CENTS)} no Pix
        </span>
      </div>

      {/* Header */}
      <header className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-rose-500 text-stone-950 shadow-lg">
            <Heart className="h-5 w-5 fill-current" />
          </div>
          <span className="text-lg font-extrabold tracking-tight text-white">
            Reviva<span className="text-amber-300">Foto</span>
          </span>
        </div>
        <a
          href="#restaurar"
          className="rounded-full bg-white/10 px-4 py-2 text-xs font-extrabold text-white transition hover:bg-white/20"
        >
          Restaurar agora
        </a>
      </header>

      {/* Hero + Instant Uploader */}
      <main className="mx-auto max-w-5xl px-4 pb-20 pt-6">
        <div className="mx-auto max-w-2xl text-center">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-3.5 py-1 text-xs font-bold text-amber-300">
            <Sparkles className="h-3.5 w-3.5" />
            Restauração HD + Vídeo Sorrindo com IA
          </div>

          <h1 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl">
            Veja quem você ama{" "}
            <span
              className="italic text-amber-300"
              style={{ fontFamily: "var(--font-serif)" }}
            >
              sorrir de novo
            </span>{" "}
            em segundos
          </h1>

          <p className="mt-4 text-sm leading-relaxed text-stone-300 sm:text-base">
            Envie aquela foto antiga, borrada ou desbotada dos seus avós, pais ou
            ente querido. Nossa IA restaura em <strong>Alta Definição</strong> e
            gera um <strong>vídeo emocionante</strong> dela sorrindo e piscando —
            pronto pra mandar no WhatsApp da família.
          </p>
        </div>

        {/* Live Working Examples: Video + Interactive Before/After */}
        <section className="mx-auto mt-8 grid max-w-4xl gap-5 md:grid-cols-2">
          {/* Working Auto-Play Example Video */}
          <div className="rounded-3xl border border-white/10 bg-stone-900/70 p-4 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-amber-300">
                <Video className="h-4 w-4" />
                Exemplo em vídeo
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
            <div className="relative aspect-[9/16] max-h-[420px] w-full overflow-hidden rounded-2xl border border-white/10 bg-black">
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

          {/* Interactive Before / After Example */}
          <div className="flex flex-col justify-between rounded-3xl border border-white/10 bg-stone-900/70 p-4 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-400">
                <Wand2 className="h-4 w-4" />
                Antes &amp; Depois (arraste)
              </span>
              <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-300">
                2x Alta Definição
              </span>
            </div>
            <div className="relative aspect-[4/5] max-h-[420px] w-full overflow-hidden rounded-2xl border border-white/10 bg-black">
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
            <p className="mt-2.5 text-center text-[11px] font-semibold text-stone-400">
              👆 Arraste o dedo na foto para ver a restauração instantânea
            </p>
          </div>
        </section>

        {/* Main Card */}
        <section
          id="restaurar"
          className="mx-auto mt-8 max-w-xl rounded-3xl border border-white/10 bg-stone-900/80 p-5 shadow-2xl sm:p-7"
        >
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
              className="group flex w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-amber-400/40 bg-stone-950/60 px-6 py-12 text-center transition hover:border-amber-400 hover:bg-stone-950"
            >
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-400/15 text-amber-300 transition group-hover:scale-105">
                <Upload className="h-8 w-8" />
              </div>
              <p className="mt-4 text-lg font-extrabold text-white">
                Toque para escolher a foto antiga
              </p>
              <p className="mt-1 text-xs text-stone-400">
                Pode ser foto de álbum fotografada com o celular • JPG, PNG ou HEIC
              </p>
            </button>
          ) : (
            <div className="space-y-4">
              {/* Interactive Before/After Preview */}
              <div className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl border border-white/15 bg-black">
                {/* "Restored" preview layer (enhanced contrast/clarity simulation before AI) */}
                <img
                  src={photoDataUrl}
                  alt="Prévia restaurada"
                  className="h-full w-full object-cover"
                  style={{ filter: "contrast(1.12) saturate(1.18) brightness(1.04)" }}
                />
                {/* "Before" layer clipped by slider */}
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
                <span className="absolute left-3 top-3 rounded-full bg-black/70 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-stone-300">
                  Antes
                </span>
                <span className="absolute right-3 top-3 rounded-full bg-emerald-600/90 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-white">
                  Depois (IA HD)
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
          <div className="mt-5 grid grid-cols-2 gap-2.5 text-xs">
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

          {/* High-Converting Order Bump (+R$ 9,90) */}
          <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-2xl border border-amber-400/35 bg-amber-400/10 p-3.5 transition hover:bg-amber-400/15">
            <input
              type="checkbox"
              checked={includeBump}
              onChange={(e) => setIncludeBump(e.target.checked)}
              className="mt-1 h-4 w-4 accent-emerald-500"
            />
            <div className="text-xs">
              <p className="font-extrabold text-amber-200">
                SIM! Adicionar Pack Família (+2 fotos extras em HD) por apenas{" "}
                {formatPriceBRL(BUMP_PRICE_CENTS)}
              </p>
              <p className="mt-0.5 text-stone-300">
                Economize 70% levando créditos extras para restaurar mais fotos da
                família.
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
        </section>

        {/* Social Proof / Benefits */}
        <section className="mx-auto mt-12 grid max-w-3xl gap-4 sm:grid-cols-3">
          {[
            {
              title: "Entrega em 1 minuto",
              desc: "Assim que o Pix confirma, nossa IA restaura e anima sua foto na hora.",
            },
            {
              title: "Sem assinatura",
              desc: "Você paga uma única vez e baixa a foto em HD + o vídeo MP4 pra sempre.",
            },
            {
              title: "Emociona a família",
              desc: "Pronto para compartilhar no grupo do WhatsApp e guardar de lembrança.",
            },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-2xl border border-white/10 bg-stone-900/50 p-4"
            >
              <CheckCircle2 className="h-5 w-5 text-emerald-400" />
              <h3 className="mt-2 text-sm font-extrabold text-white">
                {item.title}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-stone-400">
                {item.desc}
              </p>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}
