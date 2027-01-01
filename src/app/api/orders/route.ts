import { NextRequest, NextResponse } from "next/server";
import { getStripe } from "@/lib/stripe";

export const runtime = "nodejs";

const SEVEN_DAYS_SEC = 7 * 24 * 60 * 60;

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as {
      action?: "lookup" | "refund";
      email?: string;
      paymentIntentId?: string;
    };

    const email = (body.email || "").trim().toLowerCase();
    if (!email || !email.includes("@")) {
      return NextResponse.json(
        { error: "Digite um e-mail válido usado na compra." },
        { status: 400 }
      );
    }

    const stripe = getStripe();
    const sessions = await stripe.checkout.sessions.list({ limit: 100 });

    const matchingSessions = sessions.data.filter((s) => {
      const sEmail = (
        s.customer_details?.email ||
        s.customer_email ||
        ""
      )
        .trim()
        .toLowerCase();
      return sEmail === email && s.payment_status === "paid" && Boolean(s.payment_intent);
    });

    if (body.action === "refund") {
      const targetPi = (body.paymentIntentId || "").trim();
      const matched = matchingSessions.find((s) => {
        const pi =
          typeof s.payment_intent === "string"
            ? s.payment_intent
            : s.payment_intent?.id;
        return pi === targetPi;
      });

      if (!matched || !targetPi) {
        return NextResponse.json(
          { error: "Compra não encontrada para este e-mail." },
          { status: 404 }
        );
      }

      const ageSec = Math.floor(Date.now() / 1000) - matched.created;
      if (ageSec > SEVEN_DAYS_SEC) {
        return NextResponse.json(
          {
            error:
              "O prazo automático de 7 dias já passou. Envie um e-mail para gabriel-pontes09@hotmail.com para atendimento manual.",
          },
          { status: 400 }
        );
      }

      const existingRefunds = await stripe.refunds.list({
        payment_intent: targetPi,
        limit: 5,
      });
      if (
        existingRefunds.data.some(
          (r) => r.status === "succeeded" || r.status === "pending"
        )
      ) {
        return NextResponse.json({
          ok: true,
          alreadyRefunded: true,
          refundId: existingRefunds.data[0].id,
          message: "Este pagamento já possui reembolso processado pela Stripe.",
        });
      }

      const refund = await stripe.refunds.create({
        payment_intent: targetPi,
        reason: "requested_by_customer",
      });

      return NextResponse.json({
        ok: true,
        refundId: refund.id,
        status: refund.status,
        message:
          "Reembolso integral solicitado com sucesso na Stripe! O estorno cai automaticamente na mesma conta/Pix ou fatura do cartão.",
      });
    }

    const nowSec = Math.floor(Date.now() / 1000);
    const orders = await Promise.all(
      matchingSessions.slice(0, 10).map(async (s) => {
        const piId =
          typeof s.payment_intent === "string"
            ? s.payment_intent
            : s.payment_intent?.id || "";

        let refunded = false;
        let refundId: string | null = null;
        let receiptUrl: string | null = null;

        if (piId) {
          try {
            const [refunds, pi] = await Promise.all([
              stripe.refunds.list({ payment_intent: piId, limit: 3 }),
              stripe.paymentIntents.retrieve(piId, { expand: ["latest_charge"] }),
            ]);
            if (refunds.data.length > 0) {
              refunded = true;
              refundId = refunds.data[0].id;
            }
            const charge = pi.latest_charge;
            if (charge && typeof charge !== "string") {
              receiptUrl = charge.receipt_url || null;
            }
          } catch {
            // Non-fatal
          }
        }

        const within7Days = nowSec - s.created <= SEVEN_DAYS_SEC;
        return {
          paymentIntentId: piId,
          title: s.metadata?.includeBump === "1" ? "RevivaFoto HD + Pack Família" : "RevivaFoto HD + Vídeo",
          amountCents: s.amount_total || 2990,
          createdAt: new Date(s.created * 1000).toISOString(),
          refunded,
          refundId,
          canRefund: Boolean(piId) && !refunded && within7Days,
          receiptUrl,
          jobId: s.metadata?.jobId || null,
        };
      })
    );

    return NextResponse.json({ orders });
  } catch (err) {
    console.error("Orders API error:", err);
    return NextResponse.json(
      { error: "Erro ao consultar pedidos na Stripe." },
      { status: 500 }
    );
  }
}
