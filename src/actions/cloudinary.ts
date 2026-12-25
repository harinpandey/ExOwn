"use server";

import { v2 as cloudinary } from "cloudinary";
import { requireUser } from "@/lib/auth";
import { rateLimitIdentity } from "@/lib/rate-limit";
import { ALLOWED_IMAGE_FORMATS, UPLOAD_FOLDERS, readCloudinaryConfig, type UploadFolder } from "@/lib/image-upload-policy";

export async function getCloudinarySignature(folder: string = "ExOwn_products") {
  const actor = await requireUser();
  if (!UPLOAD_FOLDERS.includes(folder as UploadFolder)) throw new Error("Upload folder is not allowed.");
  const config = readCloudinaryConfig(process.env.CLOUDINARY_URL, process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME);
  if (!config) throw new Error("Cloudinary is not configured correctly.");
  const limited = await rateLimitIdentity(actor.uid, { namespace: "cloudinary-sign", limit: 30, windowSeconds: 60 });
  if (!limited.success) throw new Error("Too many upload requests. Please try again shortly.");

  const timestamp = Math.floor(Date.now() / 1000);
  const allowed_formats = ALLOWED_IMAGE_FORMATS;
  const signature = cloudinary.utils.api_sign_request({ timestamp, folder, allowed_formats }, config.apiSecret);
  return { timestamp, signature, apiKey: config.apiKey, cloudName: config.cloudName, allowed_formats };
}
