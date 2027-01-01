import { NextRequest, NextResponse } from "next/server";
import { getStripe } from "@/lib/stripe";
import { getJob, saveJob } from "@/lib/job-store";
import { animatePhoto, restorePhotoHD } from "@/lib/ai-restore";

export async function POST(req: NextRequest) {
  try {
    const { jobId, sessionId } = await req.json();
    if (!jobId || !sessionId) {
      return NextResponse.json({ error: "Parâmetros inválidos." }, { status: 400 });
    }

    const job = getJob(jobId);
    if (!job) {
      return NextResponse.json({ error: "Pedido não encontrado." }, { status: 404 });
    }

    if (job.paid && job.status === "done") {
      return NextResponse.json({
        paid: true,
        status: job.status,
        plan: job.plan,
        originalPhotoDataUrl: job.originalPhotoDataUrl,
        restoredPhotoUrl: job.restoredPhotoUrl,
        animatedVideoUrl: job.animatedVideoUrl,
        includeBump: job.includeBump,
      });
    }

    const stripe = getStripe();
    const session = await stripe.checkout.sessions.retrieve(sessionId);

    if (session.payment_status !== "paid") {
      return NextResponse.json({
        paid: false,
        status: "pending",
      });
    }

    job.paid = true;
    job.stripeSessionId = session.id;
    job.customerEmail = session.customer_details?.email || undefined;
    job.status = "processing";
    saveJob(job);

    try {
      const restoredUrl =
        job.restoredPhotoUrl || (await restorePhotoHD(job.originalPhotoDataUrl));
      const videoUrl =
        job.plan === "video" ? await animatePhoto(restoredUrl) : undefined;
      job.restoredPhotoUrl = restoredUrl;
      job.animatedVideoUrl = videoUrl;
      job.status = "done";
      saveJob(job);
    } catch (aiErr) {
      job.status = "error";
      job.errorMessage =
        aiErr instanceof Error ? aiErr.message : "Erro ao processar na IA.";
      saveJob(job);
      return NextResponse.json(
        { error: job.errorMessage, paid: true, status: "error" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      paid: true,
      status: job.status,
      plan: job.plan,
      originalPhotoDataUrl: job.originalPhotoDataUrl,
      restoredPhotoUrl: job.restoredPhotoUrl,
      animatedVideoUrl: job.animatedVideoUrl,
      includeBump: job.includeBump,
    });
  } catch (err) {
    console.error("Verify session error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro ao verificar pagamento." },
      { status: 500 }
    );
  }
}
