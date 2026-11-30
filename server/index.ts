import express, { type Request, type Response, type NextFunction } from "express";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";

const app = express();
app.disable("x-powered-by");
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: false, limit: "1mb" }));
app.use("/api", (_req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});

// Log request outcomes, never response bodies or credential-bearing query strings.
app.use((req, res, next) => {
  const start = Date.now();
  res.on("finish", () => {
    if (req.path.startsWith("/api")) log(`${req.method} ${res.statusCode} in ${Date.now() - start}ms`);
  });
  next();
});

async function main() {
  const server = await registerRoutes(app);
  app.use("/api", (_req, res) => res.status(404).json({ message: "API route not found" }));
  app.use((err: { status?: number; statusCode?: number }, _req: Request, res: Response, next: NextFunction) => {
    if (res.headersSent) return next(err);
    const status = err.status ?? err.statusCode ?? 500;
    res.status(status >= 400 && status < 600 ? status : 500).json({ message: "Request failed" });
  });
  if (app.get("env") === "development") await setupVite(app, server);
  else serveStatic(app);

  // This prototype is intentionally local-only until persistent storage and deployment hardening are added.
  const port = Number(process.env.PORT ?? 5000);
  server.listen(port, "127.0.0.1", () => log(`http://127.0.0.1:${port}`));
}
main().catch(() => { console.error("Application startup failed; check configuration."); process.exitCode = 1; });
