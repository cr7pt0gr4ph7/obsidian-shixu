// `pnpm dev:web`: serves the development page, and reloads it when a source file changes
import { pageContext, PAGE_DIR } from "./build.mjs";

const ctx = await pageContext({ logLevel: "info", define: { LIVE_RELOAD: "true" } });
await ctx.watch();
const { port } = await ctx.serve({ servedir: PAGE_DIR, host: "127.0.0.1", port: Number(process.env.PORT ?? 8000) });
console.log(`Quiet Tasks on a web page: http://localhost:${port}/`);
