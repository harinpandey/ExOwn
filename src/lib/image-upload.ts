import { ALLOWED_IMAGE_FORMATS, isCloudinaryUploadUrl, isValidImageFile, type UploadFolder } from "./image-upload-policy";

export type UploadSignature = { timestamp: number; signature: string; apiKey: string; cloudName: string; allowed_formats: string };
export type UploadDeps = {
  sign: (folder: UploadFolder) => Promise<UploadSignature>;
  request: typeof fetch;
  signal?: AbortSignal;
  completed?: WeakMap<File, string>;
  timeoutMs?: number;
};

function ensureActive(signal?: AbortSignal) {
  if (signal?.aborted) throw new Error("Image upload cancelled.");
}

async function uploadOne(file: File, folder: UploadFolder, signed: UploadSignature, deps: UploadDeps): Promise<string> {
  const controller = new AbortController();
  const abort = () => controller.abort();
  deps.signal?.addEventListener("abort", abort, { once: true });
  if (deps.signal?.aborted) abort();
  const timeout = setTimeout(abort, deps.timeoutMs ?? 60000);
  try {
    const data = new FormData();
    data.append("file", file);
    data.append("api_key", signed.apiKey);
    data.append("timestamp", String(signed.timestamp));
    data.append("signature", signed.signature);
    data.append("folder", folder);
    data.append("allowed_formats", signed.allowed_formats);
    const response = await deps.request("https://api.cloudinary.com/v1_1/" + signed.cloudName + "/image/upload", {
      method: "POST", body: data, signal: controller.signal,
    });
    const result = await response.json().catch(() => null);
    if (!response.ok || !isCloudinaryUploadUrl(result?.secure_url, signed.cloudName)) {
      throw new Error("An image could not be uploaded. Please retry.");
    }
    ensureActive(deps.signal);
    return result.secure_url;
  } catch (error) {
    if (deps.signal?.aborted) throw new Error("Image upload cancelled.");
    if (controller.signal.aborted) throw new Error("Image upload timed out. Please retry.");
    throw error;
  } finally {
    clearTimeout(timeout);
    deps.signal?.removeEventListener("abort", abort);
  }
}

/** Sequential uploads retain successful results for retry, without automatic duplicate uploads. */
export async function uploadImageBatch(files: File[], folder: UploadFolder, deps: UploadDeps): Promise<string[]> {
  const maxMB = folder === "ExOwn_chat_attachments" ? 8 : 5;
  const maxFiles = folder === "ExOwn_products" ? 10 : folder === "ExOwn_profiles" ? 1 : 5;
  if (files.length > maxFiles || files.some(file => !isValidImageFile(file, maxMB))) {
    throw new Error("Choose valid JPG, PNG or WEBP images within the upload limits.");
  }
  ensureActive(deps.signal);
  let signed: UploadSignature | undefined;
  const urls: string[] = [];
  for (const file of files) {
    ensureActive(deps.signal);
    const existing = deps.completed?.get(file);
    if (existing) { urls.push(existing); continue; }
    if (!signed || Date.now() / 1000 - signed.timestamp > 300) {
      signed = await deps.sign(folder);
      ensureActive(deps.signal);
      if (!signed.apiKey || !signed.signature || !/^[a-zA-Z0-9_-]+$/.test(signed.cloudName) ||
          signed.allowed_formats !== ALLOWED_IMAGE_FORMATS) throw new Error("Image upload service is unavailable.");
    }
    const url = await uploadOne(file, folder, signed, deps);
    deps.completed?.set(file, url);
    urls.push(url);
  }
  return urls;
}
