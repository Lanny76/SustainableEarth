import { spawn } from "node:child_process";

// Use the same launcher on Windows, macOS and Linux. Node loads local .env
// values without overriding variables already present in the environment.
const mode = process.argv[2];
if (mode !== "development" && mode !== "production") {
  console.error("Usage: node scripts/run.mjs development|production");
  process.exit(1);
}
const entry = mode === "development"
  ? ["--import", "tsx", "server/index.ts"]
  : ["dist/index.js"];
const child = spawn(process.execPath, ["--env-file-if-exists=.env", ...entry], {
  env: { ...process.env, NODE_ENV: mode },
  stdio: "inherit",
});
child.on("error", (error) => {
  console.error("Unable to start the application:", error.message);
  process.exitCode = 1;
});
child.on("exit", (code) => { process.exitCode = code ?? 1; });
