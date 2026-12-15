// Run against npm run dev or a served static build.
const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");
const { languageIds, pathFor } = require("../src/_data/site");
const tools = require("../src/_data/tools.json");
const origin = new URL(process.env.HOMEPAGE_TEST_URL || "http://localhost:5500").origin;

async function checkHomepage(page, lang) {
  await page.goto(origin + pathFor(lang));
  const search = page.locator("#tool-search");
  const cards = page.locator(".tool-card:visible");
  const status = page.locator("#search-status");
  const total = Object.keys(tools).length;
  assert.equal(await cards.count(), total);
  assert.ok((await page.locator(".hero-subtitle").textContent()).includes(String(total)));
  assert.equal(await status.textContent(), "");

  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, lang);
    const first = await cards.first().boundingBox();
    const second = await cards.nth(1).boundingBox();
    assert.ok(width === 1440 ? first.y === second.y : second.y >= first.y + first.height);
  }

  await page.keyboard.press("/");
  assert.ok(await search.evaluate(input => input === document.activeElement));
  const top = (await search.boundingBox()).y;
  await search.fill("json");
  assert.equal((await search.boundingBox()).y, top);
  assert.ok((await status.textContent()).includes(String(await cards.count())));
  const formatters = page.locator("#formatter-minifier");
  const matches = await formatters.locator(".tool-card:visible").count();
  assert.ok(matches > 0);
  assert.equal(await formatters.locator(".category-total").textContent(), String(matches));
  await search.press("Escape");
  assert.equal(await cards.count(), total);

  await page.locator('[data-filter="image-utilities"]').click();
  assert.equal(await page.locator(".category-section:visible").count(), 1);
  await search.fill("no-such-tool-xyz");
  assert.ok(await page.locator("#search-empty").isVisible());
  await page.locator(".reset-search").click();
  assert.equal(await cards.count(), total);
  assert.equal(await status.textContent(), "");
  console.log(lang + " homepage checks passed.");
}

(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const page = await browser.newPage();
    await page.route("**/*", route =>
      new URL(route.request().url()).origin === origin ? route.continue() : route.abort()
    );
    for (const lang of languageIds) await checkHomepage(page, lang);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
