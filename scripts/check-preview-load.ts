import { chromium } from "playwright";

const origin = `https://${process.env.REPLIT_DEV_DOMAIN}`;
const paths = ["/", "/sign-in", "/dashboard", "/free-tier/input"];

const browser = await chromium.launch({
  executablePath: "/repl/tools/bin/chromium",
  headless: true,
  args: ["--no-sandbox"],
});

try {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  const failed: string[] = [];
  page.on("requestfailed", (req) => {
    failed.push(`${req.failure()?.errorText || "failed"} ${req.method()} ${req.url()}`);
  });
  page.on("console", (msg) => {
    const text = msg.text();
    if (/reconnect|failed|error|clerk|vite|websocket/i.test(text)) {
      console.log("console", msg.type(), text);
    }
  });

  for (const path of paths) {
    const started = Date.now();
    const response = await page.goto(`${origin}${path}`, { waitUntil: "networkidle", timeout: 30000 });
    const body = (await page.locator("body").innerText()).replace(/\s+/g, " ").slice(0, 220);
    console.log(JSON.stringify({
      path,
      status: response?.status(),
      finalUrl: page.url(),
      ms: Date.now() - started,
      body,
    }));
  }

  console.log("failed_requests", failed.slice(0, 40));
  await context.close();
} finally {
  await browser.close();
}
