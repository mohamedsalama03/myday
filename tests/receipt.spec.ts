import { expect, test, type Page, type Request } from "@playwright/test";
import { sign } from "./signature";

const fields = {
  bandName: "فرقة Yasmeen",
  brideName: "عروس للتجربة",
  phoneNumber: "0910000000",
  weddingDate: "2031-04-26",
  guestCount: 185,
  photographyCompany: "استوديو تجريبي",
  promo: "مقطع قصير قبل الدخول",
  dinnerCompany: "مطبخ تجريبي",
  childrenCount: 2,
  juiceCompany: "مذاق الفواكه",
  sweets: "حلويات باللوز",
  cake: "كعكة بالفانيلا",
  chocolateDetails: "شوكولاتة داكنة",
  stylistName: "مزيّنة للتجربة",
  dressCompany: "دار الفيلو",
  bouquetCompany: "حديقة الورد",
  brideNotes: "إضاءة هادئة\nوزهور بيضاء",
  generalNotes: "تقديم القهوة عند الوصول",
};

const drafts = {
  artistName: "فنّان تجريبي",
  mensMajlisDetails: "صفّان من المقاعد\nوطاولة جانبية",
  dinnerSupervisorName: "مشرفة تجريبية",
  hospitalityDetails: "ضيافة عند المدخل",
  decorDetails: "ستائر بلون العاج",
};

const allYes = {
  hasArtist: true,
  preventPhotography: true,
  useMensMajlis: true,
  hasDinnerSupervisor: true,
  useBridalSuite: true,
  wantsHospitality: true,
  wantsCustomDecor: true,
  isPrivate: true,
};

const allNo = {
  hasArtist: false,
  preventPhotography: false,
  useMensMajlis: false,
  hasDinnerSupervisor: false,
  useBridalSuite: false,
  wantsHospitality: false,
  wantsCustomDecor: false,
  isPrivate: false,
};

const services = { chocolateService: "entrance", dressType: "custom" };

const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });

const signaturePad = (page: Page) => page.locator("canvas#signature");

const signaturePng = (page: Page) =>
  signaturePad(page).evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL("image/png"));

async function signAndCapture(page: Page) {
  const blank = await signaturePng(page);
  await sign(page);
  const signature = await signaturePng(page);
  expect(signature).toMatch(/^data:image\/png;base64,iVBORw0KGgo/);
  expect(signature).not.toBe(blank);
  return signature;
}

async function expectSignatureRequired(page: Page) {
  await button(page, "إرسال التفاصيل").click();
  await expect(page.locator("#signature-error")).toBeVisible();
  await expect(signaturePad(page)).toBeFocused();
}

async function choose(page: Page, name: keyof typeof allYes, value: boolean) {
  const group = page.locator("fieldset:has(input[type=radio]:required)")
    .filter({ has: page.locator(`input[name="${name}"]`) });
  const label = value ? "نعم" : "لا";
  await group.getByText(label, { exact: true }).click();
  await expect(group.getByRole("radio", { name: label, exact: true })).toBeChecked();
}

async function reviewDetails(page: Page, answers: typeof allYes, choices = services) {
  const fill = (key: keyof typeof fields) =>
    page.locator(`[name="${key}"]`).fill(String(fields[key]));
  const option = (key: keyof typeof services) =>
    page.locator(`label:has(input[name="${key}"][value="${choices[key]}"])`).click();
  // Type every conditional answer before hiding any of them. This catches
  // stale data leaking into review or JSON after a change of mind.
  async function withDraft(name: keyof typeof allYes, detail: keyof typeof drafts) {
    await choose(page, name, true);
    await page.locator(`[name="${detail}"]`).fill(drafts[detail]);
    if (!answers[name]) await choose(page, name, false);
  }

  await page.goto("/");
  await expect(page.locator(".entrance")).toHaveCount(0);
  await fill("brideName");
  const phone = page.locator('input[type="tel"][name="phoneNumber"]');
  await phone.fill("٠٩١٠٠٠٠٠٠٠");
  await expect(phone).toHaveValue(fields.phoneNumber);
  await fill("weddingDate");
  await fill("guestCount");
  await fill("childrenCount");
  await expect(page.locator('[name="childrenNames"]')).toHaveCount(0);
  await expect(page.getByText("أسماء الأطفال")).toHaveCount(0);
  await button(page, "التالي").click();

  await withDraft("useMensMajlis", "mensMajlisDetails");
  await choose(page, "useBridalSuite", answers.useBridalSuite);
  await choose(page, "preventPhotography", answers.preventPhotography);
  await button(page, "التالي").click();

  await fill("dinnerCompany");
  await withDraft("hasDinnerSupervisor", "dinnerSupervisorName");
  await withDraft("wantsHospitality", "hospitalityDetails");
  await fill("juiceCompany");
  await fill("sweets");
  await fill("cake");
  await fill("chocolateDetails");
  await option("chocolateService");
  await button(page, "التالي").click();

  // The professional photographer stays available even with منع التصوير.
  await fill("photographyCompany");
  await fill("promo");
  await fill("bandName");
  await withDraft("hasArtist", "artistName");
  await button(page, "التالي").click();

  await fill("stylistName");
  await choose(page, "isPrivate", answers.isPrivate);
  await fill("dressCompany");
  await option("dressType");
  await fill("bouquetCompany");
  await button(page, "التالي").click();

  await withDraft("wantsCustomDecor", "decorDetails");
  await fill("brideNotes");
  await fill("generalNotes");
  await button(page, "مراجعة التفاصيل").click();
  await expect(button(page, "إرسال التفاصيل")).toBeVisible();
  await expect(button(page, "معاينة الإرسال")).toHaveCount(0);
  await expect(page.locator('[data-field="phoneNumber"] dd')).toHaveText(fields.phoneNumber);
  await expect(page.locator('[data-field="childrenCount"] dd')).toHaveText(String(fields.childrenCount));
  await expect(page.locator('[data-field="childrenNames"]')).toHaveCount(0);
}

