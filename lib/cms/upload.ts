import { slugify } from "@/lib/cms/document";

/**
 * Image upload helpers for the studio.
 *
 * Screenshots are committed as files, not stored in a database, so the same
 * repository checkout that renders the page also owns the asset. The folder
 * matches Decap's `media_folder` so both editors produce the same paths.
 */
export const UPLOAD_FOLDER = "public/images/uploads";

/** GitHub's contents API accepts more, but screenshots should never be this big. */
const MAX_BYTES = 5 * 1024 * 1024;

const MIME_EXTENSIONS: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
};

const EXTENSION_ALIASES: Record<string, string> = {
  png: "png",
  jpg: "jpg",
  jpeg: "jpg",
  webp: "webp",
  gif: "gif",
  avif: "avif",
};

function extensionFor(file: File): string | null {
  const byMime = MIME_EXTENSIONS[file.type.toLowerCase()];
  if (byMime) return byMime;
  // Some browsers hand over an empty type for AVIF drops; fall back to the name.
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  return EXTENSION_ALIASES[extension] ?? null;
}

/** Either the extension to commit under, or the reason to show the editor. */
export function inspectImage(file: File): { extension: string } | { problem: string } {
  const extension = extensionFor(file);
  if (!extension) return { problem: "Use a PNG, JPEG, WebP, GIF or AVIF image." };
  if (file.size === 0) return { problem: "That file is empty." };
  if (file.size > MAX_BYTES) {
    return {
      problem: `Keep uploads under 5 MB — that file is ${(file.size / 1048576).toFixed(1)} MB. Crop or compress the screenshot.`,
    };
  }
  return { extension };
}

export function fileStem(name: string) {
  return slugify(name.replace(/\.[^.]+$/, "")) || "screenshot";
}

/** `![Alt text](/images/uploads/name.png)` for a committed image path. */
export function imageMarkdown(publicPath: string) {
  const stem = publicPath.split("/").pop()?.replace(/\.[^.]+$/, "") ?? "screenshot";
  const alt = stem.replace(/-/g, " ").trim();
  return `![${alt.charAt(0).toUpperCase()}${alt.slice(1)}](${publicPath})`;
}

/** The image's natural pixel size, or null when the browser cannot decode it. */
export async function imageSize(
  file: File,
): Promise<{ width: number; height: number } | null> {
  try {
    const bitmap = await createImageBitmap(file);
    const size = { width: bitmap.width, height: bitmap.height };
    bitmap.close();
    return size;
  } catch {
    return null;
  }
}

export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const base64 = result.slice(result.indexOf(",") + 1);
      if (!base64) reject(new Error("Could not read that file."));
      else resolve(base64);
    };
    reader.onerror = () => reject(new Error("Could not read that file."));
    reader.readAsDataURL(file);
  });
}
