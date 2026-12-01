import source from "./data/service-usage.json";
import { cleanUsage } from "./usage";

const usage = cleanUsage(source);
const assets = new Map([
  ["/", Bun.file(import.meta.dir + "/public/index.html")],
  ["/dashboard.js", Bun.file(import.meta.dir + "/public/dashboard.js")],
  ["/style.css", Bun.file(import.meta.dir + "/public/style.css")],
]);

const server = Bun.serve({
  hostname: "127.0.0.1",
  port: Number(process.env.PORT ?? 3000),
  fetch(request) {
    const { pathname } = new URL(request.url);
    if (pathname === "/api/usage") return Response.json(usage);
    const asset = assets.get(pathname);
    return asset ? new Response(asset) : new Response("Not found", { status: 404 });
  },
});

console.log(server.url.href);
