import type { APIRoute } from "astro";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { logoSvg } from "../logo";

// The picture shown with a link to the site: the logo above My day. Without words, as the fonts for them would depend on
// the computer that builds the site
export const GET: APIRoute = async () => {
  const day = await sharp(fileURLToPath(new URL("src/assets/my-day.png", `file://${process.cwd()}/`)))
    .resize({ width: 960 })
    .extract({ left: 0, top: 0, width: 960, height: 400 })
    .composite([{ input: Buffer.from('<svg width="960" height="400"><path d="M0 400V14A14 14 0 0 1 14 0H946a14 14 0 0 1 14 14V400z"/></svg>'), blend: "dest-in" }])
    .png()
    .toBuffer();
  const back = '<svg width="1200" height="630"><rect width="1200" height="630" fill="#1F3352"/><circle cx="600" cy="780" r="620" fill="#2C4670"/></svg>';
  const png = await sharp(Buffer.from(back))
    .composite([
      { input: Buffer.from(logoSvg({ size: 132 })), left: 534, top: 49 },
      { input: day, left: 120, top: 230 },
    ])
    .png()
    .toBuffer();
  return new Response(new Uint8Array(png), { headers: { "Content-Type": "image/png" } });
};
