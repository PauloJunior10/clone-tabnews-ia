import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import net from "node:net";
import path from "node:path";

const require = createRequire(import.meta.url);
const HOST = "127.0.0.1";
const STARTUP_TIMEOUT_MS = 30000;

function getAvailablePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.unref();
    server.on("error", reject);
    server.listen(0, HOST, () => {
      const address = server.address();
      const port = typeof address === "object" && address ? address.port : null;
      server.close((error) => {
        if (error) {
          reject(error);
        } else if (!port) {
          reject(new Error("Não foi possível obter uma porta livre."));
        } else {
          resolve(port);
        }
      });
    });
  });
}

async function waitForServer(baseUrl, serverProcess, getLogs) {
  const deadline = Date.now() + STARTUP_TIMEOUT_MS;

  while (Date.now() < deadline) {
    if (serverProcess.exitCode !== null) {
      throw new Error(
        `O servidor Next.js encerrou inesperadamente (código ${serverProcess.exitCode}).\n${getLogs()}`,
      );
    }

    try {
      await fetch(`${baseUrl}/__vitest_healthcheck__`, {
        redirect: "manual",
        signal: AbortSignal.timeout(2000),
      });
      return;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 150));
    }
  }

  throw new Error(
    `Tempo limite excedido ao aguardar o servidor Next.js em ${baseUrl}.\n${getLogs()}`,
  );
}

async function stopServer(serverProcess) {
  if (!serverProcess || serverProcess.exitCode !== null) {
    return;
  }

  const exitPromise = new Promise((resolve) => {
    serverProcess.once("exit", resolve);
  });

  if (process.platform === "win32" && serverProcess.pid) {
    await new Promise((resolve) => {
      const killer = spawn(
        "taskkill",
        ["/pid", String(serverProcess.pid), "/t", "/f"],
        { stdio: "ignore" },
      );
      killer.once("error", () => {
        serverProcess.kill();
        resolve();
      });
      killer.once("exit", () => resolve());
    });
  } else if (serverProcess.pid) {
    try {
      process.kill(-serverProcess.pid, "SIGTERM");
    } catch {
      serverProcess.kill("SIGTERM");
    }
  } else {
    serverProcess.kill("SIGTERM");
  }

  const forceKillTimer = setTimeout(() => {
    if (serverProcess.exitCode === null) {
      try {
        if (process.platform !== "win32" && serverProcess.pid) {
          process.kill(-serverProcess.pid, "SIGKILL");
        } else {
          serverProcess.kill("SIGKILL");
        }
      } catch {
        // Processo já encerrado
      }
    }
  }, 5000);
  forceKillTimer.unref();

  await exitPromise;
  clearTimeout(forceKillTimer);
}

export default async function setup(project) {
  const buildIdPath = path.join(process.cwd(), ".next", "BUILD_ID");
  if (!existsSync(buildIdPath)) {
    throw new Error(
      'Build do Next.js não encontrado em ".next". Execute "npm run build" ou "npm test".',
    );
  }

  const port = await getAvailablePort();
  const baseUrl = `http://${HOST}:${port}`;
  const nextBin = require.resolve("next/dist/bin/next");

  const logs = [];
  const captureLog = (chunk) => {
    logs.push(chunk.toString());
    if (logs.length > 50) {
      logs.shift();
    }
  };

  const serverProcess = spawn(
    process.execPath,
    [nextBin, "start", "--hostname", HOST, "--port", String(port)],
    {
      cwd: process.cwd(),
      detached: process.platform !== "win32",
      env: { ...process.env, NODE_ENV: "production" },
      stdio: ["ignore", "pipe", "pipe"],
    },
  );

  serverProcess.stdout?.on("data", captureLog);
  serverProcess.stderr?.on("data", captureLog);

  try {
    await waitForServer(baseUrl, serverProcess, () => logs.join(""));
  } catch (error) {
    await stopServer(serverProcess);
    throw error;
  }

  project.provide("baseUrl", baseUrl);

  return async () => {
    await stopServer(serverProcess);
  };
}
