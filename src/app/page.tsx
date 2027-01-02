"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ExternalLink,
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
  MAIN_PRICE_CENTS,
  PHOTO_ONLY_CENTS,
  RevivaPlan,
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
    text: "Tirei foto com o celular de uma foto antiga dos meus pais. Ficou nítida parecendo câmera nova!",
  },
  {
    name: "Juliana M.",
    city: "Salvador, BA",
    text: "Paguei no Pix, em menos de 1 minuto já baixei a foto em HD e o vídeo no celular. Sem assinatura.",
  },
];

const FAQS = [
  {
    q: "Tem mensalidade ou assinatura?",
    a: "Não. Você paga uma única vez (R$ 9,90 só a foto HD ou R$ 19,90 com vídeo sorrindo, no Pix ou Cartão) e baixa para sempre.",
  },
  {
    q: "Funciona com foto de álbum tirada pelo celular?",
    a: "Sim. Nossa IA restaura fotos antigas, amareladas, borradas ou em preto e branco fotografadas direto do álbum.",
  },
  {
    q: "Quanto tempo leva para ficar pronto?",
    a: "Assim que o Pix confirma, a restauração 2x HD e o vídeo animado ficam prontos na tela em cerca de 30 a 60 segundos.",
  },
  {
    q: "E se eu não gostar do resultado?",
    a: "Garantia de 7 dias pelo Código de Defesa do Consumidor, com reembolso integral em 1 clique na nossa página de Suporte.",
  },
];