async function expectRetry(page: Page) {
  await expect(page.getByText("تعذّر إرسال التفاصيل. حاولي مرة أخرى.")).toBeVisible();
  await expect(page.getByText("وصلتنا تفاصيل حفل زفافكِ")).toHaveCount(0);
  await expect(button(page, "إعادة المحاولة")).toBeEnabled();
  for (const value of [fields.bandName, fields.brideNotes, fields.generalNotes]) {
    await expect(page.getByText(value, { exact: true })).toBeVisible();
  }
}

test("all yes, one pending request at a time, then a retry with every answer intact", async ({ page }) => {
  const requests: Request[] = [];
  let release!: () => void;
  const pending = new Promise<void>((resolve) => { release = resolve; });
  await page.route("**/api/wedding-details*", async (route) => {
    requests.push(route.request());
    if (requests.length === 1) {
      await pending;
      await route.fulfill({ status: 503, json: { received: false } });
    } else {
      await route.fulfill({ status: 201, json: { received: true } });
    }
  });

  await reviewDetails(page, allYes);
  for (const value of Object.values(drafts)) {
    await expect(page.getByText(value, { exact: true })).toBeVisible();
  }
  const signature = await signAndCapture(page);
  expect(requests).toHaveLength(0);
  try {
    await button(page, "إرسال التفاصيل").click();
    const sending = button(page, "جارٍ الإرسال…");
    await expect(sending).toBeDisabled();
    await expect(sending.locator(".brand-rule")).toBeVisible();
    await expect(page.locator(".brand-loader")).toHaveCount(0);
    const clear = button(page, "مسح التوقيع");
    await expect(clear).toBeDisabled();
    await clear.click({ force: true });
    await sign(page, "underline");
    expect(await signaturePng(page)).toBe(signature);
    await sending.click({ force: true });
    await page.keyboard.press("Enter");
    await expect.poll(() => requests.length).toBe(1);
    await expect(page.getByText("وصلتنا تفاصيل حفل زفافكِ")).toHaveCount(0);
  } finally {
    release();
  }
  await expectRetry(page);
  expect(await signaturePng(page)).toBe(signature);
  await button(page, "إعادة المحاولة").click();
  await expect(page.getByText("وصلتنا تفاصيل حفل زفافكِ")).toBeVisible();
  await expect(page.getByText("شكرًا لكِ، نتمنّى لكِ يومًا جميلًا.")).toBeVisible();
  await expect(page.getByRole("img")).toBeVisible();
  await expect(page).toHaveURL("/");
  expect(requests).toHaveLength(2);
  for (const request of requests) {
    expect(request.method()).toBe("POST");
    expect(request.url()).toBe(new URL("/api/wedding-details", page.url()).href);
    expect(request.headers()["content-type"]).toContain("application/json");
    const payload = request.postDataJSON();
    expect(Object.keys(payload)).toHaveLength(34);
    expect(payload.phoneNumber).toBe(fields.phoneNumber);
    expect(payload).not.toHaveProperty("childrenNames");
    expect(payload).toStrictEqual({ ...fields, ...drafts, ...allYes, ...services, signature });
  }
});

