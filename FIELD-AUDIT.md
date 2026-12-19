# MY DAY Events Hall · Field comparison

The seven-step form has **33 distinct answer keys** covering 27 answers from the two paper pages, the new required phone number and 5 optional follow-ups. The approved change to the children’s question retains only the count. Review moves from step 5 to step 7 and follows the order below, with one edit action per section.

| Step | Previous wizard | New wizard | New review section | Possible answers |
| --- | --- | --- | --- | ---: |
| 1 | الفرقة والفنان | لنبدأ بتفاصيل حفل زفافكِ | البيانات الأساسية | 5 |
| 2 | ترتيبات المجلس والعشاء | ترتيبات القاعة | تجهيزات القاعة والخصوصية | 4 |
| 3 | الضيافة والديكور | العشاء والضيافة | العشاء والضيافة | 10 |
| 4 | لمستكِ الخاصة | التصوير وفقرات الحفل | التصوير والبرنامج الفني | 5 |
| 5 | مراجعة تفاصيل الحفل | تفاصيل إطلالتكِ | تجهيزات العروس | 5 |
| 6 | — | لمساتكِ الأخيرة | الديكور والملاحظات | 4 |
| 7 | — | مراجعة تفاصيل الحفل | — | — |

## Field inventory in new display order

**Paper A** begins with اسم العروسة and supplies 19 answers. The paper asks for a child count and names on one line. The revised form collects only the count. The chocolate line retains a description and a serving choice. **Paper B** begins with اسم الفرقة and supplies 8 answers, including two separate notes. **Digital** identifies the 5 additional fields already present in the five-step wizard. Printed labels are normalized for spacing and spelling.

Priority explains the order within a section. The 5 details in step 1 and the 8 yes/no questions are required. All other answers in the table are optional. Each conditional field follows its parent. The same visibility rules apply to the form and the review.

| Field name | Previous step | New step | Priority | Conditional behavior | Input | Required? | Paper field | JSON key |
| --- | ---: | ---: | --- | --- | --- | --- | --- | --- |
| اسم العروس | 1 | 1 | Essential | Enter a nonblank name | Text | Yes | A · اسم العروسة | `brideName` |
| رقم الهاتف | — | 1 | Essential | Always follows the bride’s name | tel | Yes | New digital field | `phoneNumber` |
| تاريخ الحفل | 1 | 1 | Essential | Select a valid date | Date | Yes | A · التاريخ | `weddingDate` |
| عدد المعازيم | 1 | 1 | Essential | Independent of child count, accepts 0 | Integer | Yes | A · عدد المعازيم | `guestCount` |
| عدد الأطفال | 2 | 1 | Essential | Count only, accepts 0 | Integer | Yes | A · عدد الأطفال والأسماء | `childrenCount` |
| هل ترغبين في استخدام مجلس الرجال؟ | 2 | 2 | Operational | نعم reveals arrangements | Yes/no | Yes | B · مجلس الرجال تريد استعماله | `useMensMajlis` |
| ترتيبات مجلس الرجال | 2 | 2 | Conditional detail | Only when the majlis is requested | Multiline | No | Digital | `mensMajlisDetails` |
| هل ترغبين في استعمال سويت العرسان؟ | 2 | 2 | Operational | Independent of the majlis | Yes/no | Yes | A · استعمال سويت العرسان | `useBridalSuite` |
| هل ترغبين في منع التصوير؟ | 1 | 2 | Operational | نعم requests a restriction. Company and promo remain available | Yes/no | Yes | A · منع التصوير | `preventPhotography` |
| اسم شركة العشاء | 2 | 3 | Operational | Independent of supervisor | Text | No | A · اسم شركة العشاء | `dinnerCompany` |
| هل لديكِ مشرفة عشاء؟ | 2 | 3 | Operational | نعم means the bride has a supervisor and reveals her name | Yes/no | Yes | B · هل يوجد لديك مشرفة عشاء | `hasDinnerSupervisor` |
| اسم مشرفة العشاء | 2 | 3 | Conditional detail | Only when the bride has a supervisor | Text | No | Digital | `dinnerSupervisorName` |
| هل ترغبين في خدمة الضيافة؟ | 3 | 3 | Operational | نعم reveals hospitality details | Yes/no | Yes | B · هل ترغبين في ضيافة | `wantsHospitality` |
| تفاصيل الضيافة | 3 | 3 | Conditional detail | Only when hospitality is requested | Multiline | No | Digital | `hospitalityDetails` |
| اسم شركة العصير | 3 | 3 | Operational | Independent of hospitality | Text | No | A · اسم شركة العصير | `juiceCompany` |
| الحلويات | 3 | 3 | Preference | Always visible | Text | No | A · حلويات | `sweets` |
| الكيك | 3 | 3 | Preference | Always visible | Text | No | A · الكيك | `cake` |
| الشكلاطة | 3 | 3 | Preference | Independent of serving method | Text | No | A · الشكلاطة في | `chocolateDetails` |
| طريقة تقديم الشكلاطة | 3 | 3 | Preference | Always visible. في المدخل → `entrance`, توزيع → `distribution` | Single choice | No | A · المدخل أو توزيع | `chocolateService` |
| اسم شركة التصوير | 1 | 4 | Operational | Independent of منع التصوير | Text | No | A · شركة التصوير | `photographyCompany` |
| البرومو | 1 | 4 | Preference | Independent of photographer and restriction | Text | No | A · البرومو | `promo` |
| اسم الفرقة | 1 | 4 | Operational | Independent of artist | Text | No | B · اسم الفرقة | `bandName` |
| هل يوجد فنان في الحفل؟ | 1 | 4 | Operational | نعم reveals artist name even if band is blank | Yes/no | Yes | B · هل يوجد فنان | `hasArtist` |
| اسم الفنان | 1 | 4 | Conditional detail | Only when an artist will attend | Text | No | Digital | `artistName` |
| اسم المزيّنة | 4 | 5 | Preference | Always visible | Text | No | A · اسم المزينة | `stylistName` |
| هل حجزكِ مع المزيّنة برايفت؟ | 4 | 5 | Operational | Always follows the stylist’s name, even when blank | Yes/no | Yes | A · برايفت | `isPrivate` |
| اسم شركة الفيلو | 4 | 5 | Preference | Always visible under فستان الزفاف (الفيلو) | Text | No | A · الفيلو العروس من شركة | `dressCompany` |
| هل الفيلو تفصيل أم إيجار؟ | 4 | 5 | Preference | Always follows the company. تفصيل → `custom`, إيجار → `rental` | Single choice | No | A · تفصيل أو إيجار | `dressType` |
| اسم الشركة الموفرة لباقة الورد | 4 | 5 | Preference | Independent of dress choice | Text | No | A · باقة الورد من شركة | `bouquetCompany` |
| هل ترغبين في إضافة ديكور معين؟ | 3 | 6 | Preference | نعم reveals décor details | Yes/no | Yes | B · هل ترغبين في إضافة ديكور معين | `wantsCustomDecor` |
| تفاصيل الديكور المطلوب | 3 | 6 | Conditional detail | Only when custom décor is requested | Multiline | No | Digital | `decorDetails` |
| ملاحظات العروس | 4 | 6 | Optional notes | Always visible, separate from general notes | Multiline | No | B · ملاحظات العروسة | `brideNotes` |
| ملاحظات عامة | 4 | 6 | Optional notes | Always visible. The hint reflects the selected services | Multiline | No | B · الملاحظات | `generalNotes` |

