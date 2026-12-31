import Stripe from "stripe";

export const MAIN_PRICE_CENTS = 2990; // R$ 29,90 (pagamento único)
export const MAIN_ORIGINAL_PRICE_LABEL = "R$ 79,90";
export const BUMP_PRICE_CENTS = 990; // +R$ 9,90 (Pack +2 fotos extras)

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