test("mixed answers submit only applicable details and a 200 without receipt keeps review open", async ({ page }) => {
  const mixed = { ...allNo, useMensMajlis: true, wantsHospitality: true, isPrivate: true };
  const choices = { chocolateService: "distribution", dressType: "rental" };
  let payload: unknown;
  await page.route("**/api/wedding-details*", async route => {
    payload = route.request().postDataJSON();
    await route.fulfill({ status: 200, json: { received: false } });
  });
  await reviewDetails(page, mixed, choices);
  await expectSignatureRequired(page);
  expect(payload).toBeUndefined();
  const signature = await signAndCapture(page);
  await button(page, "إرسال التفاصيل").click();
  await expectRetry(page);
  expect(payload).toStrictEqual({
    ...fields, ...mixed, ...choices, signature,
    mensMajlisDetails: drafts.mensMajlisDetails,
    hospitalityDetails: drafts.hospitalityDetails,
  });
});

test("editing the last yes to no removes every hidden draft from review and submission", async ({ page }) => {
  let payload: unknown;
  await page.route("**/api/wedding-details*", async route => {
    payload = route.request().postDataJSON();
    await route.fulfill({ status: 200, json: { received: true } });
  });
  await reviewDetails(page, { ...allNo, hasArtist: true });
  await expect(page.getByText(drafts.artistName, { exact: true })).toBeVisible();
  await sign(page, "underline");
  await button(page, "تعديل التصوير والبرنامج الفني").click();
  await choose(page, "hasArtist", false);
  await button(page, "حفظ التعديل والعودة للمراجعة").click();
  await expect(page.getByText("لا", { exact: true })).toHaveCount(8);
  for (const value of Object.values(drafts)) {
    await expect(page.getByText(value, { exact: true })).toHaveCount(0);
  }
  await expectSignatureRequired(page);
  expect(payload).toBeUndefined();
  const signature = await signAndCapture(page);
  await button(page, "إرسال التفاصيل").click();
  await expect(page.getByText("وصلتنا تفاصيل حفل زفافكِ")).toBeVisible();
  expect(payload).toStrictEqual({ ...fields, ...allNo, ...services, signature });
});

test("editing a phone requires a value and preserves the international prefix in JSON", async ({ page }) => {
  let payload: unknown;
  await page.route("**/api/wedding-details*", async route => {
    payload = route.request().postDataJSON();
    await route.fulfill({ status: 200, json: { received: true } });
  });
  await reviewDetails(page, allNo);
  await button(page, "تعديل البيانات الأساسية").click();
  const phone = page.locator('input[type="tel"][name="phoneNumber"]');
  await expect(phone).toHaveValue(fields.phoneNumber);
  await phone.fill("");
  await button(page, "حفظ التعديل والعودة للمراجعة").click();
  await expect(phone).toBeFocused();
  await expect(phone).toHaveAttribute("aria-invalid", "true");
  expect(payload).toBeUndefined();
  const international = "+218910000000";
  await phone.fill("+٢١٨٩١٠٠٠٠٠٠٠");
  await button(page, "حفظ التعديل والعودة للمراجعة").click();
  await expect(page.locator('[data-field="phoneNumber"] dd')).toHaveText(international);
  const signature = await signAndCapture(page);
  await button(page, "إرسال التفاصيل").click();
  await expect(page.getByText("وصلتنا تفاصيل حفل زفافكِ")).toBeVisible();
  expect(payload).toStrictEqual({ ...fields, ...allNo, ...services, phoneNumber: international, signature });
});

for (const count of [1, 0]) {
  test(`editing the child count to ${count} changes only the count in review and JSON`, async ({ page }) => {
    let payload: unknown;
    await page.route("**/api/wedding-details*", async route => {
      payload = route.request().postDataJSON();
      await route.fulfill({ status: 200, json: { received: true } });
    });
    await reviewDetails(page, allNo);
    await button(page, "تعديل البيانات الأساسية").click();
    const children = page.locator('input[name="childrenCount"]');
    await children.fill("");
    await button(page, "حفظ التعديل والعودة للمراجعة").click();
    await expect(children).toBeFocused();
    await expect(children).toHaveAttribute("aria-invalid", "true");
    expect(payload).toBeUndefined();
    await children.fill(count ? "١" : "٠");
    await expect(page.locator('[name="childrenNames"]')).toHaveCount(0);
    await button(page, "حفظ التعديل والعودة للمراجعة").click();
    await expect(button(page, "إرسال التفاصيل")).toBeVisible();
    await expect(page.locator('[data-field="childrenCount"] dd')).toHaveText(String(count));
    await expect(page.getByText("أسماء الأطفال")).toHaveCount(0);
    const signature = await signAndCapture(page);
    await button(page, "إرسال التفاصيل").click();
    await expect(page.getByText("وصلتنا تفاصيل حفل زفافكِ")).toBeVisible();
    expect(payload).not.toHaveProperty("childrenNames");
    expect(payload).toStrictEqual({ ...fields, ...allNo, ...services, childrenCount: count, signature });
  });
}
