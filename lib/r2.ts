import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const ALLOWED_ISPRING_EXTS = new Set([
  ".html",
  ".htm",
  ".js",
  ".mjs",
  ".css",
  ".json",
  ".xml",
  ".png",
  ".jpg",
  ".jpeg",
  ".gif",
  ".svg",
  ".webp",
  ".ico",
  ".mp3",
  ".wav",
  ".ogg",
  ".mp4",
  ".webm",
  ".woff",
  ".woff2",
  ".ttf",
  ".eot",
  ".otf",
  ".txt",
]);

const ALLOWED_ATTACHMENT_EXTS = new Set([
  ".pdf",
  ".doc",
  ".docx",
  ".ppt",
  ".pptx",
  ".xls",
  ".xlsx",
  ".zip",
  ".rar",
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".gif",
  ".mp4",
  ".py",
  ".txt",
]);

export function getR2Client(): S3Client {
  const accountId = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;

  if (!accountId || !accessKeyId || !secretAccessKey) {
    throw new Error("Thiếu cấu hình Cloudflare R2 trong .env.local");
  }

  return new S3Client({
    region: "auto",
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId, secretAccessKey },
  });
}

export function getR2BucketName(): string {
  const bucket = process.env.R2_BUCKET_NAME;
  if (!bucket) throw new Error("Thiếu R2_BUCKET_NAME trong .env.local");
  return bucket;
}

export function getR2PublicUrl(key: string): string {
  const base = (process.env.NEXT_PUBLIC_R2_PUBLIC_URL || "").replace(/\/+$/, "");
  if (!base) throw new Error("Thiếu NEXT_PUBLIC_R2_PUBLIC_URL trong .env.local");
  return `${base}/${key.replace(/^\/+/, "")}`;
}

export function sanitizeRelativePath(rawPath: string): string | null {
  const normalized = rawPath.replace(/\\/g, "/").replace(/^\/+/, "");
  if (!normalized || normalized.includes("..") || normalized.includes("\0")) {
    return null;
  }
  return normalized;
}

const ALLOWED_SUBMISSION_EXTS = new Set([
  ".docx",
  ".xlsx",
  ".pptx",
  ".pdf",
  ".py",
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".zip",
]);

export function isAllowedExtension(
  filename: string,
  kind: "ispring" | "attachment" | "image" | "student_submission",
): boolean {
  const dot = filename.lastIndexOf(".");
  if (dot === -1) return false;
  const ext = filename.slice(dot).toLowerCase();
  if (kind === "ispring") return ALLOWED_ISPRING_EXTS.has(ext);
  if (kind === "image") return [".png", ".jpg", ".jpeg", ".gif", ".webp", ".svg"].includes(ext);
  if (kind === "student_submission") return ALLOWED_SUBMISSION_EXTS.has(ext);
  return ALLOWED_ATTACHMENT_EXTS.has(ext);
}

export async function createPresignedPutUrl(params: {
  key: string;
  contentType: string;
  expiresIn?: number;
}): Promise<{ uploadUrl: string; publicUrl: string; key: string }> {
  const client = getR2Client();
  const bucket = getR2BucketName();

  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: params.key,
    ContentType: params.contentType || "application/octet-stream",
    CacheControl: "public, max-age=31536000, immutable",
  });

  const uploadUrl = await getSignedUrl(client, command, {
    expiresIn: params.expiresIn ?? 900,
  });

  return {
    uploadUrl,
    publicUrl: getR2PublicUrl(params.key),
    key: params.key,
  };
}
