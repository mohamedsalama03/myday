import { expect, test, type Page } from "@playwright/test";
import { sign, signatureImage } from "./signature";

const artist = "هل يوجد فنان في الحفل؟";
const majlis = "هل ترغبين في استخدام مجلس الرجال؟";
const suite = "هل ترغبين في استعمال سويت العرسان؟";
const restrictions = "هل ترغبين في منع التصوير؟";
const supervisor = "هل لديكِ مشرفة عشاء؟";
const hospitality = "هل ترغبين في خدمة الضيافة؟";
const booking = "هل حجزكِ مع المزيّنة برايفت؟";
const decor = "هل ترغبين في إضافة ديكور معين؟";
const required = "اختاري نعم أو لا للمتابعة.";
const save = "حفظ التعديل والعودة للمراجعة";
const sections = [
  "البيانات الأساسية", "تجهيزات القاعة والخصوصية", "العشاء والضيافة",
  "التصوير والبرنامج الفني", "تجهيزات العروس", "الديكور والملاحظات",
];
const [basics, hall, dinner, music, outfit, notes] = sections;
const headings = [
  "لنبدأ بتفاصيل حفل زفافكِ", "ترتيبات القاعة", "العشاء والضيافة", "التصوير وفقرات الحفل",
  "تفاصيل إطلالتكِ", "لمساتكِ الأخيرة", "مراجعة تفاصيل الحفل",
];
const progress = ["الأساسية", "القاعة", "الضيافة", "فقرات الحفل", "العروس", "اللمسات", "المراجعة"];
const destinations = [2, 3, 4, 5, 6, 7] as const;
type Answer = "نعم" | "لا";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const group = (page: Page, name: string) => page.getByRole("group", { name, exact: true });
const radio = (page: Page, name: string, answer: Answer) =>
  group(page, name).getByRole("radio", { name: answer, exact: true });
const questions = (page: Page) => page.locator("fieldset:has(input[type=radio]:required)");
const stepTitle = (page: Page, step: number) =>
  page.getByRole("heading", { name: headings[step - 1], level: 2, exact: true });

async function choose(page: Page, name: string, answer: Answer) {
  await group(page, name).getByText(answer, { exact: true }).click();
  await expect(radio(page, name, answer)).toBeChecked();
}

// Leave any deliberate mixed answers intact. Optional pairs on the paper
// questionnaire are not yes/no questions and must not block navigation.
async function answerRemaining(page: Page, answer: Answer = "لا") {
  for (const question of await questions(page).all()) {
    if (!await question.locator(":checked").count()) {
      await question.getByText(answer, { exact: true }).click();
    }
  }
}

async function next(page: Page, to: typeof destinations[number]) {
  await button(page, to === 7 ? "مراجعة التفاصيل" : "التالي").click();
  await expect(stepTitle(page, to)).toBeFocused();
}

async function advance(page: Page, to: typeof destinations[number]) {
  if (to === 2) {
    const defaults = {
      brideName: "سارة", phoneNumber: "0910000000", weddingDate: "2028-06-18", guestCount: "150", childrenCount: "0",
    };
    for (const [name, value] of Object.entries(defaults)) {
      const input = page.locator("#" + name);
      if (await input.inputValue() === "") await input.fill(value);
    }
  }
  await answerRemaining(page);
  await next(page, to);
}

async function edit(page: Page, section: string) {
  await button(page, "تعديل " + section).click();
  await expect(stepTitle(page, sections.indexOf(section) + 1)).toBeFocused();
}

async function expectNoOverflow(page: Page) {
  await expect.poll(() =>
    page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth),
  ).toBe(true);
}

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  // The form becomes visible during the final translation of the header logo.
  // Measure controls and interact only after the sheet has settled.
  await expect(page.locator(".entrance")).toHaveCount(0);
  await expect(stepTitle(page, 1)).toBeVisible();
});

