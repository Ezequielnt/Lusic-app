import "server-only";
import { createHash } from "node:crypto";

/*
 * Minimal Cloudinary client for profile photos: signed browser uploads,
 * looking up an upload, and deleting. Credentials come from CLOUDINARY_URL
 * (cloudinary://<api_key>:<api_secret>@<cloud_name>) and never reach the browser.
 */

type Config = { cloudName: string; apiKey: string; apiSecret: string };

function config(): Config | null {
  const url = process.env.CLOUDINARY_URL;
  if (!url) return null;
  const match = /^cloudinary:\/\/([^:]+):([^@]+)@(.+)$/.exec(url);
  if (!match) throw new Error("CLOUDINARY_URL is not valid.");
  return { apiKey: match[1], apiSecret: match[2], cloudName: match[3] };
}

export function isCloudinaryConfigured() {
  return config() !== null;
}

function requireConfig() {
  const cfg = config();
  if (!cfg) throw new Error("CLOUDINARY_URL is not set.");
  return cfg;
}

/** Cloudinary's request signature: SHA-1 of the sorted params plus the API secret. */
function sign(params: Record<string, string | number>, apiSecret: string) {
  const payload = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");
  return createHash("sha1").update(payload + apiSecret).digest("hex");
}

/** Everything the browser needs to upload one file straight to Cloudinary. */
export function signedUpload(params: Record<string, string | number>) {
  const { cloudName, apiKey, apiSecret } = requireConfig();
  const signed = { ...params, timestamp: Math.floor(Date.now() / 1000) };
  return {
    url: `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
    fields: { ...Object.fromEntries(Object.entries(signed).map(([k, v]) => [k, String(v)])), api_key: apiKey, signature: sign(signed, apiSecret) },
  };
}

export type UploadedImage = { publicId: string; version: number; format: string; bytes: number; secureUrl: string };

/** Looks up an uploaded image (Admin API). Null when it doesn't exist. */
export async function getImage(publicId: string): Promise<UploadedImage | null> {
  const { cloudName, apiKey, apiSecret } = requireConfig();
  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${cloudName}/resources/image/upload/${publicId.split("/").map(encodeURIComponent).join("/")}`,
    { headers: { Authorization: `Basic ${Buffer.from(`${apiKey}:${apiSecret}`).toString("base64")}` }, cache: "no-store" },
  );
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Cloudinary lookup failed (${res.status}).`);
  const body = (await res.json()) as { public_id: string; version: number; format: string; bytes: number; secure_url: string };
  return { publicId: body.public_id, version: body.version, format: body.format, bytes: body.bytes, secureUrl: body.secure_url };
}

/** Deletes an image and purges it from the CDN. Missing images are fine. */
export async function deleteImage(publicId: string) {
  const { cloudName, apiKey, apiSecret } = requireConfig();
  const params = { public_id: publicId, invalidate: "true", timestamp: Math.floor(Date.now() / 1000) };
  const body = new URLSearchParams({ ...Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])), api_key: apiKey, signature: sign(params, apiSecret) });
  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/destroy`, { method: "POST", body });
  if (!res.ok) throw new Error(`Cloudinary delete failed (${res.status}).`);
}
