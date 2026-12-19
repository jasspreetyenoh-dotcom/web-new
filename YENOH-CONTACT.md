# YENOH contact enquiries

Contact confirms “Your form has been submitted.” only after the existing Google Sheet acknowledges a saved row, or the private Vercel Blob store acknowledges a fallback write. Admin → Inquiries & Leads reads both; if one is unavailable, Admin warns that its list may be incomplete. Failed sends show “Message not delivered. Please try again.” and retain the form. Email is not a storage fallback.

## Verify before publishing

- Use distinct, private Preview storage (a blank Sheet with its own Apps Script deployment and secret, or a dedicated private Blob store) and synthetic data only. Never copy, list or link production records in Preview. Production can use the project's existing approved private stores. Resend is not required.
- Sheet: `ENQUIRY_SHEET_WEBHOOK_URL` and `ENQUIRY_SHEET_SECRET` (matches the Apps Script `SECRET` property). Verify the workbook is private and use `scripts/enquiries-apps-script.gs`. The server-to-server web app endpoint must require the shared secret regardless of whether its HTTPS URL is reachable.
- Blob: connect an approved **private** store in Vercel with OIDC (`BLOB_STORE_ID` supplied by Vercel), or scope the legacy server-only `BLOB_READ_WRITE_TOKEN` to it. Never connect a public store for enquiries. Keep credentials private and scoped by environment. Both providers read historical records in place; a local historical file is not imported automatically.
- Require fresh `ADMIN_PASSCODE` and `AUTH_SECRET` for this environment (recommended random values with at least 16 and 32 characters respectively; rotate any old defaults). Never place a secret in Git, chat, the browser console or a `NEXT_PUBLIC` setting.
- Optional Resend emails run only after a confirmed save and are disabled on Vercel Preview. In Production opt in with `YENOH_INQUIRY_NOTIFY=1`, a server-only `RESEND_API_KEY`, and the explicit approved `ENQUIRY_EMAILS` list (e.g. `grow@yenoh.in`). Notifications are best-effort and do not affect the user’s submit result.
- Redeploy Preview after settings change. Submit a synthetic lead; find it in authenticated Admin, update status, reload and verify it persisted. Test failure only in a disposable environment; check that unauthenticated Admin reads are denied. A passing build alone does not verify hosted storage. Do not promote a Preview deployment that points at Preview storage.

Local development/test can use a local data file only when no durable store is configured. No deployed workflow falls back to local files. Run `node --test tests/*.test.mjs` for synthetic storage tests.