test("seven steps fit the target widths with equal right-to-left choices", async ({ page }) => {
  await expect(page.locator("html")).toHaveAttribute("lang", "ar");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.locator("input:focus")).toHaveCount(0);
  await expect(button(page, "السابق")).toHaveCount(0);
  await expect(page.getByRole("radio", { checked: true })).toHaveCount(0);
  const bride = page.getByRole("textbox", { name: /اسم العروس/ });
  await expect(bride).toHaveCSS("direction", "rtl");
  const nav = page.getByRole("navigation");
  await expect(nav.getByRole("listitem")).toHaveCount(7);
  const widths = [360, 390, 430, 768, 1366, 1440, 1920];

  for (const width of widths) {
    await page.setViewportSize({ width, height: width === 360 ? 740 : 844 });
    await expectNoOverflow(page);
    await expect(page.locator('[aria-current="step"]:visible')).toHaveCount(1);
    if (width < 768) {
      await expect(page.getByText("الخطوة 1 من 7", { exact: true })).toBeInViewport();
      await expect(bride).toBeInViewport();
      await expect(button(page, "التالي")).toBeInViewport();
      await expect.poll(() => page.evaluate(() => {
        const last = document.querySelector("#childrenCount")!.getBoundingClientRect();
        return last.bottom <= document.querySelector("footer")!.getBoundingClientRect().top;
      })).toBe(true);
    } else {
      await expect(nav.locator(".number")).toHaveText(["1", "2", "3", "4", "5", "6", "7"]);
      for (const label of progress) await expect(nav.getByText(label, { exact: true })).toBeVisible();
    }
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await advance(page, 2);
  for (const width of widths) {
    await page.setViewportSize({ width, height: width === 360 ? 740 : 844 });
    await expectNoOverflow(page);
    const choices = await group(page, majlis).locator("label").evaluateAll(options =>
      options.map(option => {
        const { x, width, height } = option.getBoundingClientRect();
        return { x, width, height, text: option.textContent?.trim() };
      }),
    );
    const yes = choices.find(option => option.text === "نعم")!;
    const no = choices.find(option => option.text === "لا")!;
    expect(yes.x).toBeGreaterThan(no.x);
    expect(Math.abs(yes.width - no.width)).toBeLessThan(1);
    expect(Math.min(yes.height, no.height)).toBeGreaterThanOrEqual(52);
  }
});

test("a smaller viewport leaves focused fields above the mobile actions", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  const name = page.getByRole("textbox", { name: /اسم العروس/ });
  await name.focus();
  await page.setViewportSize({ width: 360, height: 420 });
  const visible = () => page.evaluate(() => {
    const field = document.activeElement!.getBoundingClientRect();
    const actions = document.querySelector("footer")!.getBoundingClientRect();
    return field.top >= 0 && field.bottom <= actions.top;
  });
  await expect.poll(visible).toBe(true);
  await name.fill("Jasmine");
  await expect(name).toHaveCSS("direction", "ltr");
  await expect(questions(page).locator(":checked")).toHaveCount(0);
  await page.setViewportSize({ width: 360, height: 740 });

  for (const to of [2, 3, 4, 5, 6] as const) await advance(page, to);
  await expect(stepTitle(page, 6).locator("..")).toHaveCSS("animation-name", "none");
  for (const note of [/ملاحظات العروس/, /ملاحظات عامة/]) {
    const area = page.getByRole("textbox", { name: note });
    await expect(area).toHaveCSS("direction", "rtl");
    await area.focus();
    await page.setViewportSize({ width: 360, height: 420 });
    await expect.poll(visible).toBe(true);
    await page.setViewportSize({ width: 360, height: 740 });
  }
});

