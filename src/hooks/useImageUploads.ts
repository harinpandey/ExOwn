"use client";
import { useCallback, useEffect, useRef } from "react";
import { getCloudinarySignature } from "@/actions/cloudinary";
import { uploadImageBatch } from "@/lib/image-upload";
import type { UploadFolder } from "@/lib/image-upload-policy";

export function useImageUploads(folder: UploadFolder, ownerId?: string, enabled = true) {
  const session = useRef<{ controller: AbortController; completed: WeakMap<File, string> } | null>(null);
  useEffect(() => {
    if (!ownerId || !enabled) return;
    const current = { controller: new AbortController(), completed: new WeakMap<File, string>() };
    session.current = current;
    return () => {
      current.controller.abort();
      if (session.current === current) session.current = null;
    };
  }, [folder, ownerId, enabled]);

  return useCallback(async (files: File[]) => {
    const current = session.current;
    if (!current || !ownerId || !enabled || current.controller.signal.aborted) throw new Error("Image upload is unavailable. Please sign in and retry.");
    return uploadImageBatch(files, folder, {
      sign: getCloudinarySignature, request: fetch, signal: current.controller.signal, completed: current.completed,
    });
  }, [folder, ownerId, enabled]);
}
