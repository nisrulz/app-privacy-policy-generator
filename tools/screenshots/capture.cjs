const { execFileSync, spawn } = require("node:child_process");
const fs = require("node:fs");
const http = require("node:http");
const net = require("node:net");
const path = require("node:path");
const { chromium } = require("@playwright/test");

const repoRoot = path.resolve(__dirname, "../..");
const outputRoot = path.join(repoRoot, "img", "screenshots");
const viewports = [
  { name: "desktop", width: 1440, height: 900, showsApp: true },
  { name: "tablet-landscape", width: 1024, height: 768, showsApp: true },
  { name: "mobile-screen", width: 390, height: 844, showsApp: false },
];

function findFreePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });
}

function waitForServer(url, timeoutMs = 30000) {
  const startedAt = Date.now();
  return new Promise((resolve, reject) => {
    const attempt = () => {
      const request = http.get(url, (response) => {
        response.resume();
        resolve();
      });
      request.on("error", retry);
      request.setTimeout(1000, () => request.destroy());
    };
    const retry = () => {
      if (Date.now() - startedAt > timeoutMs) {
        reject(new Error(`Server did not start at ${url}`));
        return;
      }
      setTimeout(attempt, 200);
    };
    attempt();
  });
}

async function captureViewport(browser, baseURL, viewport) {
  const dir = path.join(outputRoot, viewport.name);
  fs.mkdirSync(dir, { recursive: true });

  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
  });
  await context.addInitScript(() => {
    try {
      localStorage.setItem("reviewsWelcomeDismissedAt", String(Date.now()));
    } catch (_) {}
  });
  const page = await context.newPage();

  await page.goto(baseURL + "/", { waitUntil: "networkidle" });
  await page.locator(viewport.showsApp ? "#step-1" : ".mobile-screen").waitFor({ state: "visible" });
  await page.screenshot({ path: path.join(dir, "start.png") });

  if (viewport.showsApp) {
    await page.locator("button.start-btn").click();
    await page.locator("#step-2").waitFor({ state: "visible" });
    await page.locator("#appName").fill("Test App");
    await page.locator("#appContact").fill("test@example.com");
    await page.screenshot({ path: path.join(dir, "step-2.png") });

    const next = () => page.locator("button.card-footer-item").filter({ hasText: "Next" }).click();
    for (const step of [3, 4, 5, 6, 7]) {
      await next();
      await page.locator(`#step-${step}`).waitFor({ state: "visible" });
    }
    await page.locator("#devName").fill("Test Developer");
    await next();
    await page.locator("#step-8").waitFor({ state: "visible" });
    await next();
    await page.locator("#step-9").waitFor({ state: "visible" });
    await page.screenshot({ path: path.join(dir, "step-9.png") });
  } else {
    await page.screenshot({ path: path.join(dir, "step-2.png") });
    await page.screenshot({ path: path.join(dir, "step-9.png") });
  }

  await page.goto(baseURL + "/reviews.html", { waitUntil: "networkidle" });
  await page.locator(viewport.showsApp ? ".page" : ".mobile-screen").waitFor({ state: "visible" });
  await page.screenshot({ path: path.join(dir, "reviews.png") });

  await context.close();
}

(async () => {
  const port = await findFreePort();
  const baseURL = `http://127.0.0.1:${port}`;
  const serveBin = path.join(repoRoot, ".bin", "serve");

  fs.mkdirSync(path.dirname(serveBin), { recursive: true });
  execFileSync("go", ["build", "-o", serveBin, "./cmd/build"], { cwd: repoRoot, stdio: "inherit" });

  const server = spawn(serveBin, ["-serve", "-port", String(port)], { cwd: repoRoot, stdio: "inherit" });
  try {
    await waitForServer(baseURL + "/");
    const browser = await chromium.launch();
    try {
      for (const viewport of viewports) {
        await captureViewport(browser, baseURL, viewport);
      }
    } finally {
      await browser.close();
    }
  } finally {
    server.kill();
  }
})();
