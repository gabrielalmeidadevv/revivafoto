import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import {
  BUMP_PRICE_CENTS,
  getStripe,
  MAIN_PRICE_CENTS,
  PHOTO_ONLY_CENTS,
  RevivaPlan,
} from "@/lib/stripe";
import { saveJob } from "@/lib/job-store";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const photoDataUrl =
      typeof body.photoDataUrl === "string" ? body.photoDataUrl : "";
    const restoredPhotoUrl =
      typeof body.restoredPhotoUrl === "string" ? body.restoredPhotoUrl : undefined;
    const plan: RevivaPlan = body.plan === "photo" ? "photo" : "video";
    const includeBump = Boolean(body.includeBump);

    if (!photoDataUrl.startsWith("data:image/")) {
      return NextResponse.json(
        { error: "Envie uma foto válida antes de continuar." },
        { status: 400 }
      );
    }

    const jobId = `rv_${crypto.randomBytes(6).toString("hex")}`;
    saveJob({
      id: jobId,
      createdAt: new Date().toISOString(),
      paid: false,
      plan,
      includeBump,
      originalPhotoDataUrl: photoDataUrl,
      restoredPhotoUrl,
      status: "preview",
    });

    const origin =
      req.headers.get("origin") ||
      process.env.NEXT_PUBLIC_APP_URL ||
      "http://localhost:3000";

    const isVideo = plan === "video";
    const lineItems = [
      {
        price_data: {
          currency: "brl",
          product_data: {
            name: isVideo
              ? "RevivaFoto — Foto 2x HD + Vídeo Sorrindo MP4"
              : "RevivaFoto — Foto Restaurada 2x HD (Sem Marca d'Água)",
            description: isVideo
              ? "Foto antiga restaurada em alta definição sem marca d'água + vídeo realista da pessoa sorrindo e piscando."
              : "Foto antiga restaurada em alta definição pronta para baixar sem marca d'água.",
          },
          unit_amount: isVideo ? MAIN_PRICE_CENTS : PHOTO_ONLY_CENTS,
        },
        quantity: 1,
      },
    ];

    if (includeBump) {
      lineItems.push({
        price_data: {
          currency: "brl",
          product_data: {
            name: "Pack Família — +2 Fotos Extras Restauradas em HD",
            description:
              "Crédito para restaurar mais 2 fotos antigas em alta definição.",
          },
          unit_amount: BUMP_PRICE_CENTS,
        },
        quantity: 1,
      });
    }

    const stripe = getStripe();
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: lineItems,
      metadata: {
        jobId,
        plan,
        includeBump: includeBump ? "1" : "0",
      },
      success_url: `${origin}/resultado/${jobId}?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/#restaurar`,
    });

    return NextResponse.json({ url: session.url, jobId });
  } catch (err) {
    console.error("Checkout error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Erro ao iniciar o pagamento Pix. Tente novamente.",
      },
      { status: 500 }
    );
  }
}
