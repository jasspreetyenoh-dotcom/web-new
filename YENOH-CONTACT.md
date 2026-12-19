# YENOH contact enquiries

Every enquiry from the contact form on yenoh.in is saved in **Yenoh Desk** (desk.yenoh.in, repo `yenoh-desk`):

1. stored in Desk's database (Turso), so nothing depends on Vercel's disk,
2. listed on **yenoh.in/admin** and on Desk's **Enquiries** page (owner only); both read the same records,
3. emailed to **grow@yenoh.in** by Desk, and the Desk owner gets a bell notification.

yenoh.in calls Desk's `/api/enquiries` with a shared secret. If Desk can't be reached, the visitor is told to email
grow@yenoh.in directly; the form never shows a false "sent".

## Vercel settings

**yenoh.in project** (Production, and Preview if you test there):

| Name | Value |
| --- | --- |
| `DESK_API_URL` | `https://desk.yenoh.in` |
| `ENQUIRY_API_SECRET` | a long random text, 24+ characters (same as on Desk) |
| `ADMIN_PASSCODE` / `AUTH_SECRET` | if not already set (8+ / 16+ characters) |

**Desk project**: `ENQUIRY_API_SECRET` (the same text), and for the email `RESEND_API_KEY` + `MAIL_FROM`
(e.g. `Yenoh <grow@yenoh.in>`, from a domain verified in Resend). Optional `ENQUIRY_NOTIFY_EMAIL` (default grow@yenoh.in).

Mark the secrets as Sensitive, then redeploy both. Merge and deploy Desk first.

## Test

Send a clearly marked test enquiry on yenoh.in/contact. It should appear on Desk's Enquiries page and on yenoh.in/admin,
and an email should reach grow@yenoh.in. Change its status in one place and check the other, then delete it from /admin.

## Development

Without `DESK_API_URL`, `npm run dev` stores enquiries in `data/inquiries.json` (git-ignored; production never writes to disk).
To try it with Desk, run Desk on port 3100 and set `DESK_API_URL=http://localhost:3100` and the same `ENQUIRY_API_SECRET` in both.
Tests: `node --test tests/*.test.mjs`.

Social cards appear only for configured URLs: `NEXT_PUBLIC_YENOH_INSTAGRAM_URL`, `NEXT_PUBLIC_YENOH_FACEBOOK_URL`,
`NEXT_PUBLIC_YENOH_YOUTUBE_URL`, `NEXT_PUBLIC_YENOH_LINKEDIN_URL`.
