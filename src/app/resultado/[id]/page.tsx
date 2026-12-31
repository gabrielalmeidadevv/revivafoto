"use client";

import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, Download, Loader2, Sparkles, Video } from "lucide-react";
import { trackMetaEvent } from "@/lib/meta-pixel";
import { MAIN_PRICE_CENTS } from "@/lib/stripe";

type ResultData = {
  paid: boolean;
  status: string;
  originalPhotoDataUrl?: string;
  restoredPhotoUrl?: string;
  animatedVideoUrl?: string;
  includeBump?: boolean;
  error?: string;
};

export default function ResultadoPage() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session_id");
  const [data, setData] = useState<ResultData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!params?.id || !sessionId) {
      setError("Link de pedido incompleto.");
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/verify-session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ jobId: params.id, sessionId }),
        });
        const json = await res.json();
        if (cancelled) return;
        if (!res.ok) {
          setError(json.error || "Erro ao processar seu pedido.");
          return;
        }
        setData(json);
        if (json.paid) {
          trackMetaEvent(
            "Purchase",
            { value: MAIN_PRICE_CENTS / 100, currency: "BRL" },
            sessionId
          );
        }
      } catch {
        if (!cancelled) setError("Falha de conexão ao verificar pagamento.");
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [params?.id, sessionId]);

  return (
    <div className="min-h-screen bg-[#0C0A09] px-4 py-12 text-stone-100">
      <div className="mx-auto max-w-xl rounded-3xl border border-white/10 bg-stone-900/80 p-6 text-center shadow-2xl sm:p-8">
        {error ? (
          <>
            <p className="text-sm font-bold text-red-400">{error}</p>
            <Link
              href="/"
              className="mt-4 inline-block rounded-xl bg-white/10 px-4 py-2 text-xs font-bold text-white"
            >
              Voltar ao início
            </Link>
          </>
        ) : !data ? (
          <div className="py-10">
            <Loader2 className="mx-auto h-10 w-10 animate-spin text-amber-300" />
            <h1 className="mt-4 text-xl font-extrabold text-white">
              Restaurando e animando sua foto...
            </h1>
            <p className="mt-2 text-xs text-stone-400">
              Pagamento confirmado! Nossa IA está trabalhando na Alta Definição
              e no vídeo animado (leva ~30 a 60 segundos). Não feche esta tela.
            </p>
          </div>
        ) : !data.paid ? (
          <div className="py-8">
            <h1 className="text-lg font-extrabold text-amber-300">
              Aguardando confirmação do Pix...
            </h1>
            <p className="mt-2 text-xs text-stone-400">
              Assim que o pagamento compensar, recarregue esta página para
              baixar sua foto em HD e vídeo animado.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3.5 py-1 text-xs font-extrabold text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
              Pronto! Memória restaurada com sucesso
            </div>

            {data.animatedVideoUrl && (
              <div className="space-y-2">
                <p className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-amber-300">
                  <Video className="h-4 w-4" />
                  Seu Vídeo Animado
                </p>
                <video
                  src={data.animatedVideoUrl}
                  controls
                  autoPlay
                  loop
                  playsInline
                  className="mx-auto w-full max-w-sm rounded-2xl border border-white/15 shadow-xl"
                />
                <a
                  href={data.animatedVideoUrl}
                  download="revivafoto-video.mp4"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-black text-white hover:bg-emerald-500"
                >
                  <Download className="h-4 w-4" />
                  Baixar Vídeo MP4
                </a>
              </div>
            )}

            {data.restoredPhotoUrl && (
              <div className="space-y-2">
                <p className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-stone-300">
                  <Sparkles className="h-4 w-4 text-amber-300" />
                  Foto Restaurada em Alta Definição
                </p>
                <img
                  src={data.restoredPhotoUrl}
                  alt="Foto restaurada em HD"
                  className="mx-auto w-full max-w-sm rounded-2xl border border-white/15 shadow-xl"
                />
                <a
                  href={data.restoredPhotoUrl}
                  download="revivafoto-hd.jpg"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl bg-white/15 px-5 py-3 text-sm font-extrabold text-white hover:bg-white/25"
                >
                  <Download className="h-4 w-4" />
                  Baixar Foto em HD
                </a>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
