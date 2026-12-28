export const MAX_LISTING_IMAGES = 10;
export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const ALLOWED_IMAGE_FORMATS = "jpg,jpeg,png,webp";
export const UPLOAD_FOLDERS = ["ExOwn_products", "ExOwn_profiles", "ExOwn_exchange_offers", "ExOwn_reviews", "ExOwn_chat_attachments"] as const;
export type UploadFolder = typeof UPLOAD_FOLDERS[number];

export function isValidImageFile(file: { type: string; size: number }, maxMB = 5): boolean {
  return IMAGE_TYPES.includes(file.type) && Number.isFinite(file.size) && file.size > 0 && file.size <= maxMB * 1024 * 1024;
}

export function isHttpsImageUrl(value: unknown): value is string {
  if (typeof value !== "string" || value.length > 2048) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && Boolean(url.hostname) && !url.username && !url.password;
  } catch { return false; }
}

export function isCloudinaryUploadUrl(value: unknown, cloudName: string): value is string {
  if (!isHttpsImageUrl(value)) return false;
  const url = new URL(value);
  return url.hostname === "res.cloudinary.com" && !url.port &&
    url.pathname.startsWith("/" + cloudName + "/image/upload/") &&
    url.pathname.length > ("/" + cloudName + "/image/upload/").length;
}

export function readCloudinaryConfig(raw: string | undefined, publicCloudName?: string) {
  try {
    if (!raw) return null;
    const url = new URL(raw);
    const cloudName = url.hostname;
    const apiKey = decodeURIComponent(url.username);
    const apiSecret = decodeURIComponent(url.password);
    if (url.protocol !== "cloudinary:" || !apiKey || !apiSecret || !/^[a-zA-Z0-9_-]+$/.test(cloudName) ||
        (publicCloudName && publicCloudName.trim() !== cloudName)) return null;
    return { apiKey, apiSecret, cloudName };
  } catch { return null; }
}

/** Only transform ordinary versioned public images; leave signed/external URLs intact. */
export function cloudinaryDisplayUrl(value: string, width: number): string {
  if (!isHttpsImageUrl(value) || !Number.isInteger(width) || width < 64 || width > 2560) return value;
  const url = new URL(value);
  if (url.hostname !== "res.cloudinary.com" || url.port || url.search || url.hash) return value;
  const match = url.pathname.match(/^\/([a-zA-Z0-9_-]+)\/image\/upload\/(v\d+\/.+)$/);
  if (!match) return value;
  return url.origin + "/" + match[1] + "/image/upload/f_auto," + (width >= 480 ? "q_auto:best" : "q_auto") + ",c_limit,w_" + width + "/" + match[2];
}
