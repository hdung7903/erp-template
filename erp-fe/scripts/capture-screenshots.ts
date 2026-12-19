/**
 * Portfolio visuals generator (NOT part of CI). Captures the PNGs listed in docs/screenshots/README.md
 * and records a short tour video (docs/screenshots/demo.gif when ffmpeg is available).
 *
 * Requires a running stack seeded with demo data (APP_DEMO_ENABLED=true, APP_DEMO_LOCKDOWN=true) and a
 * frontend built against that API. See docs/screenshots/README.md.
 *
 *   E2E_BASE_URL=http://localhost:3000 npx tsx scripts/capture-screenshots.ts [--no-gif]
 */
import { chromium, type BrowserContext, type Page } from '@playwright/test';
import sharp from 'sharp';
import { execFileSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';

const BASE = process.env.E2E_BASE_URL ?? 'http://localhost:3000';
const OUT = path.resolve(__dirname, '../../docs/screenshots');
const MAX_BYTES = 380 * 1024;
const PROJECT = 'HDW';
const SKIP_GIF = process.argv.includes('--no-gif');

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function settle(page: Page, extra = 1200) {
  await page.waitForLoadState('networkidle', { timeout: 6_000 }).catch(() => undefined); // the realtime socket keeps the network busy
  await sleep(extra);
}

async function quickLogin(page: Page, label: RegExp) {
  await page.goto('/auth/login');
  const btn = page.getByRole('button', { name: label });
  await btn.waitFor();
  await btn.click();
  await page.waitForURL((u) => !/auth\/login/.test(u.pathname), { timeout: 30_000 });
  await settle(page);
}

/** Write PNG, shrinking (palette quantisation, then lower colours) until it fits the size budget. */
async function savePng(buf: Buffer, name: string) {
  const file = path.join(OUT, name);
  let out = await sharp(buf).png({ compressionLevel: 9, palette: true, quality: 90, effort: 10 }).toBuffer();
  for (const q of [80, 65, 50]) {
    if (out.length <= MAX_BYTES) break;
    out = await sharp(buf).png({ compressionLevel: 9, palette: true, quality: q, colours: 128, effort: 10 }).toBuffer();
  }
  fs.writeFileSync(file, out);
  console.log(`  ${name}  ${(out.length / 1024).toFixed(0)} KB`);
  if (out.length > MAX_BYTES) throw new Error(`${name} exceeds ${MAX_BYTES} bytes`);
}

async function shot(page: Page, url: string, name: string, opts: { extra?: number; prep?: (p: Page) => Promise<void> } = {}) {
  await page.goto(url);
  await settle(page, opts.extra);
  if (opts.prep) await opts.prep(page);
  await savePng(await page.screenshot(), name);
}

async function desktopShots(ctx: BrowserContext) {
  const page = await ctx.newPage();
  await shot(page, '/auth/login', 'login.png', { extra: 800 }); // logged out: quick-login panel visible
  await quickLogin(page, /project manager/i);

  await shot(page, '/dashboard', 'dashboard.png', { extra: 2000 });
  await shot(page, `/projects/${PROJECT}/board`, 'board.png', { extra: 2000 });
  await shot(page, `/projects/${PROJECT}/backlog`, 'backlog.png', { extra: 2000 });
  await shot(page, `/projects/${PROJECT}/reports`, 'reports.png', { extra: 3000 });
  await shot(page, '/timesheet', 'timesheet.png', { extra: 2000 });
  await shot(page, '/resources', 'resources.png', { extra: 2500 });
  await shot(page, '/billing', 'billing.png', { extra: 2500 });
  await shot(page, `/projects/${PROJECT}/releases`, 'releases.png', { extra: 2000 });

  // issue detail: open the first card on the board
  await shot(page, `/projects/${PROJECT}/board`, 'issue-detail.png', {
    extra: 1500,
    prep: async (p) => {
      await p.getByTestId('kanban-card').first().click();
      await p.getByRole('dialog').first().waitFor({ timeout: 10_000 }).catch(() => undefined);
      await sleep(1500);
    },
  });

  const anon = await ctx.browser()!.newContext({ viewport: { width: 1440, height: 900 }, baseURL: BASE });
  const sp = await anon.newPage();
  await shot(sp, '/status', 'status.png', { extra: 1500 });
  await anon.close();
}

async function mobileShot(browser: import('@playwright/test').Browser) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, baseURL: BASE });
  const page = await ctx.newPage();
  await quickLogin(page, /project manager/i);
  await shot(page, `/projects/${PROJECT}/board`, 'board-mobile.png', { extra: 2000 });
  await ctx.close();
}

