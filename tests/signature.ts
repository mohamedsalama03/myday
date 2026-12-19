import type { Page } from "@playwright/test";

// Center the canvas above the sticky footer before calculating pointer coordinates.
export async function sign(page: Page, stroke: "mark" | "underline" | "touch" = "mark") {
  const pad = page.locator("canvas#signature");
  await pad.scrollIntoViewIfNeeded();
  await pad.evaluate(el => el.scrollIntoView({ block: "center", behavior: "instant" }));
  const { x, y, width, height } = (await pad.boundingBox())!;
  const points = stroke === "underline"
    ? [[.75, .8], [.25, .8]]
    : [[.78, .5], [.6, .28], [.46, .65], [.22, .38]];
  const [start, ...rest] = points.map(([u, v]) => ({ x: x + u * width, y: y + v * height }));
  if (stroke === "touch") {
    // Playwright's touchscreen API supports taps. Chromium also accepts real drags.
    const session = await page.context().newCDPSession(page);
    try {
      await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [start] });
      for (const point of rest) {
        await session.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [point] });
      }
      await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    } finally {
      await session.detach();
    }
    return;
  }
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  for (const point of rest) await page.mouse.move(point.x, point.y);
  await page.mouse.up();
}

export const signatureImage = (page: Page) =>
  page.locator("canvas#signature").evaluate((pad: HTMLCanvasElement) => pad.toDataURL());
