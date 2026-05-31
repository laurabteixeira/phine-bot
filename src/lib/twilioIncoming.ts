export type TwilioMediaKind = "audio" | "image" | "video" | "other";

export interface TwilioMediaAttachment {
  index: number;
  url: string;
  contentType: string;
  kind: TwilioMediaKind;
}

export type IncomingMessageType = "text" | "audio" | "media" | "mixed";

export interface ParsedTwilioIncoming {
  messageSid?: string;
  from?: string;
  to?: string;
  body?: string;
  profileName?: string;
  media: TwilioMediaAttachment[];
  audio: TwilioMediaAttachment[];
  messageType: IncomingMessageType;
}

function mediaKind(contentType: string): TwilioMediaKind {
  if (contentType.startsWith("audio/")) return "audio";
  if (contentType.startsWith("image/")) return "image";
  if (contentType.startsWith("video/")) return "video";
  return "other";
}

export function parseMediaAttachments(
  body: Record<string, unknown>
): TwilioMediaAttachment[] {
  const numMedia = Number.parseInt(String(body.NumMedia ?? "0"), 10);
  if (!Number.isFinite(numMedia) || numMedia <= 0) return [];

  const attachments: TwilioMediaAttachment[] = [];

  for (let i = 0; i < numMedia; i++) {
    const url = body[`MediaUrl${i}`];
    const contentType = body[`MediaContentType${i}`];
    if (typeof url !== "string" || typeof contentType !== "string") continue;

    attachments.push({
      index: i,
      url,
      contentType,
      kind: mediaKind(contentType),
    });
  }

  return attachments;
}

function resolveMessageType(
  hasText: boolean,
  media: TwilioMediaAttachment[]
): IncomingMessageType {
  const hasAudio = media.some((m) => m.kind === "audio");
  const hasNonAudioMedia = media.some((m) => m.kind !== "audio");

  if (hasText && (hasAudio || hasNonAudioMedia)) return "mixed";
  if (hasAudio) return "audio";
  if (hasNonAudioMedia) return "media";
  if (hasText) return "text";
  return "text";
}

export function parseTwilioIncoming(
  body: Record<string, unknown>
): ParsedTwilioIncoming {
  const messageSid =
    typeof body.MessageSid === "string" ? body.MessageSid : undefined;
  const from = typeof body.From === "string" ? body.From : undefined;
  const to = typeof body.To === "string" ? body.To : undefined;
  const bodyText = typeof body.Body === "string" ? body.Body : undefined;
  const profileName =
    typeof body.ProfileName === "string" ? body.ProfileName : undefined;

  const media = parseMediaAttachments(body);
  const audio = media.filter((m) => m.kind === "audio");
  const hasText = Boolean(bodyText?.trim());

  return {
    messageSid,
    from,
    to,
    body: bodyText,
    profileName,
    media,
    audio,
    messageType: resolveMessageType(hasText, media),
  };
}
