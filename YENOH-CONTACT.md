# YENOH contact enquiries

Every enquiry from the contact form on yenoh.in is:

1. saved as a private file in **Vercel Blob** storage (one file per enquiry; nothing on the server's disk),
2. listed on **yenoh.in/admin**, where you can change its status or delete it,
3. emailed to **grow@yenoh.in** through Resend (reply-to = the person who sent it).

The visitor sees "sent" only once the enquiry is stored or has reached the inbox; otherwise they are asked to email grow@yenoh.in directly.

## Vercel settings (yenoh.in project)

1. **Storage → Create → Blob**, name it e.g. `yenoh-enquiries`, and connect it to this project (Production and Preview).
   Vercel adds `BLOB_READ_WRITE_TOKEN` by itself. Files are written as private, so they can't be opened by URL.
2. **Settings → Environment Variables**:

| Name | Value |
| --- | --- |
| `RESEND_API_KEY` | a Resend API key with sending access (yenoh.in verified in Resend) |
| `YENOH_INQUIRY_FROM` | optional, default `YENOH Website <grow@yenoh.in>` |
| `ENQUIRY_EMAILS` | optional, comma-separated recipients, default `grow@yenoh.in` |
| `ADMIN_PASSCODE` / `AUTH_SECRET` | if not already set (8+ / 16+ characters) |

Then redeploy.

## Test

Send a clearly marked test enquiry on yenoh.in/contact. It appears on yenoh.in/admin and an email reaches grow@yenoh.in;
replying goes to the test address. Change its status, then delete it.

## Later: Yenoh Desk

Sending enquiries to desk.yenoh.in as well is built but parked until Claude has GitHub access to `yenoh-desk`.

## Development

Without `BLOB_READ_WRITE_TOKEN`, `npm run dev` stores enquiries in `data/inquiries.json` (git-ignored). Tests: `node --test tests/*.test.mjs`.

Social cards appear only for configured URLs: `NEXT_PUBLIC_YENOH_INSTAGRAM_URL`, `NEXT_PUBLIC_YENOH_FACEBOOK_URL`,
`NEXT_PUBLIC_YENOH_YOUTUBE_URL`, `NEXT_PUBLIC_YENOH_LINKEDIN_URL`.