async function tour(browser: import('@playwright/test').Browser) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'erp-tour-'));
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    baseURL: BASE,
    recordVideo: { dir, size: { width: 1280, height: 800 } },
  });
  const page = await ctx.newPage();
  await page.goto('/auth/login');
  await sleep(1500);
  await page.getByRole('button', { name: /project manager/i }).hover();
  await sleep(700);
  await page.getByRole('button', { name: /project manager/i }).click();
  await page.waitForURL((u) => !/auth\/login/.test(u.pathname), { timeout: 30_000 });
  await sleep(3500); // dashboard

  // sidebar navigation keeps the tour feeling like real clicking
  await page.goto(`/projects/${PROJECT}/board`);
  await sleep(2500);
  const card = page.getByTestId('kanban-column-TODO').getByTestId('kanban-card').first();
  let todoTitles: string[] = [];
  const titleOf = (t: string) => (t.split('\n').find((l) => l.length > 15) ?? '').trim();
  if (await card.count()) {
    const movedTitle = titleOf(await card.innerText());
    todoTitles = (await page.getByTestId('kanban-column-TODO').getByTestId('kanban-card').allInnerTexts()).map(titleOf);
    // pin the card by title: the list can re-order while the page settles
    const pinned = page.getByTestId('kanban-column-TODO').getByTestId('kanban-card').filter({ hasText: movedTitle });
    await pinned.hover();
    await sleep(600);
    await pinned.dragTo(page.getByTestId('kanban-column-IN_PROGRESS'), { steps: 20 }).catch(() => undefined);
    await sleep(2500);
  }
  await page.goto(`/projects/${PROJECT}/reports`);
  await sleep(3500);
  await page.goto('/billing');
  await sleep(3500);
  await page.mouse.wheel(0, 400);
  await sleep(2500);

  const video = page.video()!;
  await ctx.close();
  const src = await video.path();

  // put the dragged card back (outside the recording) so reruns see the same seeded board
  if (todoTitles.length) {
    const fix = await browser.newContext({ viewport: { width: 1440, height: 900 }, baseURL: BASE });
    const fp = await fix.newPage();
    await quickLogin(fp, /project manager/i);
    await fp.goto(`/projects/${PROJECT}/board`);
    await fp.getByTestId('kanban-card').first().waitFor({ timeout: 15_000 });
    await sleep(2000);
    for (const title of todoTitles) {
      const back = fp.getByTestId('kanban-column-IN_PROGRESS').getByTestId('kanban-card').filter({ hasText: title });
      if (await back.count()) {
        await back.first().dragTo(fp.getByTestId('kanban-column-TODO'), { steps: 20 });
        await sleep(1500);
      }
    }
    await fix.close();
  }

  if (SKIP_GIF) {
    fs.copyFileSync(src, path.join(OUT, 'demo.webm'));
    return;
  }
  const gif = path.join(OUT, 'demo.gif');
  // two-pass palette GIF; shrink fps/width until under 8 MB
  for (const [fps, width] of [[10, 800], [8, 720], [6, 640]] as const) {
    const filter = `fps=${fps},scale=${width}:-1:flags=lanczos`;
    const pal = path.join(dir, 'palette.png');
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', src, '-vf', `${filter},palettegen=max_colors=96:stats_mode=diff`, pal]);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', src, '-i', pal, '-lavfi', `${filter}[x];[x][1:v]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle`, '-loop', '0', gif]);
    const size = fs.statSync(gif).size;
    console.log(`  demo.gif ${width}px@${fps}fps ${(size / 1024 / 1024).toFixed(2)} MB`);
    if (size < 8 * 1024 * 1024) break;
  }
  fs.rmSync(dir, { recursive: true, force: true });
}

async function main() {
  if (process.env.TOUR_ONLY) {
    const b = await chromium.launch();
    await tour(b);
    await b.close();
    return;
  }
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, baseURL: BASE });
  console.log('Desktop screenshots');
  await desktopShots(ctx);
  await ctx.close();
  console.log('Mobile screenshot');
  await mobileShot(browser);
  console.log('Tour');
  await tour(browser);
  await browser.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
