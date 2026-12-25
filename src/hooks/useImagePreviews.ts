"use client";
import { useCallback, useEffect, useRef } from "react";

export function useImagePreviews() {
  const urls = useRef(new Set<string>());
  const createPreview = useCallback((file: File) => {
    const url = URL.createObjectURL(file);
    urls.current.add(url);
    return url;
  }, []);
  const releasePreview = useCallback((url: string) => {
    if (urls.current.delete(url)) URL.revokeObjectURL(url);
  }, []);
  const releaseAll = useCallback(() => {
    for (const url of urls.current) URL.revokeObjectURL(url);
    urls.current.clear();
  }, []);
  useEffect(() => releaseAll, [releaseAll]);
  return { createPreview, releasePreview, releaseAll };
}
