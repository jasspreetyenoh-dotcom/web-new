# YENOH contact enquiries

Production sends enquiries to grow@yenoh.in. The sender's address is used only as the reply-to. Vercel Functions must not use the project checkout as durable storage. On Vercel the shared inbox is the source of truth for new enquiries; the existing admin file list is not synchronized with it.

1. Verify the sending domain in Resend and set the server-only, sending-restricted RESEND_API_KEY in the relevant Vercel environment. The default From is YENOH Website <grow@yenoh.in>; optionally set YENOH_INQUIRY_FROM to a different verified sender. Never commit or share the key.
2. Before publishing, submit one clearly marked enquiry in an approved preview. Verify it arrives at grow@yenoh.in and the reply-to is the test sender.
3. Social cards appear only for configured URLs: NEXT_PUBLIC_YENOH_INSTAGRAM_URL, NEXT_PUBLIC_YENOH_FACEBOOK_URL, NEXT_PUBLIC_YENOH_YOUTUBE_URL, NEXT_PUBLIC_YENOH_LINKEDIN_URL. Use verified profile URLs.
4. Missing configuration or provider failure returns a friendly message with the direct email address, rather than a false success.

Run the non-sending fixtures with node --test tests/inquiries.test.mjs. Development keeps the file workflow. A different production host can opt into file-only storage via YENOH_INQUIRY_MODE=file and YENOH_INQUIRY_DATA_DIR pointed at a mounted durable volume.

Client enquiries are also added to the Leads page in Yenoh Desk when LEADS_SECRET is set here and on the Desk project (the same value). "Join as Creative" applications are not sent to Desk. If Desk cannot be reached, the enquiry is still saved and emailed as above, and the reason is written to the Vercel logs.
