import express from "express";
import twilio from "twilio";
import { parseTwilioIncoming } from "../lib/twilioIncoming";
import { saveOggAudioAttachments } from "../lib/saveTwilioAudio";
import { getTwilioWebhookUrl } from "../lib/twilioWebhookUrl";

const router = express.Router();

router.post("/message", async (req, res) => {
  const authToken = process.env.TWILIO_AUTH_TOKEN;

  if (authToken) {
    const webhookUrl = getTwilioWebhookUrl(req);
    const isValid = twilio.validateRequest(
      authToken,
      req.get("x-twilio-signature") ?? "",
      webhookUrl,
      req.body
    );

    if (!isValid) {
      console.warn("Rejected Twilio webhook: invalid signature", {
        webhookUrl,
        hint: "Set TWILIO_WEBHOOK_URL to the exact URL configured in Twilio (https, no trailing slash mismatch)",
      });
      return res.status(403).send("Forbidden");
    }
  } else {
    console.warn(
      "TWILIO_AUTH_TOKEN is not set; skipping webhook signature validation"
    );
  }

  const incoming = parseTwilioIncoming(req.body);

  let savedAudio: Awaited<ReturnType<typeof saveOggAudioAttachments>> = [];
  if (incoming.messageSid && incoming.audio.length > 0) {
    try {
      savedAudio = await saveOggAudioAttachments(
        incoming.messageSid,
        incoming.audio
      );
    } catch (err) {
      console.error("Failed to save OGG audio:", err);
    }
  }

  console.log("Incoming Twilio message:", {
    messageSid: incoming.messageSid,
    from: incoming.from,
    to: incoming.to,
    profileName: incoming.profileName,
    messageType: incoming.messageType,
    body: incoming.body,
    media: incoming.media,
    audio: incoming.audio,
    savedAudio,
  });

  res.type("text/xml");
  res.send("<Response></Response>");
});

export default router;
