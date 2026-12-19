# MY DAY Events Hall

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Next.js App Router, strict TypeScript, Tailwind CSS, React Hook Form and Zod.

## Users

Arabic-speaking brides opening the hall’s link on a phone to share preferences for an upcoming wedding.

## Product Purpose

Collect 27 answers from the hall’s two questionnaire pages, the bride’s phone number and up to 5 optional follow-ups over 6 input steps. Let the bride review, correct and sign her answers in step 7. Booking and payments are outside this flow.

## Evidence on Hand

The hall provided both pages of the Arabic questionnaire and its vertical logo. Use the complete logo on white. The [field audit](FIELD-AUDIT.md) records the paper wording and the approved Libyan terminology. No receiving service was supplied.

## Product Principles

- Require the bride’s name, phone number, wedding date, guest count and child count in step 1. Collect only the count for children. Both counts accept non-negative integers, including 0.
- Place رقم الهاتف directly after اسم العروس. Use a telephone input and preserve a leading 0 or international `+` in review and submission.
- Require an independent answer to each of the 8 yes/no questions. Five reveal optional details.
- Group operational decisions ahead of personal choices. Keep the photographer and promo independent of photography restrictions.
- Give the bride’s notes and general notes separate text areas. Distinguish the chocolate details from the serving method.
- Keep برايفت immediately after the makeup artist’s name. Group the supplier and تفصيل or إيجار choice under فستان الزفاف (الفيلو).
- Preserve answers on navigation. Let the bride cancel a change or save it directly to the review.
- Require a handwritten signature after all 6 review sections before preview or submission. Let the bride clear and redraw it. Ask her to sign again if she changes a reviewed answer.
- Keep contact details, personal notes and the signature private. A local preview must be clearly distinguished from confirmed receipt.
- Use warm, respectful Arabic in the feminine voice throughout.

## Accessibility & Inclusion

Use right-to-left reading order, Western digits (0–9), visible labels, native keyboard controls, accessible errors, announced progress, reduced motion and generous mobile touch targets.
