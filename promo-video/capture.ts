import { chromium, type Browser, type Page } from "playwright";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const BASE_URL = process.env.APP_URL || "http://localhost:3000";
const RAW_DIR = path.resolve("raw-clips");
const OUT_DIR = path.resolve("public", "clips");

fs.mkdirSync(RAW_DIR, { recursive: true });
fs.mkdirSync(OUT_DIR, { recursive: true });

function convertWebmToMp4(
  webmPath: string,
  mp4Path: string,
  scaleToMobile = false
) {
  const args = [
    "-y",
    "-i",
    webmPath,
    "-r",
    "30",
    ...(scaleToMobile ? ["-vf", "scale=780:1688:flags=lanczos"] : []),
    "-c:v",
    "libx264",
    "-preset",
    "medium",
    "-crf",
    "18",
    "-pix_fmt",
    "yuv420p",
    "-movflags",
    "+faststart",
    "-an",
    mp4Path,
  ];
  execFileSync("ffmpeg", args, { stdio: "inherit" });
}

async function waitImagesLoaded(page: Page) {
  await page
    .waitForFunction(
      () =>
        Array.from(document.images).every(
          (img) => img.complete && img.naturalWidth > 0
        ),
      { timeout: 5000 }
    )
    .catch(() => {});
}

async function smoothScroll(page: Page, totalPx: number, steps = 16, delayMs = 65) {
  const step = Math.round(totalPx / steps);
  for (let i = 0; i < steps; i++) {
    await page.evaluate((y) => window.scrollBy({ top: y, behavior: "smooth" }), step);
    await page.waitForTimeout(delayMs);
  }
}

async function launchBrowser(): Promise<Browser> {
  const chromePath = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
  if (fs.existsSync(chromePath)) {
    return chromium.launch({
      executablePath: chromePath,
      headless: true,
      args: ["--disable-gpu-sandbox"],
    });
  }
  return chromium.launch({ headless: true });
}

async function finalizeVideo(
  page: Page,
  clipName: string,
  scaleToMobile = false
) {
  const video = page.video();
  await page.close();
  if (!video) throw new Error(`No video recorded for ${clipName}`);
  const webmPath = await video.path();
  const mp4Path = path.join(OUT_DIR, `${clipName}.mp4`);
  convertWebmToMp4(webmPath, mp4Path, scaleToMobile);
  fs.unlinkSync(webmPath);
  console.log(`Saved HD clip: ${mp4Path}`);
}

async function recordMobileClips(browser: Browser) {
  const mobileViewport = { width: 390, height: 844 };

  const context = await browser.newContext({
    viewport: mobileViewport,
    deviceScaleFactor: 1,
    recordVideo: {
      dir: RAW_DIR,
      size: mobileViewport,
    },
  });

  // 1. /welcome -> Get Started modal -> Home
  const p1 = await context.newPage();
  await p1.goto(`${BASE_URL}/welcome`, { waitUntil: "networkidle" });
  await waitImagesLoaded(p1);
  await p1.waitForTimeout(900);
  await p1.locator('[aria-label="Get Started"]').click();
  await p1.waitForTimeout(650);
  await p1.locator('input[placeholder*="Aarav"]').fill("Aarav Sharma");
  await p1.locator('input[placeholder="9876543210"]').fill("9876543210");
  await p1.waitForTimeout(350);
  await p1.locator('button:has-text("Continue to Salon")').click();
  await p1.waitForURL((url) => url.pathname === "/", { timeout: 15000 });
  await p1.waitForLoadState("networkidle");
  await waitImagesLoaded(p1);
  await p1.waitForTimeout(900);
  await finalizeVideo(p1, "clip-1-welcome", true);

  // 2. Home / (Live Crowd + Categories + Lookbook strip)
  const p2 = await context.newPage();
  await p2.goto(`${BASE_URL}/`, { waitUntil: "networkidle" });
  await waitImagesLoaded(p2);
  await p2.waitForTimeout(800);
  await smoothScroll(p2, 420, 12, 55);
  const beardCat = p2.locator('button:has-text("Hair & Beard")').first();
  if (await beardCat.isVisible().catch(() => false)) {
    await beardCat.click();
    await p2.waitForTimeout(550);
  }
  await smoothScroll(p2, 520, 12, 55);
  await p2.waitForTimeout(750);
  await finalizeVideo(p2, "clip-2-home", true);

  // 3. /styles ("Show to Barber" modal)
  const p3 = await context.newPage();
  await p3.goto(`${BASE_URL}/styles`, { waitUntil: "networkidle" });
  await waitImagesLoaded(p3);
  await p3.waitForTimeout(600);
  const beardTab = p3.locator('button:has-text("Beard Designs")');
  await beardTab.click();
  await p3.waitForTimeout(550);
  const haircutTab = p3.locator('button:has-text("Haircut Designs")');
  await haircutTab.click();
  await p3.waitForTimeout(550);
  const firstStyleCard = p3.locator('main button:has(h2)').first();
  await firstStyleCard.click();
  await p3.waitForTimeout(1900);
  await finalizeVideo(p3, "clip-3-styles", true);

  // 4. /book/spec-1 (7 AM - 9 PM IST slots + Upsell drawer)
  const p4 = await context.newPage();
  await p4.goto(`${BASE_URL}/book/spec-1`, { waitUntil: "networkidle" });
  await waitImagesLoaded(p4);
  await p4.waitForTimeout(600);
  await smoothScroll(p4, 240, 8, 45);

  // Pick tomorrow so Morning, Afternoon & Evening slots are all selectable
  const tomorrowBtn = p4.locator('div.grid.grid-cols-7 button:not([disabled])').nth(1);
  if (await tomorrowBtn.isVisible().catch(() => false)) {
    await tomorrowBtn.click();
    await p4.waitForTimeout(400);
  }
  await p4.locator('button:has-text("Morning 7–12")').click();
  await p4.waitForTimeout(500);
  await p4.locator('button:has-text("Afternoon 12–5")').click();
  await p4.waitForTimeout(500);
  await p4.locator('button:has-text("Evening 5–9")').click();
  await p4.waitForTimeout(500);

  const slotBtn = p4.locator('button:has-text("06:30 PM")');
  if (await slotBtn.isEnabled().catch(() => false)) {
    await slotBtn.click();
    await p4.waitForTimeout(450);
  }
  const bookNowBtn = p4.locator('button:has-text("Book Now")');
  if (await bookNowBtn.isEnabled().catch(() => false)) {
    await bookNowBtn.click();
    await p4.waitForTimeout(1000);
  }
  await finalizeVideo(p4, "clip-4-book", true);

  await context.close();
}