test("step validation focuses the first error and supports the keyboard", async ({ page }) => {
  const bride = page.locator("#brideName");
  const phone = page.getByRole("textbox", { name: "رقم الهاتف", exact: true });
  const date = page.locator("#weddingDate");
  const guests = page.locator('[name="guestCount"]');
  const children = page.locator('[name="childrenCount"]');
  await expect(phone).toHaveAttribute("type", "tel");
  for (const count of [guests, children]) await expect(count).toHaveAttribute("inputmode", "numeric");
  await button(page, "التالي").press("Enter");
  await expect(bride).toBeFocused();
  for (const [input, message] of [
    [bride, "أدخلي اسم العروس."],
    [phone, "أدخلي رقم الهاتف."],
    [date, "اختاري تاريخ الحفل."],
    [guests, "أدخلي عدد المعازيم."],
    [children, "أدخلي عدد الأطفال."],
  ] as const) {
    await expect(input).toHaveJSProperty("required", true);
    await expect(input).toHaveAttribute("aria-invalid", "true");
    await expect(input).toHaveAccessibleDescription(message);
  }
  await bride.fill("   ");
  await button(page, "التالي").press("Enter");
  await expect(bride).toBeFocused();
  await bride.fill("سارة");
  await button(page, "التالي").press("Enter");
  await expect(phone).toBeFocused();
  for (const invalid of ["091abc0000", "123"]) {
    await phone.fill(invalid);
    await button(page, "التالي").press("Enter");
    await expect(phone).toBeFocused();
    await expect(phone).toHaveAccessibleDescription("أدخلي رقم هاتف صحيحًا.");
  }
  await phone.fill("٠٩١٠٠٠٠٠٠٠");
  await expect(phone).toHaveValue("0910000000");
  await button(page, "التالي").press("Enter");
  await expect(date).toBeFocused();
  await date.fill("2028-06-18");
  await guests.fill("-2");
  await children.fill("1.5");
  await button(page, "التالي").press("Enter");
  await expect(guests).toBeFocused();
  await expect(page.getByText("أدخلي عددًا صحيحًا من صفر فأكثر.")).toHaveCount(2);
  await guests.fill("٠");
  await expect(guests).toHaveValue("0");
  await button(page, "التالي").press("Enter");
  await expect(children).toBeFocused();
  await children.fill("0");
  await button(page, "التالي").press("Enter");
  await expect(stepTitle(page, 2)).toBeFocused();

  await expect(page.getByRole("radio", { checked: true })).toHaveCount(0);
  await button(page, "التالي").click();
  await expect(group(page, majlis).locator(":focus")).toHaveCount(1);
  for (const question of [majlis, suite, restrictions]) {
    await expect(group(page, question).getByText(required)).toBeVisible();
  }
  await choose(page, majlis, "نعم");
  await expect(group(page, majlis).getByText(required)).toHaveCount(0);
  await expect(group(page, suite).getByText(required)).toBeVisible();
  await button(page, "السابق").click();
  await expect(bride).toHaveValue("سارة");
  await expect(phone).toHaveValue("0910000000");
  await expect(date).toHaveValue("2028-06-18");
  await expect(guests).toHaveValue("0");
  await expect(children).toHaveValue("0");
  await advance(page, 2);
  await expect(radio(page, majlis, "نعم")).toBeChecked();
  await advance(page, 3);
  await choose(page, hospitality, "لا");
  await button(page, "التالي").click();
  await expect(group(page, supervisor).locator(":focus")).toHaveCount(1);
  await advance(page, 4);

  await button(page, "التالي").click();
  await expect(group(page, artist).getByText(required)).toBeVisible();
  await expect(group(page, artist).locator(":focus")).toHaveCount(1);
  await page.keyboard.press("Space");
  await expect(radio(page, artist, "نعم")).toBeChecked();
  await expect(group(page, artist).getByText(required)).toHaveCount(0);
  await expect(page.getByPlaceholder("أدخلي اسم الفنان")).toBeEditable();
  await page.keyboard.press("Tab");
  await expect(page.getByPlaceholder("أدخلي اسم الفنان")).toBeFocused();
  await radio(page, artist, "نعم").focus();
  await page.keyboard.press("ArrowDown");
  await expect(radio(page, artist, "لا")).toBeChecked();
  await advance(page, 5);
  await button(page, "التالي").click();
  await expect(group(page, booking).locator(":focus")).toHaveCount(1);
  await advance(page, 6);
  await button(page, "مراجعة التفاصيل").click();
  await expect(group(page, decor).locator(":focus")).toHaveCount(1);
});

