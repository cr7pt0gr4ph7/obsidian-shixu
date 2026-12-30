import type { APIRoute } from "astro";
import sharp from "sharp";
import { logoSvg } from "../logo";

export const GET: APIRoute = async () => {
  const png = await sharp(Buffer.from(logoSvg({ size: 180, radius: 0 }))).png().toBuffer();
  return new Response(new Uint8Array(png), { headers: { "Content-Type": "image/png" } });
};