async function recordDesktopAdminClips(browser: Browser) {
  const desktopViewport = { width: 1280, height: 800 };

  // Authenticate silently in a temporary page first so clip-5 starts cleanly on /admin
  const authContext = await browser.newContext({ viewport: desktopViewport });
  const authPage = await authContext.newPage();
  await authPage.goto(`${BASE_URL}/admin-login`, { waitUntil: "networkidle" });
  await authPage.locator('input[type="email"]').fill("admin@jaiunisex.com");
  await authPage.locator('input[type="password"]').fill("Admin@123");
  await authPage.locator('button[type="submit"]').click();
  await authPage.waitForURL((url) => url.pathname === "/admin", { timeout: 15000 });
  const storageState = await authContext.storageState();
  await authContext.close();

  const recContext = await browser.newContext({
    viewport: desktopViewport,
    storageState,
    recordVideo: {
      dir: RAW_DIR,
      size: desktopViewport,
    },
  });

  // 5. /admin Overview (KPIs + Monthly Revenue Recharts)
  const p5 = await recContext.newPage();
  await p5.goto(`${BASE_URL}/admin`, { waitUntil: "networkidle" });
  await p5.waitForSelector("h1:has-text('Overview')", { timeout: 15000 });
  await p5.waitForTimeout(1400);
  await smoothScroll(p5, 420, 14, 65);
  const toggle12m = p5.locator('button:has-text("12 Months")');
  if (await toggle12m.isVisible().catch(() => false)) {
    await toggle12m.click();
    await p5.waitForTimeout(900);
  }
  const onlineOfflineBtn = p5.locator('button:has-text("Online vs Offline")');
  if (await onlineOfflineBtn.isVisible().catch(() => false)) {
    await onlineOfflineBtn.click();
    await p5.waitForTimeout(1200);
  }
  await finalizeVideo(p5, "clip-5-admin-overview");

  // 6. POS 2-tap Haircut ₹60 -> Save UPI -> Branded Invoice
  const p6 = await recContext.newPage();
  await p6.goto(`${BASE_URL}/admin`, { waitUntil: "networkidle" });
  await p6.waitForSelector("button:has-text('POS & Cash Box')", { timeout: 15000 });
  await p6.locator('button:has-text("POS & Cash Box")').click();
  await p6.waitForTimeout(800);
  await p6.locator('button:has-text("Haircut")').first().click();
  await p6.waitForTimeout(550);
  await p6.locator('button:has-text("Save UPI")').click();
  await p6.waitForSelector('a:has-text("Invoice")', { timeout: 10000 });
  await p6.waitForTimeout(850);

  const invoiceHref = await p6.locator('a:has-text("Invoice")').getAttribute("href");
  if (!invoiceHref) throw new Error("Missing Invoice link after POS checkout");
  await p6.goto(`${BASE_URL}${invoiceHref}`, { waitUntil: "networkidle" });
  await p6.waitForTimeout(1000);
  const thermalBtn = p6.locator('button:has-text("80mm Thermal")');
  if (await thermalBtn.isVisible().catch(() => false)) {
    await thermalBtn.click();
    await p6.waitForTimeout(850);
    await p6.locator('button:has-text("A4 PDF")').click();
    await p6.waitForTimeout(900);
  }
  await finalizeVideo(p6, "clip-6-pos-invoice");

  await recContext.close();
}

async function main() {
  console.log(`Recording real app flows from ${BASE_URL}...`);
  const browser = await launchBrowser();
  try {
    await recordMobileClips(browser);
    await recordDesktopAdminClips(browser);
  } finally {
    await browser.close();
  }
  console.log("All 6 HD clips captured cleanly into promo-video/public/clips/");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