## Step 7 · Required signature

After all 6 review sections, the bride signs beneath «أقرّ بصحة جميع البيانات والتفاصيل المذكورة أعلاه». The pad accepts touch, stylus or mouse input. Choosing «مسح التوقيع» clears the pad. Preview and submission both require a signature.

Changing a reviewed answer requires a fresh signature. Cancelling an edit, returning from preview or retrying a failed submission keeps the signature in memory. Reloading clears it. A configured submission adds `signature` as a PNG data URL alongside the 33 possible answer keys. Local preview sends neither the answers nor the signature.

## Draft, review and submission rules

- **Phone.** Enter 7–15 digits with an optional leading `+`. Spaces, parentheses and hyphens are accepted. The submitted string uses Western digits and preserves a leading 0 or international `+`.
- **Dates and counts.** The date uses YYYY-MM-DD. The handwritten annotation on the photograph has no confirmed policy wording, so the form makes no booking or cancellation commitment. Both counts require non-negative integers. The form accepts Arabic or Latin digits, displays Western digits and preserves 0 in review and submission.
- **Decisions.** All eight questions start unanswered. نعم maps to `true` and لا maps to `false`. For the five conditional details, لا hides the answer and excludes it from submission. Selecting نعم again restores the draft.
- **Optional answers.** Empty `bandName`, `brideNotes` and `generalNotes` remain empty strings in JSON. Other empty optional values are omitted. Notes retain internal line breaks. Hints never become answers.
- **Editing.** The current visit’s draft stays in memory. Saving returns to the edited section. Cancelling restores the pre-edit values, including hidden details. The five-step version had no persistent drafts to migrate.
- **Delivery.** The [schema](app/details.ts) supplies the data for [review](app/review.tsx) and [submission](app/submission.ts). Local preview sends no answers to the hall.

## Verification guide

Expect 28 review rows with all 8 decisions set to لا and 33 with every follow-up visible. A positive child count changes only the displayed count.

Use the [journey tests](tests/journey.spec.ts) for step validation, draft restoration and all 6 review edits. The [submission tests](tests/receipt.spec.ts) compare complete JSON requests using simulated responses. The [entrance tests](tests/entrance.spec.ts) check initial loading, refresh, reduced motion, interrupted startup and navigation without replay.

| View | Phone | Desktop |
| --- | --- | --- |
| First screen | [360 px](screenshots/mobile-360.png) | [1366 px](screenshots/desktop-1366.png) |
| Required event details | [Phone](screenshots/mobile-event.png) | [Desktop](screenshots/desktop-event.png) |
| All six review sections | [Phone](screenshots/mobile-review.png) | [Desktop](screenshots/desktop-review.png) |

Mobile keyboard checks simulate a reduced browser viewport. The [project guide](README.md) includes screenshots for every step and explains how to connect the hall’s receiving service.
