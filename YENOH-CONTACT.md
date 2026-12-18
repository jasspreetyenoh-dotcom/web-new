# YENOH contact enquiries

Every contact form enquiry is:

1. appended as a row to the Google Sheet "yenoh enquiries" in your Drive,
2. listed on **yenoh.in/admin**, read live from that same Sheet (nothing is stored on Vercel's disk),
3. emailed to **grow@yenoh.in** (sent by the Sheet's script from your Google account, reply-to = the enquirer).

The site talks to the Sheet through a Google Apps Script web app (`scripts/enquiries-apps-script.gs`):
`doPost` appends (and handles status changes / deletes from the admin page), `doGet` lists. Both reject
any request without the shared secret. No Google service account is needed.

## Sheet columns

The Sheet is "yenoh enquiries" (id in `SPREADSHEET_ID` at the top of the script); the first tab is used.
The script writes this header row itself on first use (the Sheet can start empty). Columns are matched by header name, so you can reorder them:

| Header | Filled with |
| --- | --- |
| Timestamp | time the form was sent |
| Name, Email, Phone, Company, Budget, Message | the form fields of the same name |
| Service | the project types ticked, comma-separated |
| Source page | the yenoh.in path the form was sent from (from the browser's Referer; may be blank) |
| Status | New / Contacted / In discussion / Closed (set from /admin, or type one of these) |
| ID | added by the script; the admin page uses it to update or delete the row |
| Updated | added by the script; last status change |

Don't rename or delete ID. Rows you type in by hand get an ID the next time /admin loads.

## 1. Set up the script

1. Open the "yenoh enquiries" Sheet.
2. **Extensions → Apps Script**. Delete everything in `Code.gs` and paste the whole of `scripts/enquiries-apps-script.gs`. Save.
3. Make the secret: run `openssl rand -hex 32` (or use any password generator, 40+ random characters). Keep it out of the repo and chat.
4. **Project Settings** (gear icon) → **Script properties** → **Add script property**: Property `SECRET`, Value = your secret. Save.
5. Back in the editor, pick the function **authorize** in the toolbar and click **Run**. Approve the permissions
   (Advanced → Go to project → Allow). This writes the header row and sends a test email to grow@yenoh.in.
6. **Deploy → New deployment** → gear → **Web app**. Description "YENOH enquiries", Execute as **Me**,
   Who has access **Anyone**. **Deploy**, then copy the **Web app URL** (`https://script.google.com/macros/s/…/exec`).

"Anyone" is required so Vercel can call it without a Google login; the secret is what protects it.
If you change the script later, use **Deploy → Manage deployments → Edit → Version: New version** so the URL stays the same.

## 2. Vercel environment variables

Project → Settings → Environment Variables (Production, and Preview if you test there):

| Name | Value |
| --- | --- |
| `ENQUIRY_SHEET_WEBHOOK_URL` | the Web app URL from step 6 |
| `ENQUIRY_SHEET_SECRET` | the same secret as the `SECRET` script property |
| `ADMIN_PASSCODE` | your admin passcode (8+ characters), if not already set |
| `AUTH_SECRET` | a random string (16+ characters), if not already set |

Then redeploy. Mark the two secrets as **Sensitive**.

Optional: `RESEND_API_KEY` (+ `YENOH_INQUIRY_FROM`, `ENQUIRY_EMAILS`) makes Resend send the email instead of the
Sheet, so leads still reach the inbox if Google is briefly down. Without it the Sheet sends the email.
`BLOB_READ_WRITE_TOKEN` / Vercel Blob is no longer used and can be removed.

## 3. Test

1. Submit the form on yenoh.in/contact (or a preview URL) with a clearly marked test message.
2. A new row appears in the Sheet (Status "New", Source page "/contact"), an email arrives at grow@yenoh.in, and replying goes to the test address.
3. Open yenoh.in/admin, log in: the enquiry is listed. Change its status and delete it; the Sheet row updates / disappears.

If the form shows "The form couldn't send your message…", or the admin page says it can't reach the Sheet,
check the Vercel function logs for `sheet_unauthorized` (secret mismatch) or `sheet_302`/`sheet_401`
(the deployment isn't "Anyone" access, or the URL is a `/dev` test URL instead of `/exec`).

Limits: Gmail lets Apps Script send about 100 emails a day on a free account (1,500 on Workspace).

## Development

Without the two Sheet variables, `npm run dev` stores enquiries in `data/inquiries.json` (git-ignored;
production never writes to disk). Run the fixtures with `node --test tests/*.test.mjs`.

Social cards appear only for configured URLs: `NEXT_PUBLIC_YENOH_INSTAGRAM_URL`, `NEXT_PUBLIC_YENOH_FACEBOOK_URL`,
`NEXT_PUBLIC_YENOH_YOUTUBE_URL`, `NEXT_PUBLIC_YENOH_LINKEDIN_URL`.