test("children count stays required during edits and never asks for names", async ({ page }) => {
  const count = page.locator('[name="childrenCount"]');
  const reviewedCount = page.locator(".review [data-field=childrenCount] dd");
  async function expectNoNames() {
    await expect(page.locator("[name=childrenNames], [data-field=childrenNames]")).toHaveCount(0);
    await expect(page.getByText(/أسماء الأطفال|الطفل [0-9]+|إظهار المزيد من الأسماء/)).toHaveCount(0);
  }
  await count.fill("٢");
  await expect(count).toHaveValue("2");
  await expect(count).not.toHaveAttribute("aria-controls", "children-names");
  await expectNoNames();
  for (const to of destinations) await advance(page, to);
  await expect(reviewedCount).toHaveText("2");
  await expectNoNames();
  await edit(page, basics);
  await expect(count).toHaveValue("2");
  await count.fill("");
  await button(page, save).click();
  await expect(count).toBeFocused();
  await expect(count).toHaveAccessibleDescription("أدخلي عدد الأطفال.");
  await button(page, "إلغاء التعديل").click();
  await expect(reviewedCount).toHaveText("2");
  await edit(page, basics);
  await count.fill("۱۰");
  await expect(count).toHaveValue("10");
  await expectNoNames();
  await button(page, save).click();
  await expect(reviewedCount).toHaveText("10");
  await expectNoNames();
  await edit(page, basics);
  await expect(count).toHaveValue("10");
  await count.fill("٠");
  await expect(count).toHaveValue("0");
  await button(page, save).click();
  await expect(reviewedCount).toHaveText("0");
  await expectNoNames();
});

test("completed steps reopen without losing earlier choices or photography details", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await advance(page, 2);
  await expect(radio(page, restrictions, "نعم")).toHaveAccessibleDescription(/منع التصوير/);
  await choose(page, restrictions, "نعم");
  await advance(page, 3);
  await choose(page, supervisor, "نعم");
  await choose(page, hospitality, "لا");
  await advance(page, 4);
  const studio = page.locator('[name="photographyCompany"]');
  await studio.fill("عدسة الياسمين");
  await choose(page, artist, "نعم");
  await page.getByPlaceholder("أدخلي اسم الفنان").fill("فنان الحفل");
  await advance(page, 5);
  await page.getByRole("navigation").getByRole("button", { name: /القاعة/ }).click();
  await expect(stepTitle(page, 2)).toBeFocused();
  await expect(radio(page, majlis, "لا")).toBeChecked();
  await expect(radio(page, restrictions, "نعم")).toBeChecked();
  await button(page, "التالي").click();
  await expect(radio(page, supervisor, "نعم")).toBeChecked();
  await expect(radio(page, hospitality, "لا")).toBeChecked();
  await button(page, "التالي").click();
  await expect(studio).toHaveValue("عدسة الياسمين");
  await expect(radio(page, artist, "نعم")).toBeChecked();
  await expect(page.getByPlaceholder("أدخلي اسم الفنان")).toHaveValue("فنان الحفل");
  const nav = page.getByRole("navigation");
  await nav.getByRole("button", { name: /الأساسية/ }).click();
  const count = page.locator('[name="guestCount"]');
  await count.fill("-1");
  await nav.getByRole("button", { name: /فقرات الحفل/ }).click();
  await expect(count).toBeFocused();
  await count.fill("١٧٥");
  await expect(count).toHaveValue("175");
  await nav.getByRole("button", { name: /فقرات الحفل/ }).click();
  await expect(stepTitle(page, 4)).toBeFocused();
  await expect(studio).toHaveValue("عدسة الياسمين");
});

