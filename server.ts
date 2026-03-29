import { serve } from "bun";
import { generateImage } from "./generate";

const PORT = process.env.PORT ? parseInt(process.env.PORT) : 3000;

serve({
  port: PORT,
  async fetch(req) {
    const url = new URL(req.url);

    // CORS headers
    const headers = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
      "Content-Type": "application/json",
    };

    if (req.method === "OPTIONS") {
      return new Response(null, { status: 204, headers });
    }

    // Health check
    if (url.pathname === "/" || url.pathname === "/health") {
      return Response.json({ status: "ok", message: "Nano Banana API is running 🍌" }, { headers });
    }

    // Generate image endpoint
    if (url.pathname === "/generate" && req.method === "POST") {
      try {
        const body = await req.json();
        const { prompt, size, aspect, model, refs } = body;

        if (!prompt) {
          return Response.json({ error: "prompt is required" }, { status: 400, headers });
        }

        const result = await generateImage({ prompt, size, aspect, model, refs });
        return Response.json(result, { headers });
      } catch (err: any) {
        console.error(err);
        return Response.json({ error: err.message || "Internal server error" }, { status: 500, headers });
      }
    }

    return Response.json({ error: "Not found" }, { status: 404, headers });
  },
});

console.log(`🍌 Nano Banana API running on port ${PORT}`);
