import { existsSync } from "node:fs";
import { cp, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawn } from "node:child_process";
import { createServer } from "node:net";

async function getAvailablePort() {
  const server = createServer();
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const address = server.address();
  await new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
  return address.port;
}

async function waitForServer(baseUrl) {
  const deadline = Date.now() + 15000;
  let lastError;

  while (Date.now() < deadline) {
    try {
      const response = await fetch(baseUrl);
      if (response.ok) return;
    } catch (error) {
      lastError = error;
    }

    await new Promise((resolve) => setTimeout(resolve, 250));
  }

  throw new Error(`Production server did not become ready: ${lastError?.message || "timeout"}`);
}

export async function prepareStandaloneRuntime() {
  if (!existsSync(".next/standalone")) {
    throw new Error("Missing .next/standalone. Run `npm run build` before smoke tests.");
  }

  if (!existsSync(".next/static")) {
    throw new Error("Missing .next/static. Run `npm run build` before smoke tests.");
  }

  const runtimeDir = await mkdtemp(join(tmpdir(), "prostockcharts-smoke-"));
  await cp(".next/standalone", runtimeDir, { recursive: true });
  await cp(".next/static", join(runtimeDir, ".next/static"), { recursive: true });

  if (existsSync("public")) {
    await cp("public", join(runtimeDir, "public"), { recursive: true });
  }

  return runtimeDir;
}

export async function startProductionServer(runtimeDir, { demo = false } = {}) {
  const port = await getAvailablePort();
  const child = spawn(process.execPath, ["server.js"], {
    cwd: runtimeDir,
    env: {
      ...process.env,
      HOSTNAME: "127.0.0.1",
      NODE_ENV: "production",
      OPTIONS_CHAIN_DEMO: demo ? "1" : "0",
      PORT: String(port),
    },
    stdio: ["ignore", "pipe", "pipe"],
  });

  let output = "";
  child.stdout.on("data", (chunk) => {
    output += chunk.toString();
  });
  child.stderr.on("data", (chunk) => {
    output += chunk.toString();
  });

  child.once("exit", (code) => {
    if (code !== 0 && code !== null) {
      output += `\nserver exited with code ${code}`;
    }
  });

  const baseUrl = `http://127.0.0.1:${port}`;
  try {
    await waitForServer(baseUrl);
  } catch (error) {
    child.kill();
    throw new Error(`${error.message}\n${output}`);
  }

  return { baseUrl, child };
}
