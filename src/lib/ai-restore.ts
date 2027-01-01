// AI Restoration + Animation pipeline powered by Replicate API
// Set REPLICATE_API_TOKEN in Coolify environment variables.

const REPLICATE_API = "https://api.replicate.com/v1";

// sczhou/codeformer latest stable version for HD face restoration & sharpening
const CODEFORMER_VERSION =
  process.env.REPLICATE_RESTORE_VERSION ||
  "7de2ea26c616d5bf2245ad0d5e24f0ff9a6204578a5c876db53142edd9d2cd56";

async function pollPrediction(id: string, token: string, maxMs = 120_000): Promise<unknown> {
  const started = Date.now();
  while (Date.now() - started < maxMs) {
    const res = await fetch(`${REPLICATE_API}/predictions/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    const data = await res.json();
    if (data.status === "succeeded") return data.output;
    if (data.status === "failed" || data.status === "canceled") {
      throw new Error(data.error || "Falha ao processar imagem na IA.");
    }
    await new Promise((r) => setTimeout(r, 2000));
  }
  throw new Error("Tempo limite excedido ao processar na IA.");
}

export async function restorePhotoHD(imageDataUrl: string): Promise<string> {
  const token = process.env.REPLICATE_API_TOKEN;
  if (!token) {
    // Graceful fallback when REPLICATE_API_TOKEN is not yet configured
    return imageDataUrl;
  }

  const res = await fetch(`${REPLICATE_API}/predictions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      version: CODEFORMER_VERSION,
      input: {
        image: imageDataUrl,
        codeformer_fidelity: 0.7,
        background_enhance: true,
        face_upsample: true,
        upscale: 2,
      },
    }),
  });

  const pred = await res.json();
  if (!res.ok) {
    throw new Error(pred.detail || "Erro ao iniciar restauração HD.");
  }

  const output = await pollPrediction(pred.id, token, 90_000);
  if (typeof output === "string") return output;
  if (Array.isArray(output) && typeof output[0] === "string") return output[0];
  throw new Error("Formato inesperado retornado pela IA de restauração.");
}

export async function animatePhoto(restoredImageUrl: string): Promise<string | undefined> {
  const token = process.env.REPLICATE_API_TOKEN;
  const animateModel = process.env.REPLICATE_ANIMATE_MODEL || "bytedance/seedance-1-lite";
  if (!token) {
    return undefined;
  }

  const res = await fetch(`${REPLICATE_API}/models/${animateModel}/predictions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      input: {
        image: restoredImageUrl,
        prompt:
          "Subtle natural portrait movement, gentle warm smile, soft natural blinking eyes, slight head nod, preserving exact facial identity, realistic lighting, heartwarming family memory",
        duration: 5,
        resolution: "480p",
      },
    }),
  });

  const pred = await res.json();
  if (!res.ok) {
    // If animation model fails, still allow HD photo delivery
    console.error("Replicate animate error:", pred);
    return undefined;
  }

  const output = await pollPrediction(pred.id, token, 180_000);
  if (typeof output === "string") return output;
  if (Array.isArray(output) && typeof output[0] === "string") return output[0];
  return undefined;
}
