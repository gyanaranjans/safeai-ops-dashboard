import source from "./data/service-usage.json";
import { cleanUsage } from "./usage";

const usage = cleanUsage(source);
const assets = new Map([
  ["/", Bun.file(import.meta.dir + "/public/index.html")],
  ["/dashboard.js", Bun.file(import.meta.dir + "/public/dashboard.js")],
  ["/style.css", Bun.file(import.meta.dir + "/public/style.css")],
]);

export function startServer(port = 3000) {
  return Bun.serve({
    hostname: "127.0.0.1",
    port,
    fetch(request) {
      const { pathname } = new URL(request.url);
      const isUsage = pathname === "/api/usage";
      const asset = assets.get(pathname);

      if (!isUsage && !asset) {
        return new Response("Not found", { status: 404 });
      }
      if (request.method !== "GET" && request.method !== "HEAD") {
        return new Response("Method not allowed", {
          status: 405,
          headers: { Allow: "GET, HEAD" },
        });
      }

      const response = isUsage ? Response.json(usage) : new Response(asset);
      return request.method === "HEAD" ? new Response(null, { headers: response.headers }) : response;
    },
  });
}

if (import.meta.main) {
  const server = startServer(Number(process.env.PORT ?? 3000));
  console.log(server.url.href);
}
