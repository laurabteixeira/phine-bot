import type { Request } from "express";

/**
 * URL Twilio used when signing the request. Must match the webhook URL in the
 * Twilio console exactly (https when using ngrok, etc.).
 */
export function getTwilioWebhookUrl(req: Request): string {
  const configured = process.env.TWILIO_WEBHOOK_URL?.trim();
  if (configured) return configured;

  const forwardedProto = req.get("x-forwarded-proto");
  const protocol =
    forwardedProto?.split(",")[0]?.trim() || req.protocol || "https";
  const host =
    req.get("x-forwarded-host")?.split(",")[0]?.trim() || req.get("host");

  if (!host) {
    throw new Error("Cannot determine webhook host for Twilio signature validation");
  }

  return `${protocol}://${host}${req.originalUrl}`;
}