test("all eight negative answers survive review and preview stays local", async ({ page }) => {
  for (const to of destinations) {
    await expect(page.getByRole("radio", { checked: true })).toHaveCount(0);
    await advance(page, to);
  }
  await expect(page.getByText("لا", { exact: true })).toHaveCount(8);
  await expect(page.getByText("لم يُذكر", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("لا توجد ملاحظات", { exact: true })).toHaveCount(2);
  for (const label of ["أسماء الأطفال", "اسم الفنان", "ترتيبات مجلس الرجال", "اسم مشرفة العشاء", "تفاصيل الضيافة", "تفاصيل الديكور المطلوب"]) {
    await expect(page.getByText(label)).toHaveCount(0);
  }
  await expect(page.locator(".review dd")).toHaveCount(28);
  await edit(page, basics);
  const phone = page.locator("#phoneNumber");
  await expect(phone).toHaveValue("0910000000");
  await phone.fill("");
  await button(page, save).click();
  await expect(phone).toBeFocused();
  await expect(phone).toHaveAccessibleDescription("أدخلي رقم الهاتف.");
  await phone.fill("۰۹۲۰۰۰۰۰۰۰");
  await expect(phone).toHaveValue("0920000000");
  await button(page, save).click();
  await expect(page.locator(".review [data-field=phoneNumber] dd")).toHaveText("0920000000");
  await expect(button(page, "السابق")).toBeVisible();
  await expect(button(page, "إرسال التفاصيل")).toHaveCount(0);
  const writes: string[] = [];
  page.on("request", request => {
    if (["POST", "PUT", "PATCH"].includes(request.method())) writes.push(request.method());
  });
  await sign(page);
  await button(page, "معاينة الإرسال").click();
  await expect(page.getByText("هذه معاينة فقط. لم تُرسل التفاصيل إلى القاعة.")).toBeVisible();
  await expect(page.getByText("وصلتنا تفاصيل حفل زفافكِ")).toHaveCount(0);
  await expect(page.getByText("0920000000", { exact: true })).toBeVisible();
  await expect(page.getByText("أسماء الأطفال")).toHaveCount(0);
  await expect(page.getByText("لا", { exact: true })).toHaveCount(8);
  expect(writes).toEqual([]);
});

test("signature needs a stroke, can be cleared and remains read-only in preview", async ({
  page, browserName, hasTouch,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const to of destinations) await advance(page, to);
  const pad = page.locator("canvas#signature");
  const error = page.locator("#signature-error");
  const clear = button(page, "مسح التوقيع");
  const preview = button(page, "معاينة الإرسال");
  await expect(page.getByText("أقرّ بصحة جميع البيانات والتفاصيل المذكورة أعلاه")).toBeVisible();
  await expect(pad).toHaveCSS("touch-action", "none");
  const blank = await signatureImage(page);
  await preview.click();
  await expect(error).toBeVisible();
  await expect(pad).toBeFocused();
  await expect(pad).toBeInViewport();
  if (hasTouch) await pad.tap();
  else await pad.click();
  await preview.click();
  await expect(error).toBeVisible();
  await expect(page.locator("#preview-title")).toHaveCount(0);

  await pad.focus();
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("Shift+ArrowUp");
  await expect(clear).toBeEnabled();
  expect(await signatureImage(page)).not.toBe(blank);
  await clear.click();
  await expect.poll(() => signatureImage(page)).toBe(blank);

  await sign(page);
  await expect(error).toBeHidden();
  const first = await signatureImage(page);
  expect(first).not.toBe(blank);
  await sign(page, "underline");
  expect(await signatureImage(page)).not.toBe(first);
  await clear.click();
  await expect.poll(() => signatureImage(page)).toBe(blank);
  await preview.click();
  await expect(error).toBeVisible();

  await sign(page, hasTouch && browserName === "chromium" ? "touch" : "mark");
  await expect(error).toBeHidden();
  const signed = await signatureImage(page);
  expect(signed).not.toBe(blank);
  await page.setViewportSize({ width: hasTouch ? 768 : 360, height: 740 });
  await expectNoOverflow(page);
  expect(await signatureImage(page)).toBe(signed);
  await preview.click();
  await expect(page.locator("#preview-title")).toBeVisible();
  await expect(clear).toHaveCount(0);
  await expect.poll(() => signatureImage(page)).toBe(signed);
  await sign(page, "underline");
  expect(await signatureImage(page)).toBe(signed);
  await button(page, "العودة للمراجعة").click();
  await expect(stepTitle(page, 7)).toBeVisible();
  await expect.poll(() => signatureImage(page)).toBe(signed);
});

test("all affirmative choices show their drafts and all 33 fields follow the wizard order", async ({ page }) => {
  // Include one occurrence per radio pair to detect duplicate controls.
  const order = [
    ["brideName", "phoneNumber", "weddingDate", "guestCount", "childrenCount"],
    ["useMensMajlis", "mensMajlisDetails", "useBridalSuite", "preventPhotography"],
    ["dinnerCompany", "hasDinnerSupervisor", "dinnerSupervisorName", "wantsHospitality", "hospitalityDetails",
      "juiceCompany", "sweets", "cake", "chocolateDetails", "chocolateService"],
    ["photographyCompany", "promo", "bandName", "hasArtist", "artistName"],
    ["stylistName", "isPrivate", "dressCompany", "dressType", "bouquetCompany"],
    ["wantsCustomDecor", "decorDetails", "brideNotes", "generalNotes"],
  ];
  const answers = [
    [majlis, "اكتبي أي ترتيبات خاصة بمجلس الرجال", "مقاعد إضافية على اليمين"],
    [supervisor, "أدخلي اسم مشرفة العشاء", "سلمى"],
    [hospitality, "أخبرينا عن نوع الضيافة والترتيبات التي تفضلينها", "قهوة عند الوصول"],
    [artist, "أدخلي اسم الفنان", "الفنان Sami"],
    [decor, "صفي الديكور والألوان والتفاصيل التي ترغبين فيها", "زهور بيضاء وإضاءة هادئة"],
  ] as const;
  async function checkFollowUp([name, placeholder, value]: typeof answers[number]) {
    const field = page.getByPlaceholder(placeholder).and(page.locator(":enabled:not([inert] *)"));
    await expect(field).toBeHidden();
    await choose(page, name, "نعم");
    await expect(field).toBeEditable();
    await expect(field).not.toBeFocused();
    await field.fill(value);
    await choose(page, name, "لا");
    await expect(field).toBeHidden();
    await choose(page, name, "نعم");
    await expect(field).toHaveValue(value);
  }
  async function checkAndAdvance(to: typeof destinations[number]) {
    await answerRemaining(page, "نعم");
    const controls = page.locator("form :is(input, textarea)[name]:enabled:not([type=radio]), form input[type=radio]:checked");
    await expect.poll(() => controls.evaluateAll(nodes => nodes.map(node => node.getAttribute("name"))))
      .toEqual(order[to - 2]);
    await expectNoOverflow(page);
    await next(page, to);
    await expect(page.locator(".counter")).toHaveText(`الخطوة ${to} من 7`);
  }

  await page.locator('[name="brideName"]').fill("سارة");
  await page.locator('[name="phoneNumber"]').fill("٠٩١٠٠٠٠٠٠٠");
  await expect(page.locator('[name="phoneNumber"]')).toHaveValue("0910000000");
  await page.locator('[name="weddingDate"]').fill("2028-06-18");
  await page.locator('[name="guestCount"]').fill("١٥٠");
  await expect(page.locator('[name="guestCount"]')).toHaveValue("150");
  await expect(page.locator(".date-display")).toHaveText("18 يونيو 2028");
  await page.locator('[name="childrenCount"]').fill("١");
  await expect(page.locator('[name="childrenCount"]')).toHaveValue("1");
  await checkAndAdvance(2);
  await checkFollowUp(answers[0]);
  await checkAndAdvance(3);
  await expect(page.locator("form h3")).toHaveText(["العشاء", "الضيافة والمشروبات", "الحلويات والكيك"]);
  await checkFollowUp(answers[1]);
  await checkFollowUp(answers[2]);
  const chocolate = page.locator("fieldset:has(input[name=chocolateService])");
  await chocolate.getByText("في المدخل", { exact: true }).click();
  await chocolate.getByText("توزيع", { exact: true }).click();
  await checkAndAdvance(4);
  await page.locator('[name="photographyCompany"]').fill("عدسة الياسمين");
  await checkFollowUp(answers[3]);
  await checkAndAdvance(5);
  await choose(page, booking, "نعم");
  await page.locator("[name=dressCompany]").fill("دار الحرير");
  const dress = page.locator("fieldset:has(input[name=dressType])");
  await expect(dress.getByText("هل الفيلو تفصيل أم إيجار؟")).toBeVisible();
  await dress.getByText("إيجار", { exact: true }).click();
  await checkAndAdvance(6);
  await checkFollowUp(answers[4]);
  await expect(page.locator("#generalNotes")).toHaveAccessibleDescription(
    "يمكنكِ إضافة أي ملاحظات أخرى عن الضيافة والديكور.",
  );
  await checkAndAdvance(7);

  await expect(page.locator(".review h3")).toHaveText(sections);
  await expect(page.locator(".review dd")).toHaveCount(33);
  await expect(page.locator(".review [data-field=phoneNumber] dt")).toHaveText("رقم الهاتف");
  await expect(page.locator(".review [data-field=phoneNumber] dd")).toHaveText("0910000000");
  await expect(page.locator(".review [data-field=weddingDate] dd")).toHaveText("18 يونيو 2028");
  await expect(page.locator(".review [data-field=guestCount] dd")).toHaveText("150");
  await expect(page.locator(".review [data-field=childrenCount] dd")).toHaveText("1");
  const summary = await page.locator(".review [data-field]").evaluateAll(rows =>
    rows.map(row => row.getAttribute("data-field")),
  );
  expect(summary).toEqual(order.flat());
  for (const section of sections) await expect(button(page, "تعديل " + section)).toHaveCount(1);
  await expect(page.getByText("نعم", { exact: true })).toHaveCount(8);
  for (const value of [...answers.map(answer => answer[2]), "سارة", "عدسة الياسمين", "دار الحرير", "إيجار", "توزيع"]) {
    await expect(page.getByText(value, { exact: true })).toBeVisible();
  }
  await expectNoOverflow(page);
});

test("برايفت follows the makeup artist and the الفيلو choices can be edited or cleared", async ({ page }) => {
  for (const to of [2, 3, 4, 5] as const) await advance(page, to);
  const stylist = page.getByRole("textbox", { name: /اسم المزيّنة/ });
  const dressTitle = "فستان الزفاف (الفيلو)";
  const dressQuestion = "هل الفيلو تفصيل أم إيجار؟";
  await stylist.fill("ياسمين");
  await choose(page, booking, "لا");
  const heading = page.getByRole("heading", { name: dressTitle, exact: true });
  await expect(heading).toBeVisible();
  const company = page.getByRole("textbox", { name: /اسم شركة الفيلو/ });
  await expect(company).toHaveAttribute("placeholder", "أدخلي اسم الشركة أو المحل");
  await company.fill("دار الحرير");
  const dress = page.getByRole("group", { name: new RegExp(dressQuestion) });
  await expect(dress.getByRole("radio", { checked: true })).toHaveCount(0);
  await dress.getByText("تفصيل", { exact: true }).click();
  await dress.getByText("إيجار", { exact: true }).click();
  await expect(dress.getByRole("radio", { checked: true })).toHaveCount(1);
  await advance(page, 6);
  await advance(page, 7);
  await expect(page.getByText("إيجار", { exact: true })).toBeVisible();
  await edit(page, outfit);
  await expect(company).toHaveValue("دار الحرير");
  await expect(radio(page, booking, "لا")).toBeChecked();
  await dress.getByRole("button", { name: "مسح الاختيار" }).click();
  await expect(dress.getByRole("radio", { checked: true })).toHaveCount(0);
  await button(page, save).click();
  await expect(page.getByRole("heading", { name: outfit, exact: true })).toBeFocused();
  await expect(page.getByText("إيجار", { exact: true })).toHaveCount(0);
  await expect(page.getByText("دار الحرير", { exact: true })).toBeVisible();
});

test("review edits commit directly, preserve hidden drafts and roll back on cancel", async ({ page }) => {
  for (const to of [2, 3, 4] as const) await advance(page, to);
  await choose(page, artist, "نعم");
  const name = page.getByPlaceholder("أدخلي اسم الفنان");
  const band = page.getByPlaceholder("أدخلي اسم الفرقة");
  await name.fill("الفنان عمر");
  for (const to of [5, 6, 7] as const) await advance(page, to);

  await expect(page.getByText("نعم", { exact: true })).toHaveCount(1);
  const blank = await signatureImage(page);
  await sign(page);
  const signed = await signatureImage(page);
  expect(signed).not.toBe(blank);
  await edit(page, hall);
  await choose(page, restrictions, "نعم");
  await button(page, "إلغاء التعديل").click();
  await expect(page.getByRole("heading", { name: hall, exact: true })).toBeFocused();
  await expect.poll(() => signatureImage(page)).toBe(signed);
  await edit(page, dinner);
  await choose(page, supervisor, "نعم");
  await button(page, save).click();
  await expect(page.getByRole("heading", { name: dinner, exact: true })).toBeFocused();
  await expect(page.getByText("نعم", { exact: true })).toHaveCount(2);
  await expect.poll(() => signatureImage(page)).toBe(blank);
  await button(page, "معاينة الإرسال").click();
  await expect(page.locator("#signature-error")).toBeVisible();

  await edit(page, music);
  await expect(band).toHaveValue("");
  await choose(page, artist, "لا");
  await button(page, save).click();
  await expect(page.getByText("الفنان عمر")).toHaveCount(0);
  await edit(page, music);
  await choose(page, artist, "نعم");
  await expect(name).toHaveValue("الفنان عمر");
  await band.fill("تعديل مؤقت");
  await name.fill("تعديل مؤقت آخر");
  await button(page, "إلغاء التعديل").click();
  await edit(page, music);
  await expect(band).toHaveValue("");
  await expect(radio(page, artist, "لا")).toBeChecked();
  await choose(page, artist, "نعم");
  await expect(name).toHaveValue("الفنان عمر");
  await band.fill("فرقة Yasmeen");
  await button(page, save).click();
  await expect(page.getByText("فرقة Yasmeen", { exact: true })).toBeVisible();
  await expect(page.getByText("الفنان عمر", { exact: true })).toBeVisible();
});

test("separate long notes expand, retain line breaks and edit independently", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await advance(page, 2);
  await advance(page, 3);
  await expect(page.getByText("الخطوة 3 من 7", { exact: true })).toBeVisible();
  await choose(page, hospitality, "نعم");
  for (const to of [4, 5, 6] as const) await advance(page, to);
  const bride = page.getByPlaceholder("اكتبي أي تفاصيل أو طلبات خاصة تهمّكِ في يوم الحفل");
  const general = page.getByPlaceholder("هل توجد أي ملاحظات أخرى ترغبين في إضافتها؟");
  await expect(general).toHaveAccessibleDescription("يمكنكِ إضافة أي ملاحظات أخرى عن الضيافة.");
  const brideNote = "إضاءة هادئة عند الدخول\n" + "أزهار بيضاء على الطاولات. ".repeat(28).trim();
  const generalNote = "تجهيز القهوة قبل وصول الضيوف\n" + "ترتيبات".repeat(45);
  for (const [field, note] of [[bride, brideNote], [general, generalNote]] as const) {
    await expect(field).toHaveValue("");
    const initialHeight = await field.evaluate(el => el.clientHeight);
    await field.fill(note);
    await expect.poll(() => field.evaluate(el => el.clientHeight)).toBeGreaterThan(initialHeight);
  }
  await expectNoOverflow(page);
  for (const step of [5, 4, 3]) {
    await button(page, "السابق").click();
    await expect(stepTitle(page, step)).toBeFocused();
  }
  await choose(page, hospitality, "لا");
  for (const to of [4, 5, 6] as const) await advance(page, to);
  await expect(general).toHaveAccessibleDescription("");
  await expect(bride).toHaveValue(brideNote);
  await expect(general).toHaveValue(generalNote);
  await advance(page, 7);
  await expect(page.getByText("الخطوة 7 من 7", { exact: true })).toBeVisible();
  for (const note of [brideNote, generalNote]) {
    const answer = page.getByText(note, { exact: true });
    await expect(answer).toBeVisible();
    expect(await answer.innerText()).toBe(note);
  }
  await expectNoOverflow(page);
  await expect(button(page, "معاينة الإرسال")).toBeInViewport();
  await edit(page, notes);
  await general.fill("ملاحظة معدّلة");
  await button(page, save).click();
  await expect(page.getByText("ملاحظة معدّلة", { exact: true })).toBeVisible();
  await edit(page, notes);
  await expect(bride).toHaveValue(brideNote);
  await bride.fill("ملاحظة مؤقتة");
  await button(page, "إلغاء التعديل").click();
  await expect(page.getByText(brideNote, { exact: true })).toBeVisible();
  await expect(page.getByText("ملاحظة معدّلة", { exact: true })).toBeVisible();
});
