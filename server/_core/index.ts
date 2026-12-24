import "dotenv/config";
import express from "express";
import { createServer } from "http";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerOAuthRoutes } from "./oauth";
import { publicPlatformScript } from "./publicConfig";
import { appRouter } from "../routers";
import { getDownloadUrl, getStreamUrl } from "../audius";
import * as jamendo from "../jamendo";
import { createContext } from "./context";
import { serveStatic, setupVite } from "./vite";

async function startServer() {
  const app = express();
  const server = createServer(app);
  // Configure body parser with larger size limit for file uploads
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));
  app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
  app.get("/api/platform/config.js", (_req, res) => {
    res.set("Cache-Control", "no-store").type("application/javascript").send(publicPlatformScript());
  });
  registerOAuthRoutes(app);
  // Same-origin full-length audio stream (supports range requests for seeking)
  app.get("/api/stream/:id", async (req, res) => {
    try {
      const id = String(req.params.id);
      if (!jamendo.isJamendoId(id) && !/^[A-Za-z0-9]{1,64}$/.test(id)) {
        res.status(400).json({ error: "Invalid track id" });
        return;
      }
      const headers: Record<string, string> = {};
      if (req.headers.range) headers.Range = String(req.headers.range);
      const streamUrl = jamendo.isJamendoId(id) ? await jamendo.getStreamUrl(id) : await getStreamUrl(id);
      const upstream = await fetch(streamUrl, { headers, redirect: "follow" });
      if (!upstream.ok && upstream.status !== 206) {
        res.status(502).json({ error: "Stream unavailable" });
        return;
      }
      res.status(upstream.status === 206 ? 206 : 200);
      for (const h of ["content-type", "content-length", "content-range", "accept-ranges"]) {
        const v = upstream.headers.get(h);
        if (v) res.setHeader(h, v);
      }
      if (!upstream.headers.get("accept-ranges")) res.setHeader("Accept-Ranges", "bytes");
      if (!upstream.body) {
        res.end();
        return;
      }
      const reader = upstream.body.getReader();
      res.on("close", () => void reader.cancel().catch(() => undefined));
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        if (!res.write(value)) await new Promise(r => res.once("drain", r));
      }
      res.end();
    } catch (error) {
      console.error("[Stream] failed", error);
      if (!res.headersSent) res.status(502).json({ error: "Stream unavailable" });
      else res.end();
    }
  });
  // Streams a downloadable track's original file so the browser can save it offline
  app.get("/api/download/:id", async (req, res) => {
    try {
      const id = String(req.params.id);
      if (!jamendo.isJamendoId(id) && !/^[A-Za-z0-9]{1,64}$/.test(id)) {
        res.status(400).json({ error: "Invalid track id" });
        return;
      }
      const downloadUrl = jamendo.isJamendoId(id) ? await jamendo.getDownloadUrl(id) : await getDownloadUrl(id);
      const upstream = await fetch(downloadUrl, { redirect: "follow" });
      if (!upstream.ok || !upstream.body) {
        res.status(502).json({ error: "Download unavailable" });
        return;
      }
      const type = upstream.headers.get("content-type") || "audio/mpeg";
      const length = upstream.headers.get("content-length");
      res.setHeader("Content-Type", type);
      if (length) res.setHeader("Content-Length", length);
      res.setHeader("Content-Disposition", `attachment; filename="wavey-${id}"`);
      const reader = upstream.body.getReader();
      req.on("close", () => void reader.cancel().catch(() => undefined));
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        res.write(value);
      }
      res.end();
    } catch (error) {
      console.error("[Download] failed", error);
      if (!res.headersSent) res.status(502).json({ error: "Download unavailable" });
      else res.end();
    }
  });
  // tRPC API
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
    })
  );
  // development mode uses Vite, production mode uses static files
  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  const port = Number(process.env.PORT || "3000");
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid PORT");
  server.on("error", error => { console.error("Server failed:", error.message); process.exit(1); });
  server.listen(port, "0.0.0.0", () => console.log(`Server listening on port ${port}`));
}

startServer().catch(error => { console.error(error); process.exit(1); });
