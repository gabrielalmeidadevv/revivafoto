import Stripe from "stripe";

export const PHOTO_ONLY_CENTS = 990; // R$ 9,90 (Só Foto 2x HD sem marca d'água)
export const MAIN_PRICE_CENTS = 1990; // R$ 19,90 (Foto 2x HD + Vídeo Sorrindo MP4)
export const MAIN_ORIGINAL_PRICE_LABEL = "R$ 49,90";
export const BUMP_PRICE_CENTS = 990; // +R$ 9,90 (Pack Família +2 fotos extras)

export type RevivaPlan = "photo" | "video";

export function formatPriceBRL(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

let stripeInstance: Stripe | null = null;

export function getStripe(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    throw new Error("STRIPE_SECRET_KEY não configurada no servidor.");
  }
  if (!stripeInstance) {
    stripeInstance = new Stripe(key);
  }
  return stripeInstance;
}
