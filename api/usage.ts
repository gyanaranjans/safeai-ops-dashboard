import source from "../data/service-usage.json";
import { cleanUsage } from "../usage";

const usage = cleanUsage(source);
const headers = { "Content-Type": "application/json" };

export default {
  fetch(request: Request) {
    if (request.method === "HEAD") return new Response(null, { headers });
    if (request.method === "GET") return Response.json(usage, { headers });
    return new Response("Method not allowed", {
      status: 405,
      headers: { Allow: "GET, HEAD" },
    });
  },
};
