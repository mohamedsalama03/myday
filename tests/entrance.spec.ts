import { expect, test, type Page } from "@playwright/test";
import { sign } from "./signature";

// Hold the actual Next.js bundles so the server-rendered entrance can be
// inspected before hydration. The production page needs no test-only delay.
async function inspectEntrance(page: Page, inspect: () => Promise<void>) {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => {
    // WebKit reports Chromium's keyboard viewport hint as a parser diagnostic.
    if (message.text() === 'Viewport argument key "interactive-widget" not recognized and ignored.') return;
    if (message.type() === "error") errors.push(message.text());
  });

  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  await page.route(/\/_next\/static\/.*\.js(?:\?|$)/, async route => {
    await gate;
    await route.continue();
  });

  const loader = page.locator(".brand-loader");
  try {
    await page.goto("/", { waitUntil: "commit" });
    await expect(loader).toBeVisible();
    await expect(loader).toHaveRole("status");
    await expect(loader).toHaveCSS("background-color", "rgb(255, 255, 255)");
    await inspect();
  } finally {
    release();
  }

  await expect(loader).toBeHidden();
  const logo = page.locator(".hall-logo");
  await expect(logo).toBeVisible();
  await expect(logo).toHaveCSS("opacity", "1");
  await expect.poll(() => logo.evaluate(el => el.getBoundingClientRect().width))
    .toBeLessThanOrEqual(108);
  await expect(page.getByRole("textbox", { name: /اسم العروس/ })).toBeEditable();
  expect(errors).toEqual([]);
}

async function expectCenteredLogo(page: Page, min: number, max: number) {
  const mark = page.locator(".brand-loader .brand-mark");
  await expect(mark).toHaveCSS("opacity", "1");
  await expect.poll(() => mark.evaluate(el => {
    const rect = el.getBoundingClientRect();
    return Math.max(
      Math.abs(rect.x + rect.width / 2 - document.documentElement.clientWidth / 2),
      Math.abs(rect.y + rect.height / 2 - window.innerHeight / 2),
    );
  })).toBeLessThanOrEqual(1);
  const box = (await mark.boundingBox())!;
  expect(box.width).toBeGreaterThanOrEqual(min);
  expect(box.width).toBeLessThanOrEqual(max);
  expect(box.width / box.height).toBeCloseTo(557 / 632, 2);
  return box;
}

const hasLoop = (page: Page) => page.locator(".brand-rule").evaluate(el =>
  el.getAnimations({ subtree: true }).some(animation =>
    animation.effect?.getTiming().iterations === Infinity && animation.playState === "running",
  ),
);

test("the centered entrance hands off to the wizard once, through preview and back", async ({ page }) => {
  await inspectEntrance(page, async () => {
    const mobile = page.viewportSize()!.width < 600;
    const mark = await expectCenteredLogo(page, mobile ? 140 : 180, mobile ? 160 : 210);
    const rule = page.locator(".brand-rule");
    await expect(rule).toBeVisible();
    await expect.poll(() => hasLoop(page)).toBe(true);
    const line = (await rule.boundingBox())!;
    expect(line.height).toBe(1);
    expect(line.width).toBeGreaterThanOrEqual(100);
    expect(line.width).toBeLessThanOrEqual(140);
    expect(Math.abs(line.x + line.width / 2 - mark.x - mark.width / 2)).toBeLessThan(1);
    expect(Math.abs(line.y - mark.y - mark.height - 32)).toBeLessThanOrEqual(4);
  });

  // A replay could finish before a visibility assertion. Record any new
  // logo animation after the original entrance has finished.
  await page.evaluate(() => {
    Object.assign(window, { entranceReplayed: false });
    document.addEventListener("animationstart", event => {
      if (event.target instanceof Element && event.target.matches(".brand-mark")) {
        Object.assign(window, { entranceReplayed: true });
      }
    });
  });
  const next = async (name: string) => {
    await page.getByRole("button", { name, exact: true }).click();
    await expect(page.locator(".entrance")).toHaveCount(0);
  };
  await page.locator('[name="brideName"]').fill("عروس للتجربة");
  await page.locator('input[type="tel"][name="phoneNumber"]').fill("0910000000");
  await page.locator('[name="weddingDate"]').fill("2031-04-26");
  await page.locator('[name="guestCount"]').fill("0");
  await page.locator('[name="childrenCount"]').fill("0");
  for (let step = 1; step <= 6; step++) {
    for (const question of await page.locator("fieldset:has(input[type=radio]:required)").all()) {
      await question.getByText("لا", { exact: true }).click();
    }
    await next(step === 6 ? "مراجعة التفاصيل" : "التالي");
    await expect(page.getByRole("navigation").getByRole("listitem").nth(step))
      .toHaveAttribute("aria-current", "step");
  }
  await sign(page);
  await next("معاينة الإرسال");
  await next("العودة للمراجعة");
  await expect(page.getByRole("heading", { name: "مراجعة تفاصيل الحفل" })).toBeVisible();
  await next("السابق");
  await next("مراجعة التفاصيل");
  await expect(page.getByRole("heading", { name: "مراجعة تفاصيل الحفل" })).toBeVisible();
  expect(await page.evaluate(() => Reflect.get(window, "entranceReplayed"))).toBe(false);
});

test("reduced motion keeps the tablet logo centered without a looping indicator", async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await inspectEntrance(page, async () => {
    await expectCenteredLogo(page, 165, 185);
    expect(await hasLoop(page)).toBe(false);
  });
});

test("a fast open and a warm reload each play one complete entrance", async ({ page }) => {
  // Observe the page's own animation events from the first frame. Nothing
  // in this test delays the network, pauses motion or changes the CSS.
  await page.addInitScript(() => {
    const events: string[] = [];
    Object.assign(window, { entranceEvents: events });
    document.addEventListener("animationend", event => {
      if (!(event.target instanceof Element)) return;
      if (event.target.matches(".brand-mark")) events.push("logo");
      if (event.target.matches(".brand-message")) events.push("caption");
      if (event.animationName === "draw-rule") events.push("line");
    });
    document.addEventListener("animationstart", event => {
      if (event.animationName === "lift-veil") events.push("handoff");
    });
  });

  for (const visit of ["open", "reload"]) {
    if (visit === "open") await page.goto("/");
    else await page.reload();
    await expect(page.locator(".entrance")).toHaveCount(0);
    const events = await page.evaluate(() => Reflect.get(window, "entranceEvents"));
    expect(events, visit).toEqual(["logo", "caption", "line", "handoff"]);
    await expect(page.getByRole("textbox", { name: /اسم العروس/ })).toBeEditable();
  }
});

test("the loader gives way to a working reload action without JavaScript", async ({ page }) => {
  await page.route(/\/_next\/static\/.*\.js(?:\?|$)/, route => route.abort());
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const loader = page.locator(".brand-loader");
  await expect(loader).toBeVisible();
  const reload = page.getByRole("button", { name: "إعادة تحميل الصفحة" });
  // Wait for the styled fallback, not the unstyled button before CSS arrives.
  await expect(reload).toBeHidden();
  await expect(loader).toBeHidden({ timeout: 16_000 });
  await expect(reload).toBeVisible();
  await page.unrouteAll();
  await reload.click();
  await expect(page.getByRole("textbox", { name: /اسم العروس/ })).toBeEditable();
});
