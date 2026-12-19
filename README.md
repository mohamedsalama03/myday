# MY DAY Events Hall

The seven-step Arabic wedding details wizard lives at `/`. The page serves the original logo and fonts locally. The form keeps its draft in memory for the current visit. The form requests a browser warning before a reload would discard unsent changes. Reloading clears the draft.

The [field audit](FIELD-AUDIT.md) maps 27 answers from the two questionnaire pages, a phone number and 5 optional follow-ups to 33 answer keys. All 5 fields in step 1, the 8 yes/no questions and the final signature are required. The other controls are optional. The interface displays Western digits (0–9).

| Step | Contents |
| --- | --- |
| 1 · لنبدأ بتفاصيل حفل زفافكِ | Bride’s name, phone number, wedding date, guest count and child count |
| 2 · ترتيبات القاعة | Men's majlis, bridal suite and photography restrictions |
| 3 · العشاء والضيافة | Dinner, hospitality, juice, sweets, cake and chocolate service |
| 4 · التصوير وفقرات الحفل | Photography, promo, band and artist |
| 5 · تفاصيل إطلالتكِ | Makeup artist, برايفت booking, فستان الزفاف (الفيلو) and bouquet |
| 6 · لمساتكِ الأخيرة | Décor, bride’s notes and general notes |
| 7 · مراجعة تفاصيل الحفل | Six editable sections, a required handwritten signature, then preview or submission |

At the end of step 7, the bride signs beneath «أقرّ بصحة جميع البيانات والتفاصيل المذكورة أعلاه» using a finger, stylus or mouse. She can choose «مسح التوقيع» to clear the pad and sign again. Both preview and submission require a signature. Changing a reviewed answer clears the signature. Cancelling an edit, returning from preview or retrying a failed submission preserves it.

## Local preview

Use Node.js 22 or 24 and npm. Install with `npm ci`, then run `npm run dev -- --hostname 127.0.0.1 --port 3100` and open [the wizard](http://127.0.0.1:3100/).

Without a submission path the review button reads «معاينة الإرسال». It opens a read-only copy of the answers and signature, displays «هذه معاينة فقط. لم تُرسل التفاصيل إلى القاعة.» and allows returning to review. The preview keeps the answers and signature in memory only and sends no form data.

## Initial loading

The root layout plays the [branded entrance](app/entrance.tsx) once per page load, including refreshes and cached visits. The logo reveal and first stroke of the line take 2.31 seconds. Once both the first stroke and hydration have finished, the mark moves into the header over 560 ms. If the page needs longer, only the line repeats while it loads. Reduced motion uses a static mark and a direct transition.

The CSS fallback offers a manual reload after 12 seconds if the app cannot start. The reload can refresh a failed script preload even when the app bundle is unavailable. Wizard navigation never remounts the entrance. Real submissions use the compact line inside the submit button.

The [mobile recording](screenshots/entrance-mobile.mp4) and [desktop recording](screenshots/entrance-desktop.mp4) show the production UI on a local connection. Run `npm test -- entrance.spec.ts` after building to check startup, navigation, reduced motion and recovery.

## Connecting the hall’s API

No booking service or submission endpoint is included. Once the hall has a receiving route on the same origin, set this runtime variable in the server environment or in `.env.local` and restart Next.js. Replace the example path with the actual route.

```dotenv
WEDDING_SUBMISSION_PATH=/api/wedding-details
```

The path is visible to the browser. Keep credentials out of it. The browser sends a JSON POST from the review screen using [submitDetails](app/submission.ts). The request combines the validated answers from [detailsSchema](app/details.ts) with a required `signature` key, for up to 34 keys in total.

- `signature` is a PNG data URL beginning with `data:image/png;base64,`. The receiving service should validate the image and save it with the corresponding answers.
- `bandName`, `brideNotes` and `generalNotes` are trimmed strings. Empty answers remain empty strings. Internal line breaks are preserved.
- `hasArtist`, `preventPhotography`, `useMensMajlis`, `hasDinnerSupervisor`, `useBridalSuite`, `wantsHospitality`, `wantsCustomDecor` and `isPrivate` are independent booleans. The value `false` is sent for لا.
- `brideName` must contain a nonblank name. `weddingDate` must be a valid calendar date in YYYY-MM-DD format.
- `phoneNumber` is a required string of 7–15 Western digits with an optional leading `+`. The phone input accepts spaces, parentheses and hyphens. Keep the value as a string to preserve a leading 0 or international `+`.
- `guestCount` and `childrenCount` are required non-negative integers. Both accept Arabic or Latin digits and preserve 0. Only the count is collected for children.
- `dressType` is `custom` or `rental`. `chocolateService` is `entrance` or `distribution`. Both radio pairs can be cleared.
- Other optional values are omitted from JSON when blank. Changing a yes/no answer to لا excludes its follow-up from review and submission. The form keeps the hidden draft in memory in case the bride selects نعم again.

Validate the data again in the receiving service. Associate the booking using the existing authenticated session or server-side context. Avoid logging bodies and keep the endpoint safe to retry after a timeout.

The service must return a 2xx response with JSON `{"received":true}` after accepting the preferences. An unconfirmed response, redirect, failure or 20-second timeout leaves the review intact and offers a retry. Change the adapter and [mocked receipt tests](tests/receipt.spec.ts) together if the hall uses a different contract.

## Checks

```sh
npm run typecheck
npm run lint
npm run build
npx playwright install chromium firefox webkit
npm test
```

The tests start the production build on loopback ports 3110 and 3111. Port 3110 runs the local preview. Port 3111 uses an intercepted API path for success, failure, duplicate prevention and retry. No hall service is contacted. Test data is synthetic. The mobile keyboard checks simulate a reduced viewport. A physical phone is useful for checking the native keyboard and date picker.

## Screenshots

| View | Narrow screens | Wide screens |
| --- | --- | --- |
| First screen | [360 px](screenshots/mobile-360.png) · [390 px](screenshots/mobile-390.png) · [430 px](screenshots/mobile-430.png) | [768 px](screenshots/tablet-768.png) · [1366 px](screenshots/desktop-1366.png) · [1440 px](screenshots/desktop-1440.png) · [1920 px](screenshots/desktop-1920.png) |
| Event information | [Mobile](screenshots/mobile-event.png) | [Desktop](screenshots/desktop-event.png) |
| Venue and privacy | [Mobile](screenshots/mobile-services.png) | [Desktop](screenshots/desktop-services.png) |
| Dinner and hospitality | [Mobile](screenshots/mobile-dinner.png) | [Desktop](screenshots/desktop-dinner.png) |
| Photography and entertainment | [Mobile](screenshots/mobile-program.png) | [Desktop](screenshots/desktop-program.png) |
| Makeup, dress and bouquet | [Mobile](screenshots/mobile-bride.png) | [Desktop](screenshots/desktop-bride.png) |
| Décor and notes | [Mobile](screenshots/mobile-notes.png) | [Desktop](screenshots/desktop-notes.png) |
| Review | [Mobile](screenshots/mobile-review.png) | [Desktop](screenshots/desktop-review.png) |

Full-length screenshots place the mobile action bar at the end so every field is visible. In the live phone view it stays at the bottom of the screen.
