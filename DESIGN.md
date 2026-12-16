---
name: MY DAY Events Hall
description: Arabic wedding details form
colors:
  graphite: "#585350"
  ink: "#302c29"
  muted: "#6b635d"
  canvas: "#f8f6f2"
  paper: "#ffffff"
  rule: "#ded9d3"
  soft-rule: "#e8e4e0"
  step-track: "#e7e3de"
  step-outline: "#bcb4ac"
  placeholder: "#776f68"
  graphite-active: "#413d3a"
  loader-track: "#eae6e2"
  loader-caption: "#817a75"
  outline: "#968e86"
  error: "#9b352c"
typography:
  display-wide:
    fontFamily: "Noto Naskh Arabic, serif"
    fontSize: "2.25rem"
    fontWeight: 600
    lineHeight: 1.45
  headline-wide:
    fontFamily: "Noto Naskh Arabic, serif"
    fontSize: "1.875rem"
    fontWeight: 600
    lineHeight: 1.45
  title-wide:
    fontFamily: "Noto Naskh Arabic, serif"
    fontSize: "1.5rem"
    fontWeight: 600
    lineHeight: 1.45
  guidance:
    fontFamily: "Cairo Variable, Tahoma, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.85
  display:
    fontFamily: "Noto Naskh Arabic, serif"
    fontSize: "2rem"
    fontWeight: 600
    lineHeight: 1.45
  headline:
    fontFamily: "Noto Naskh Arabic, serif"
    fontSize: "1.75rem"
    fontWeight: 600
    lineHeight: 1.45
  title:
    fontFamily: "Noto Naskh Arabic, serif"
    fontSize: "1.375rem"
    fontWeight: 600
    lineHeight: 1.45
  body:
    fontFamily: "Cairo Variable, Tahoma, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.75
  label:
    fontFamily: "Cairo Variable, Tahoma, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 650
    lineHeight: 1.75
  loader-caption:
    fontFamily: "Cairo Variable, Tahoma, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.8
rounded:
  segment: "2px"
  sheet: "4px"
  control: "8px"
  field: "9px"
spacing:
  label: "10px"
  options: "12px"
  compact: "24px"
  questions: "26px"
components:
  button-primary:
    backgroundColor: "{colors.graphite}"
    textColor: "{colors.paper}"
    rounded: "{rounded.control}"
    padding: "10px 16px"
  button-secondary:
    textColor: "{colors.graphite}"
    padding: "10px 4px"
  text-field:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.field}"
    padding: "10px 16px"
  choice:
    backgroundColor: "{colors.paper}"
    rounded: "{rounded.field}"
  choice-selected:
    backgroundColor: "{colors.graphite}"
    textColor: "{colors.paper}"
  progress:
    textColor: "{colors.muted}"
---

# MY DAY Events Hall

## Overview

**Wedding invitation**

A single white sheet centers the hall’s crowned mark above the progress indicator and a right-aligned Arabic heading. A fine rule and a small outlined diamond separate the masthead from the questions.

- Right-to-left reading order
- Warm graphite controls
- Generous space between questions

## Colors

Use graphite for actions and selected states, ink for questions and muted brown for guidance. Reserve red for errors. Outlines are stronger than the decorative rules.

## Typography

Noto Naskh Arabic sets the page, section and review headings. At the wide breakpoint, their sizes increase to 2.25rem, 1.875rem and 1.5rem. Cairo carries all controls and answers. Empty fields align their Arabic prompts to the right. Typed values follow the direction of the text.

## Layout

The sheet fills the phone viewport with 20–24px side margins. At 44rem and above it centers on the warm canvas, with a maximum width of 44rem and 52px inside each edge. The logo spans 76–82px on phones and 96–100px on wider screens.

## Elevation & Depth

Only the wide sheet casts a soft shadow. Fine rules separate review sections.

## Shapes

Controls share a 1px stroke where outlined and a minimum height of 52px. Circular markers distinguish radio options and desktop progress steps.

## Components

- During startup the original logo sits at the center of a white viewport, 150px wide on phones, 176px on tablets and 196px on desktop. The 1px graphite rule expands symmetrically across a 120px track. «لحظات ونبدأ» sits below the rule in 14px Cairo.
- Play the full introduction once per page load. Finish the first line animation before moving the logo into the header. Keep step navigation independent and skip movement for reduced motion. Use the small rule inside the submit button while sending.
- Seven progress segments fill from right to left. On phones, the Arabic step counter sits between the segments and the current title. Wide screens show linked, labeled steps. Completed steps carry a check.
- Native radio choices share the available width equally, with نعم on the right. The chosen option carries a white check. A 2px focus outline sits 3px outside the control.
- Use the same radio treatment for تفصيل and إيجار and for في المدخل and توزيع. Optional pairs include a clear action once selected. Conditional details expand below their question over 220ms and keep focus on the selection.
- The date control uses the device calendar with an Arabic day, month and year on the closed field. Related count, name and supplier inputs can share a row on desktop. All fields stack on phones.
- Mobile actions stick above the bottom safe area. The primary action sits on the left, with back on the right. Desktop actions follow the form in normal flow.
- Review labels sit on the right and short answers on the left. Notes preserve line breaks across the full width.
- Section changes fade in over 200ms with 8px of horizontal movement following the direction of navigation. Reduced motion disables this transition.

## Do's and Don'ts

- Do keep the complete logo on white at its natural aspect ratio.
- Do preserve Arabic letter spacing and room for diacritics.
- Don’t reproduce the questionnaire’s watermark or dotted lines.
- Don’t enclose individual questions in cards.