export default function HomePage() {
  const fileRef = useRef<HTMLInputElement>(null);
  const demoVideoRef = useRef<HTMLVideoElement>(null);
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewAiActive, setPreviewAiActive] = useState(false);
  const [plan, setPlan] = useState<RevivaPlan>("photo");
  const [demoSlider, setDemoSlider] = useState(50);
  const [demoMuted, setDemoMuted] = useState(true);
  const [sliderPos, setSliderPos] = useState(50);
  const [includeBump, setIncludeBump] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const baseCents = plan === "video" ? MAIN_PRICE_CENTS : PHOTO_ONLY_CENTS;
  const totalCents = baseCents + (includeBump ? BUMP_PRICE_CENTS : 0);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError(null);
    setPreviewUrl(null);
    setPreviewAiActive(false);
    try {
      const compressed = await compressPhoto(file);
      setPhotoDataUrl(compressed);
      trackMetaEvent("ViewContent", {
        content_name: "Photo Uploaded",
        value: baseCents / 100,
        currency: "BRL",
      });
      // Request real AI HD preview (watermarked) from /api/preview
      setPreviewLoading(true);
      try {
        const res = await fetch("/api/preview", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ photoDataUrl: compressed }),
        });
        const data = await res.json();
        if (res.ok && data.restoredUrl) {
          setPreviewUrl(data.restoredUrl);
          setPreviewAiActive(Boolean(data.aiActive));
        }
      } catch {
        // Non-fatal: still allow checkout
      } finally {
        setPreviewLoading(false);
      }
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
        body: JSON.stringify({
          photoDataUrl,
          restoredPhotoUrl: previewAiActive ? previewUrl : undefined,
          plan,
          includeBump,
        }),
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
    <div className="min-h-screen bg-[#FAF9F6] pb-24 text-slate-900 sm:pb-16">
      {/* Clean Editorial Header */}
      <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-[#FAF9F6]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <img
              src="/logo.jpg"
              alt="RevivaFoto"
              className="h-9 w-9 rounded-xl object-cover shadow-sm ring-1 ring-stone-200"
            />
            <span className="text-lg font-extrabold tracking-tight text-slate-900">
              Reviva<span className="text-amber-600">Foto</span>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/suporte"
              className="hidden rounded-full border border-stone-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-600 transition hover:border-stone-300 hover:text-slate-900 sm:inline-flex"
            >
              Suporte e Reembolso
            </Link>
            <a
              href="#restaurar"
              className="rounded-full bg-slate-900 px-4 py-2 text-xs font-bold text-white transition hover:bg-slate-800"
            >
              Restaurar foto
            </a>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 pt-8 sm:pt-12">
        {/* Clean Hero Headline */}
        <div className="mx-auto max-w-2xl text-center">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3.5 py-1 text-xs font-bold text-amber-800">
            <Sparkles className="h-3.5 w-3.5 text-amber-600" />
            Restauração 2x HD + Vídeo Sorrindo com IA
          </div>

          <h1 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-5xl">
            Veja quem você ama{" "}
            <span
              className="italic text-amber-600"
              style={{ fontFamily: "var(--font-serif)" }}
            >
              sorrir de novo
            </span>{" "}
            em 1 minuto
          </h1>

          <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
            Envie qualquer foto antiga, borrada ou fotografada de álbum. Nossa IA
            restaura em <strong>Alta Definição</strong> e cria um{" "}
            <strong>vídeo realista</strong> da pessoa sorrindo, com pagamento único
            e sem assinatura.
          </p>
        </div>

        {/* Perfectly Aligned 2-Column Hero Grid */}
        <section
          id="restaurar"
          className="mt-10 grid items-stretch gap-6 lg:grid-cols-12"
        >
          {/* Left: Clean White Upload & Checkout Card */}
          <div className="flex flex-col justify-between rounded-3xl border border-stone-200 bg-white p-6 shadow-sm lg:col-span-7">
            <div>
              {/* Clean Price Header */}
              <div className="mb-4 flex items-center justify-between border-b border-stone-100 pb-4">
                <div>
                  <p className="text-sm font-extrabold text-slate-900">
                    Prévia HD grátis • Libere sem marca d&apos;água
                  </p>
                  <p className="text-xs text-slate-500">
                    Pagamento único • Sem assinatura • Entrega em 60s
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-2xl font-black text-emerald-700">
                    {formatPriceBRL(baseCents)}
                  </span>
                  <p className="text-[11px] font-semibold text-slate-400">
                    Pix ou Cartão
                  </p>
                </div>
              </div>

              {/* 2-Plan Selector (R$ 9,90 Photo Only vs R$ 19,90 Photo + Video) */}
              <div className="mb-4 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setPlan("photo")}
                  className={`rounded-2xl border p-3 text-left transition ${
                    plan === "photo"
                      ? "border-slate-900 bg-slate-900 text-white shadow-sm"
                      : "border-stone-200 bg-stone-50 text-slate-800 hover:border-stone-300"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold">Só Foto 2x HD</span>
                    <span className="text-sm font-black">
                      {formatPriceBRL(PHOTO_ONLY_CENTS)}
                    </span>
                  </div>
                  <p
                    className={`mt-1 text-[11px] ${
                      plan === "photo" ? "text-stone-300" : "text-slate-500"
                    }`}
                  >
                    Foto restaurada sem marca d&apos;água
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setPlan("video")}
                  className={`relative rounded-2xl border p-3 text-left transition ${
                    plan === "video"
                      ? "border-emerald-600 bg-emerald-50/70 text-slate-900 ring-1 ring-emerald-600"
                      : "border-stone-200 bg-stone-50 text-slate-800 hover:border-stone-300"
                  }`}
                >
                  <span className="absolute -top-2.5 right-2 rounded-full bg-amber-500 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-white">
                    Mais escolhido
                  </span>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold">Foto + Vídeo</span>
                    <span className="text-sm font-black text-emerald-700">
                      {formatPriceBRL(MAIN_PRICE_CENTS)}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-600">
                    Foto 2x HD + vídeo sorrindo MP4
                  </p>
                </button>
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
                  className="group flex w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-stone-300 bg-stone-50/80 px-6 py-12 text-center transition hover:border-amber-500 hover:bg-amber-50/40"
                >
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-700 transition group-hover:scale-105">
                    <Upload className="h-7 w-7" />
                  </div>
                  <p className="mt-4 text-base font-extrabold text-slate-900">
                    Toque aqui para escolher a foto antiga
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Pode ser foto de álbum tirada com o celular • JPG, PNG ou HEIC
                  </p>
                </button>
              ) : (
                <div className="space-y-3">
                  {previewLoading ? (
                    <div className="flex flex-col items-center justify-center rounded-2xl border border-stone-200 bg-stone-50 py-14 text-center">
                      <Loader2 className="h-8 w-8 animate-spin text-amber-600" />
                      <p className="mt-3 text-sm font-extrabold text-slate-900">
                        Restaurando sua prévia em HD com IA...
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Leva só alguns segundos (prévia 100% grátis)
                      </p>
                    </div>
                  ) : previewUrl && previewAiActive ? (
                    <div className="relative aspect-[4/5] max-h-[360px] w-full select-none overflow-hidden rounded-2xl border border-stone-200 bg-stone-100">
                      <img
                        src={previewUrl}
                        alt="Prévia restaurada em HD"
                        className="pointer-events-none h-full w-full object-contain bg-stone-950/5"
                      />
                      <img
                        src={photoDataUrl}
                        alt="Original"
                        className="pointer-events-none absolute inset-0 h-full w-full object-contain bg-stone-950/5"
                        style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
                      />
                      {/* Protective tiled diagonal watermark grid on free preview (prevents screenshot theft) */}
                      <div className="pointer-events-none absolute inset-0 grid grid-cols-2 grid-rows-3 place-items-center overflow-hidden opacity-75">
                        {[...Array(6)].map((_, idx) => (
                          <span
                            key={idx}
                            className="-rotate-25 select-none rounded-lg bg-black/30 px-3 py-1 text-xs font-black uppercase tracking-widest text-white/85 backdrop-blur-[1px]"
                          >
                            REVIVAFOTO • PRÉVIA
                          </span>
                        ))}
                      </div>
                      <div
                        className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow"
                        style={{ left: `${sliderPos}%` }}
                      />
                      <span className="absolute left-3 top-3 rounded-full bg-slate-900/80 px-2.5 py-1 text-[10px] font-bold uppercase text-white">
                        Antes
                      </span>
                      <span className="absolute right-3 top-3 rounded-full bg-emerald-600 px-2.5 py-1 text-[10px] font-bold uppercase text-white">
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
                  ) : (
                    <div className="relative overflow-hidden rounded-2xl border border-stone-200 bg-stone-100">
                      <img
                        src={photoDataUrl}
                        alt="Foto enviada"
                        className="mx-auto max-h-[360px] w-full bg-stone-950/5 object-contain"
                      />
                      <span className="absolute left-3 top-3 rounded-full bg-emerald-600 px-3 py-1 text-[11px] font-bold text-white shadow">
                        ✓ Foto pronta para a IA restaurar em 2x HD
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>
                      {previewAiActive
                        ? "Arraste na foto para comparar • Pague no Pix para baixar sem marca d'água"
                        : "A IA processa sua foto real assim que o Pix confirma"}
                    </span>
                    <button
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      className="font-bold text-amber-700 hover:underline"
                    >
                      Trocar foto
                    </button>
                  </div>
                </div>
              )}

              {/* Included Deliverables */}
              <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
                <div className="flex items-center gap-2 rounded-xl border border-stone-200/80 bg-stone-50 p-3">
                  <Wand2 className="h-4 w-4 shrink-0 text-amber-600" />
                  <span className="font-semibold text-slate-700">
                    Foto restaurada em 2x HD
                  </span>
                </div>
                <div className="flex items-center gap-2 rounded-xl border border-stone-200/80 bg-stone-50 p-3">
                  <Video className="h-4 w-4 shrink-0 text-rose-600" />
                  <span className="font-semibold text-slate-700">
                    Vídeo animado sorrindo
                  </span>
                </div>
              </div>

              {/* Clean Optional Extra */}
              <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-2xl border border-stone-200 bg-stone-50/70 p-3.5 transition hover:border-stone-300">
                <input
                  type="checkbox"
                  checked={includeBump}
                  onChange={(e) => setIncludeBump(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-emerald-600"
                />
                <div className="text-xs">
                  <p className="font-bold text-slate-900">
                    Adicionar Pack Família (+2 fotos extras em HD) por{" "}
                    <span className="text-emerald-700">
                      +{formatPriceBRL(BUMP_PRICE_CENTS)}
                    </span>
                  </p>
                  <p className="mt-0.5 text-slate-500">
                    Opcional: leve créditos extras para restaurar mais fotos.
                  </p>
                </div>
              </label>

              {error && (
                <p className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-bold text-red-700">
                  {error}
                </p>
              )}
            </div>

            <div className="mt-5">
              <button
                type="button"
                disabled={loading}
                onClick={handleCheckout}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#16A34A] px-6 py-4 text-base font-extrabold text-white shadow-lg shadow-emerald-600/20 transition hover:bg-[#15803d] disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    Abrindo Pix seguro...
                  </>
                ) : (
                  <>
                    {photoDataUrl
                      ? plan === "video"
                        ? `Liberar Foto HD + Vídeo por ${formatPriceBRL(totalCents)} no Pix`
                        : `Liberar Foto 2x HD sem marca d'água por ${formatPriceBRL(totalCents)} no Pix`
                      : "Escolher foto para restaurar grátis agora"}
                    <ArrowRight className="h-5 w-5" />
                  </>
                )}
              </button>

              <div className="mt-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] font-semibold text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <Lock className="h-3 w-3 text-emerald-600" />
                  Checkout seguro Stripe
                </span>
                <span>•</span>
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="h-3 w-3 text-amber-600" />
                  Garantia 7 dias (reembolso em 1 clique)
                </span>
              </div>
            </div>
          </div>

          {/* Right: Clean Uncropped 9:16 Phone Preview Card (Same Height!) */}
          <div className="flex flex-col items-center justify-between rounded-3xl border border-stone-200 bg-white p-6 shadow-sm lg:col-span-5">
            <div className="mb-4 flex w-full items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-600">
                <Video className="h-4 w-4 text-amber-600" />
                Exemplo real em vídeo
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
                className="inline-flex items-center gap-1 rounded-full border border-stone-200 bg-stone-50 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-stone-100"
              >
                {demoMuted ? (
                  <>
                    <VolumeX className="h-3.5 w-3.5" />
                    Ativar som
                  </>
                ) : (
                  <>
                    <Volume2 className="h-3.5 w-3.5 text-emerald-600" />
                    Som ligado
                  </>
                )}
              </button>
            </div>

            {/* Proper 9:16 Phone Frame — ZERO cropping! */}
            <div className="w-[260px] overflow-hidden rounded-[36px] border-[7px] border-slate-900 bg-black shadow-xl">
              <div className="aspect-[9/16] w-full bg-black">
                <video
                  ref={demoVideoRef}
                  src="/demo-reviva.mp4"
                  autoPlay
                  loop
                  muted={demoMuted}
                  playsInline
                  controls
                  className="h-full w-full object-contain"
                />
              </div>
            </div>

            <p className="mt-4 text-center text-xs text-slate-500">
              Pronto para salvar na galeria e enviar no WhatsApp da família.
            </p>
          </div>
        </section>

        {/* Interactive Before / After Demo */}
        <section className="mx-auto mt-12 max-w-2xl rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-700">
              <Wand2 className="h-4 w-4 text-amber-600" />
              Antes &amp; Depois (arraste para comparar)
            </span>
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
              2x Alta Definição
            </span>
          </div>
          <div className="relative aspect-[4/5] max-h-[400px] w-full overflow-hidden rounded-2xl border border-stone-200 bg-stone-100">
            <img
              src="/demo-couple.jpg"
              alt="Exemplo restaurado em HD"
              className="h-full w-full object-cover"
              style={{ filter: "contrast(1.12) saturate(1.18) brightness(1.04)" }}
            />
            <img
              src="/demo-couple.jpg"
              alt="Exemplo foto antiga"
              className="absolute inset-0 h-full w-full object-cover"
              style={{
                clipPath: `inset(0 ${100 - demoSlider}% 0 0)`,
                filter: "sepia(0.85) contrast(0.82) brightness(0.9) blur(2.5px)",
              }}
            />
            <div
              className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow"
              style={{ left: `${demoSlider}%` }}
            />
            <span className="absolute left-3 top-3 rounded-full bg-slate-900/80 px-2.5 py-1 text-[10px] font-bold uppercase text-white">
              Antes
            </span>
            <span className="absolute right-3 top-3 rounded-full bg-emerald-600 px-2.5 py-1 text-[10px] font-bold uppercase text-white">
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

        {/* How It Works */}
        <section className="mx-auto mt-14 max-w-4xl">
          <h2 className="text-center text-xl font-extrabold text-slate-900 sm:text-2xl">
            Como funciona em 3 passos simples
          </h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {[
              {
                step: "1",
                title: "Escolha a foto",
                desc: "Suba direto da galeria do celular, pode ser foto antiga ou foto de álbum.",
              },
              {
                step: "2",
                title: "Pague 1x no Pix",
                desc: "A partir de R$ 9,90 pagamento único. Sem cadastro longo e sem mensalidade.",
              },
              {
                step: "3",
                title: "Baixe em 1 minuto",
                desc: "Receba a foto restaurada em 2x HD + o vídeo animado pronto pro WhatsApp.",
              },
            ].map((s) => (
              <div
                key={s.step}
                className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm"
              >
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-amber-100 text-sm font-black text-amber-800">
                  {s.step}
                </span>
                <h3 className="mt-3 text-sm font-extrabold text-slate-900">
                  {s.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {s.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Testimonials */}
        <section className="mx-auto mt-14 max-w-4xl">
          <h2 className="text-center text-xl font-extrabold text-slate-900 sm:text-2xl">
            Quem restaurou, emocionou a família
          </h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {TESTIMONIALS.map((t) => (
              <div
                key={t.name}
                className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm"
              >
                <div className="flex gap-0.5 text-amber-500">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="h-3.5 w-3.5 fill-current" />
                  ))}
                </div>
                <p className="mt-3 text-xs leading-relaxed text-slate-700">
                  &ldquo;{t.text}&rdquo;
                </p>
                <p className="mt-3 text-[11px] font-bold text-slate-400">
                  {t.name} • {t.city}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Quick FAQ */}
        <section className="mx-auto mt-14 max-w-3xl">
          <h2 className="text-center text-xl font-extrabold text-slate-900 sm:text-2xl">
            Dúvidas frequentes
          </h2>
          <div className="mt-6 space-y-3">
            {FAQS.map((f) => (
              <div
                key={f.q}
                className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm"
              >
                <h3 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  {f.q}
                </h3>
                <p className="mt-1.5 pl-6 text-xs leading-relaxed text-slate-600">
                  {f.a}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* 7-Day Guarantee + Signed by juser.dev Footer */}
        <section className="mx-auto mt-12 max-w-3xl rounded-3xl border border-emerald-200 bg-emerald-50/70 p-6 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h3 className="mt-3 text-lg font-extrabold text-slate-900">
            Garantia de 7 Dias • Reembolso em 1 Clique
          </h3>
          <p className="mx-auto mt-2 max-w-xl text-xs leading-relaxed text-slate-600">
            Sua compra é processada com segurança pela <strong>Stripe</strong>.
            Se não gostar do resultado, solicite{" "}
            <strong>reembolso integral automático em 1 clique</strong> na nossa
            central de suporte, sem burocracia.
          </p>
          <Link
            href="/suporte"
            className="mt-4 inline-flex items-center gap-2 rounded-xl border border-emerald-300 bg-white px-4 py-2.5 text-xs font-extrabold text-emerald-800 shadow-sm transition hover:bg-emerald-50"
          >
            <ShieldCheck className="h-4 w-4" />
            Acessar Central de Suporte e Reembolso
          </Link>
        </section>

        <footer className="mx-auto mt-10 flex max-w-5xl flex-col items-center border-t border-stone-200 pt-8 text-center text-xs text-slate-500">
          <a
            href="https://juser.dev"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-3 rounded-xl border border-white/10 bg-[#0E0E11] px-4 py-2.5 text-sm text-stone-300 shadow-sm transition hover:border-purple-500/40 hover:bg-[#141419]"
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-black font-mono text-xs font-black text-white ring-1 ring-white/10">
              J<span className="text-purple-500">.</span>
            </span>
            <span>
              Desenvolvido por{" "}
              <strong className="font-mono font-bold text-white">juser.dev</strong>
            </span>
            <ExternalLink className="h-3.5 w-3.5 text-purple-400" />
          </a>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-slate-500">
            <Link href="/suporte" className="hover:text-slate-900 hover:underline">
              Suporte e Reembolso (7 dias CDC)
            </Link>
            <span>•</span>
            <span>Pagamento seguro via Stripe</span>
            <span>•</span>
            <span>gabriel-pontes09@hotmail.com</span>
          </div>
        </footer>
      </main>

      {/* Mobile Sticky Bottom CTA */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-stone-200 bg-white/95 p-3 backdrop-blur-xl sm:hidden">
        <a
          href="#restaurar"
          onClick={(e) => {
            if (!photoDataUrl) {
              e.preventDefault();
              fileRef.current?.click();
            }
          }}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#16A34A] px-4 py-3.5 text-sm font-extrabold text-white shadow-md"
        >
          Restaurar foto + Vídeo ({formatPriceBRL(totalCents)} Pix)
          <ArrowRight className="h-4 w-4" />
        </a>
      </div>
    </div>
  );
}
