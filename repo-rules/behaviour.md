# Behaviour notes

- Validation: `wizard.isStepValid` checks steps 2, 3, 5, and 6. It covers the app name, email syntax, effective date, consent age 13-18, at least one platform, and the owner name. `generate()` re-runs the same checks.
- Export: `getHtml` and `getMarkdown` fill a text area. The icon-only copy action shows a temporary toast through `exportStatus`. Markdown conversion loads on demand.
- Persistence: the wizard input and current step are saved to `sessionStorage` under `appPrivacyPolicyState` and `appPrivacyPolicyStep`. Each value is an envelope with a `savedAt` time. Saved input expires after 24 hours. Both keys are restored after a reload or locale switch. Start over clears both keys. Derived text is recalculated in `generate()`.
- Modals: each dialog has `role="dialog"`, `aria-modal="true"`, and a labelled title. Escape closes it, Tab stays inside it, and focus returns to the trigger. An open dialog adds `has-open-modal` to `<body>` to lock scrolling.
- `public/sw.js`: cache name `app-privacy-policy-v8`. Navigation and `/reviews-data.json` use network-first. Other same-origin assets use stale-while-revalidate. The precache holds the app shell only.
- No Tracking skips wizard step 7 (third-party services).
