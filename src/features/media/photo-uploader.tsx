"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { MAX_UPLOAD_BYTES } from "./images";

const MAX_EDGE = 2000;

/** Shrinks big photos in the browser (which also drops location and camera data) before upload. */
async function prepare(file: File): Promise<File> {
  if (file.type === "image/gif") return file;
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
  if (!blob) throw new Error("That photo could not be read.");
  return new File([blob], "photo.jpg", { type: "image/jpeg" });
}

export function PhotoUploader({ entryId, count }: { entryId: string; count: number }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [caption, setCaption] = useState("");
  const [state, setState] = useState<{ busy: boolean; error?: string }>({ busy: false });

  async function upload() {
    const chosen = input.current?.files?.[0];
    if (!chosen) return;
    setState({ busy: true });
    try {
      const file = await prepare(chosen);
      if (file.size > MAX_UPLOAD_BYTES) throw new Error("That photo is too large. Photos can be up to 4 MB.");
      const body = new FormData();
      body.set("entry", entryId);
      body.set("caption", caption);
      body.set("file", file);
      const response = await fetch("/api/media/diary", { method: "POST", body });
      if (!response.ok) throw new Error(((await response.json().catch(() => ({}))) as { error?: string }).error ?? "The photo could not be saved.");
      if (input.current) input.current.value = "";
      setCaption("");
      setState({ busy: false });
      router.refresh();
    } catch (error) {
      setState({ busy: false, error: error instanceof Error ? error.message : "The photo could not be saved." });
    }
  }

  if (count >= 10) return <p className="text-sm text-muted">This entry holds the most photos it can (10).</p>;
  return (
    <div className="flex flex-col gap-2">
      <label className="flex flex-col gap-1">
        <span className="text-sm font-semibold">Add a photo (JPEG, PNG, WebP or GIF)</span>
        <input ref={input} type="file" name="photo" accept="image/jpeg,image/png,image/webp,image/gif" className="input" disabled={state.busy} />
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-sm font-semibold">Caption (optional)</span>
        <input className="input" maxLength={500} value={caption} onChange={(e) => setCaption(e.target.value)} disabled={state.busy} />
      </label>
      <button type="button" className="btn self-start" onClick={upload} disabled={state.busy}>{state.busy ? "Adding..." : "Add photo"}</button>
      <p role="alert" className="text-sm font-semibold text-red-700 empty:hidden">{state.error}</p>
    </div>
  );
}
