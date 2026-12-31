import { env } from "../config/env.js";
import { badRequest } from "./api-error.js";

const MAX_AVATAR_LENGTH = 2_000_000; // ~2MB string

/**
 * Accepts a base64 data URL, an http(s) URL, or empty string.
 * Uploads data URLs to imgBB when IMGBB_API_KEY is configured.
 */
export async function resolveAvatar(input: string): Promise<string> {
  const value = input.trim();
  if (!value) throw badRequest("Avatar is required");

  if (/^https?:\/\//i.test(value)) {
    return value;
  }

  const match = /^data:image\/(png|jpe?g|webp|gif);base64,(.+)$/i.exec(value);
  if (!match) {
    throw badRequest("Avatar must be an image URL or image data URL");
  }
  if (value.length > MAX_AVATAR_LENGTH) {
    throw badRequest("Avatar image is too large (max ~1.5MB)");
  }

  if (env.IMGBB_API_KEY) {
    try {
      const body = new URLSearchParams();
      body.set("image", match[2]);
      const res = await fetch(
        `https://api.imgbb.com/1/upload?key=${encodeURIComponent(env.IMGBB_API_KEY)}`,
        { method: "POST", body },
      );
      const json = (await res.json()) as {
        success?: boolean;
        data?: { url?: string; display_url?: string };
      };
      const url = json.data?.display_url ?? json.data?.url;
      if (json.success && url) return url;
      console.error("imgBB upload failed:", json);
    } catch (err) {
      console.error("imgBB upload error:", err);
    }
  }

  // Fallback: keep the (client-resized) data URL
  return value;
}
