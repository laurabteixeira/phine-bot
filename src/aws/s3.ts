import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

let client: S3Client | undefined;

function getS3Client(): S3Client {
  if (!client) {
    const region = process.env.AWS_REGION?.trim();
    if (!region) {
      throw new Error("AWS_REGION is required");
    }

    client = new S3Client({ region });
  }

  return client;
}

export function getS3Bucket(): string {
  const bucket = process.env.S3_BUCKET?.trim();
  console.log("bucket", bucket);
  if (!bucket) {
    throw new Error("S3_BUCKET is required");
  }
  return bucket;
}

export function getAudioKeyPrefix(): string {
  const prefix = process.env.S3_AUDIO_PREFIX?.trim() ?? "audio";
  return prefix.replace(/^\/+|\/+$/g, "");
}

export interface S3UploadResult {
  bucket: string;
  key: string;
  s3Uri: string;
  bytes: number;
}

export async function uploadOggAudio(
  key: string,
  body: Buffer
): Promise<S3UploadResult> {
  const bucket = getS3Bucket();

  await getS3Client().send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: body,
      ContentType: "audio/ogg",
    })
  );

  return {
    bucket,
    key,
    s3Uri: `s3://${bucket}/${key}`,
    bytes: body.length,
  };
}
