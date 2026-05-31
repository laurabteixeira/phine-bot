import { getAudioKeyPrefix, uploadOggAudio } from "../aws/s3";
import type { TwilioMediaAttachment } from "./twilioIncoming";

export interface SavedAudioFile {
  filename: string;
  bucket: string;
  key: string;
  s3Uri: string;
  mediaIndex: number;
  contentType: string;
  bytes: number;
}

function isOggAudio(attachment: TwilioMediaAttachment): boolean {
  const type = attachment.contentType.toLowerCase();
  return (
    attachment.kind === "audio" &&
    (type.includes("ogg") || type === "audio/ogg")
  );
}

function filenameFor(
  messageSid: string,
  attachment: TwilioMediaAttachment
): string {
  const safeSid = messageSid.replace(/[^a-zA-Z0-9_-]/g, "_");
  return `${safeSid}_${attachment.index}.ogg`;
}

function s3KeyFor(messageSid: string, attachment: TwilioMediaAttachment): string {
  const prefix = getAudioKeyPrefix();
  return `${prefix}/${filenameFor(messageSid, attachment)}`;
}

export async function saveOggAudioAttachments(
  messageSid: string,
  attachments: TwilioMediaAttachment[]
): Promise<SavedAudioFile[]> {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;

  if (!accountSid || !authToken) {
    throw new Error(
      "TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN are required to download media from Twilio"
    );
  }

  const oggAttachments = attachments.filter(isOggAudio);
  if (oggAttachments.length === 0) return [];

  const credentials = Buffer.from(`${accountSid}:${authToken}`).toString(
    "base64"
  );
  const saved: SavedAudioFile[] = [];

  for (const attachment of oggAttachments) {
    const filename = filenameFor(messageSid, attachment);
    const key = s3KeyFor(messageSid, attachment);

    const response = await fetch(attachment.url, {
      headers: { Authorization: `Basic ${credentials}` },
    });

    if (!response.ok) {
      throw new Error(
        `Failed to download ${attachment.url}: ${response.status} ${response.statusText}`
      );
    }

    const buffer = Buffer.from(await response.arrayBuffer());
    const upload = await uploadOggAudio(key, buffer);

    saved.push({
      filename,
      bucket: upload.bucket,
      key: upload.key,
      s3Uri: upload.s3Uri,
      mediaIndex: attachment.index,
      contentType: attachment.contentType,
      bytes: upload.bytes,
    });
  }

  return saved;
}
