import { NextRequest, NextResponse } from "next/server";
import { restorePhotoHD } from "@/lib/ai-restore";

// Simple in-memory rate limit: max 4 free HD previews per IP per hour (~R$ 0.01 each)
const ipBuckets = new Map<string, { count: number; resetAt: number }>();

export async function POST(req: NextRequest) {
  try {
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const now = Date.now();
    const bucket = ipBuckets.get(ip);
    if (bucket && now < bucket.resetAt && bucket.count >= 4) {
      return NextResponse.json(
        { error: "Limite de prévias grátis atingido. Libere sua foto no Pix!" },
        { status: 429 }
      );
    }

    const body = await req.json();
    const photoDataUrl =
      typeof body.photoDataUrl === "string" ? body.photoDataUrl : "";

    if (!photoDataUrl.startsWith("data:image/")) {
      return NextResponse.json(
        { error: "Envie uma foto válida." },
        { status: 400 }
      );
    }

    const hasToken = Boolean(process.env.REPLICATE_API_TOKEN);
    const restoredUrl = await restorePhotoHD(photoDataUrl);

    if (!bucket || now >= bucket.resetAt) {
      ipBuckets.set(ip, { count: 1, resetAt: now + 60 * 60 * 1000 });
    } else {
      bucket.count += 1;
    }

    return NextResponse.json({
      restoredUrl,
      aiActive: hasToken,
    });
  } catch (err) {
    console.error("Preview restore error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Não foi possível gerar a prévia agora.",
      },
      { status: 500 }
    );
  }
}
