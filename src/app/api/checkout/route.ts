import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { BUMP_PRICE_CENTS, getStripe, MAIN_PRICE_CENTS } from "@/lib/stripe";
import { saveJob } from "@/lib/job-store";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const photoDataUrl = typeof body.photoDataUrl === "string" ? body.photoDataUrl : "";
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
      includeBump,
      originalPhotoDataUrl: photoDataUrl,
      status: "preview",
    });

    const origin =
      req.headers.get("origin") ||
      process.env.NEXT_PUBLIC_APP_URL ||
      "http://localhost:3000";

    const lineItems = [
      {
        price_data: {
          currency: "brl",
          product_data: {
            name: "RevivaFoto — Restauração HD + Vídeo Animado",
            description:
              "Foto antiga restaurada em alta definição + vídeo realista da pessoa sorrindo e piscando. Pagamento único.",
          },
          unit_amount: MAIN_PRICE_CENTS,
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
            description: "Crédito para restaurar mais 2 fotos antigas em alta definição.",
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
