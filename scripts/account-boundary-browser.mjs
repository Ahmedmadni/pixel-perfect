import assert from "node:assert/strict";
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const artifacts = process.env.KAMTER_TEST_ARTIFACTS || "/tmp/kamter-account-fixture";
await mkdir(artifacts, { recursive: true });
const base = "http://127.0.0.1:4187";
const fixtureOrigin = "http://127.0.0.1:4188";
const b64 = (data) => Buffer.from(JSON.stringify(data)).toString("base64url");
const expires = Math.floor(Date.now() / 1000) + 3600;
const labels = ["مركبة اختبار محلية أ", "مركبة اختبار محلية ب"];
const fixtures = ["1", "2"].map((n, index) => {
  const id = "00000000-0000-4000-8000-00000000000" + n;
  const user = { id, email: "fixture-" + n + "@example.invalid", aud: "authenticated", role: "authenticated",
    user_metadata: {}, app_metadata: { provider: "email" }, created_at: "2025-01-01T00:00:00Z" };
  // This fixture token has no validity outside the local fake server.
  const token = [b64({ alg: "HS256", typ: "JWT" }), b64({ sub: id, role: "authenticated", aud: "authenticated", exp: expires }), "fixture"].join(".");
  const vehicle = {
    id: "10000000-0000-4000-8000-00000000000" + n, user_id: id, name: labels[index],
    manufacturer: "Fixture", model: "Synthetic", model_year: null,
    trim: null, vin: null, plate_number: null, engine: null, transmission: null, fuel_type: null,
    color: null, purchase_date: null, purchase_odometer: null, purchase_price: null,
    current_odometer: 1234, image_url: null, notes: null, is_active: true,
    created_at: "2025-01-01T00:00:00Z", updated_at: "2025-01-01T00:00:00Z",
  };
  return { user, token, vehicle, session: { access_token: token, refresh_token: "fixture-refresh-" + n,
    expires_in: 3600, expires_at: expires, token_type: "bearer", user } };
});
let bRequests = 0;
const fixture = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, fixtureOrigin);
    const path = url.pathname;
    res.setHeader("Access-Control-Allow-Origin", base);
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, PATCH, DELETE, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", req.headers["access-control-request-headers"] || "*");
    if (req.method === "OPTIONS") { res.writeHead(204).end(); return; }
    const raw = [];
    for await (const chunk of req) raw.push(chunk);
    const bytes = Buffer.concat(raw);
    const body = bytes.length && (req.headers["content-type"] || "").includes("application/json")
      ? JSON.parse(bytes.toString()) : null;
    const reply = (data, status = 200) => {
      res.writeHead(status, { "Content-Type": "application/json" });
      res.end(JSON.stringify(data));
    };
    const single = (rows) => req.headers.accept?.includes("vnd.pgrst.object") ? rows[0] ?? null : rows;
    if (path === "/auth/v1/token") {
      const account = fixtures.find((f) => f.user.email === body?.email && body.password === "synthetic-password");
      return account ? reply(account.session) : reply({ message: "Invalid fixture credentials" }, 400);
    }
    const account = fixtures.find((f) => req.headers.authorization === "Bearer " + f.token);
    if (path === "/auth/v1/logout") { res.writeHead(204).end(); return; }
    if (path === "/auth/v1/user") return account ? reply(account.user) : reply({ message: "Fixture session required" }, 401);
    if (!account) return reply({ message: "Fixture session required" }, 401);
    if (path === "/rest/v1/vehicles") {
      if (account === fixtures[1]) {
        bRequests++;
        await new Promise((resolve) => setTimeout(resolve, 1800));
      }
      return reply(single([account.vehicle]));
    }
    if (path === "/rest/v1/profiles") return reply(single([{ id: account.user.id, full_name: "Fixture", phone: null,
      preferred_language: "ar", created_at: "2025-01-01", updated_at: "2025-01-01" }]));
    if (path === "/rest/v1/expenses") {
      if (account !== fixtures[1]) return reply([]);
      const date = new Date().toISOString().slice(0, 10);
      return reply([{
        id: "20000000-0000-4000-8000-000000000002", vehicle_id: account.vehicle.id,
        category_id: "30000000-0000-4000-8000-000000000002", expense_date: date,
        amount: 200, odometer: 1234, vendor_name: "=نص اختبار", description: "+مرجع اختبار",
        notes: null, receipt_url: null, source: "manual", maintenance_record_id: null,
        part_installation_id: null, created_at: date + "T00:00:00Z",
        category: { code: "other", name_ar: "اختبار" }, vehicle: { name: account.vehicle.name },
      }]);
    }
    if (path.startsWith("/rest/v1/")) return reply([]);
    return reply({ message: "Not implemented by local fixture" }, 404);
  } catch (error) {
    res.writeHead(500, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ message: String(error) }));
  }
});
await new Promise((resolve) => fixture.listen(4188, "127.0.0.1", resolve));
const child = spawn("bun", ["run", "dev", "--host", "127.0.0.1", "--port", "4187", "--strictPort"], {
  env: { PATH: process.env.PATH, HOME: process.env.HOME, LANG: "C.UTF-8",
    VITE_SUPABASE_URL: fixtureOrigin, VITE_SUPABASE_PUBLISHABLE_KEY: "fixture-public-key",
    SUPABASE_URL: fixtureOrigin, SUPABASE_PUBLISHABLE_KEY: "fixture-public-key",
    SUPABASE_SERVICE_ROLE_KEY: "fixture-server-key" },
  stdio: ["ignore", "pipe", "pipe"], detached: true,
});
let serverLog = "";
child.stdout.on("data", (data) => { serverLog += data; });
child.stderr.on("data", (data) => { serverLog += data; });
let browser;
let page;
const errors = [];
try {
  for (let i = 0; i < 90; i++) {
    try { if ((await fetch(base + "/auth", { signal: AbortSignal.timeout(5000) })).ok) break; } catch {}
    if (child.exitCode !== null || i === 89) throw new Error("Local application did not start");
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true,
    hasTouch: true, serviceWorkers: "block", acceptDownloads: true });
  await context.route("**/*", (route) => {
    const origin = new URL(route.request().url()).origin;
    return [base, fixtureOrigin].includes(origin) ? route.continue() : route.abort();
  });
  page = await context.newPage();
  page.setDefaultTimeout(30000);
  page.on("pageerror", (error) => errors.push(error.message));
  const login = async (index) => {
    const button = page.getByRole("button", { name: "تسجيل الدخول", exact: true });
    for (let n = 0; n < 8; n++) {
      await page.locator("#email").fill(fixtures[index].user.email);
      await page.locator("#password").fill("synthetic-password");
      if (await button.isEnabled()) break;
      await page.waitForTimeout(1000);
    }
    await button.click();
    await page.waitForURL(base + "/");
  };
  const vehicles = async () => {
    await page.getByRole("link", { name: "السيارات", exact: true }).click();
    await page.getByRole("heading", { name: "سياراتي" }).waitFor();
  };
  const more = async (name) => {
    await page.getByRole("button", { name: "المزيد" }).click();
    await page.getByRole("link", { name, exact: true }).click();
  };
  await page.goto(base + "/auth");
  await page.waitForLoadState("networkidle");
  await login(0);
  await vehicles();
  await page.getByText(labels[0], { exact: true }).first().waitFor();
  await more("الإعدادات");
  await page.getByRole("button", { name: "تسجيل الخروج" }).click();
  await page.waitForURL(base + "/auth");
  // Observe the entire second sign-in and subsequent navigation in the same page.
  await page.evaluate((label) => {
    window.__priorFixtureVisible = false;
    const check = () => {
      if (document.body.innerText.includes(label)) window.__priorFixtureVisible = true;
    };
    new MutationObserver(check).observe(document.body, { childList: true, characterData: true, subtree: true });
    check();
  }, labels[0]);
  await login(1);
  await vehicles();
  await page.getByText(labels[1], { exact: true }).first().waitFor();
  assert.equal(await page.evaluate(() => window.__priorFixtureVisible), false);
  assert.equal(await page.getByText(labels[0], { exact: true }).count(), 0);
  assert.ok(bRequests >= 1, "Second fixture account actually queried");
  await page.screenshot({ path: join(artifacts, "account-b-mobile.png") });
  await more("التقارير");
  const exportButton = page.getByRole("button", { name: "تصدير CSV" });
  await exportButton.waitFor();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    exportButton.click(),
  ]);
  const csv = await readFile(await download.path(), "utf8");
  assert.ok(csv.includes(labels[1]) && !csv.includes(labels[0]));
  assert.ok(csv.includes('"\'=نص اختبار"') && csv.includes('"\'+مرجع اختبار"'));
  assert.ok(csv.includes('"200.00","1234"'));
  assert.equal(await page.evaluate(() => window.__priorFixtureVisible), false);
  assert.deepEqual(errors, []);
  await writeFile(join(artifacts, "synthetic-export.csv"), csv);
  const result = {
    pass: true, mobileWidth: 390, previousAccountNeverVisible: true,
    secondAccountRequested: true, spreadsheetLiteralExport: true, numericValuesPreserved: true,
    noProductionRequests: true,
  };
  await writeFile(join(artifacts, "result.json"), JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result));
} catch (error) {
  await page?.screenshot({ path: join(artifacts, "error.png") }).catch(() => {});
  await writeFile(join(artifacts, "result.json"), JSON.stringify({ pass: false, error: String(error), errors, bRequests }, null, 2));
  console.error(String(error));
  throw error;
} finally {
  if (browser) await browser.close();
  try { process.kill(-child.pid, "SIGTERM"); } catch {}
  fixture.close();
  await writeFile(join(artifacts, "server.log"), serverLog);
}
