import { INQUIRY_FALLBACK, parseInquiry } from "./inquiries.mjs";
import { validId, validStatus } from "./enquiryBackends.mjs";

const reply = (body, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
const fail = (error, status) => reply({ success: false, error }, status);
export function createInquiryHandlers({ getStore, authorized, notifyAfterSave }) {
  return {
    async POST(request) {
      let body;
      try {
        const raw = await request.text();
        if (raw.length > 16000) return fail("Your enquiry is too long.", 413);
        body = JSON.parse(raw);
      } catch { return fail("Please fill in the enquiry form.", 400); }
      if (typeof body?.website === "string" && body.website.trim()) return reply({ success: true }, 201); // Anti-spam decoy; the browser requires a saved record ID.
      const { value, error } = parseInquiry(body);
      if (error) return fail(error, 400);
      try { await getStore().insert(value); }
      catch { console.error("Enquiry save failed; check enquiry store configuration and connectivity."); return fail(INQUIRY_FALLBACK, 503); }
      try { notifyAfterSave?.(value); } catch { console.warn("Enquiry saved; notification unavailable."); }
      return reply({ success: true, id: value.id }, 201);
    },
    async GET() {
      if (!await authorized()) return fail("Unauthorized.", 401);
      try { return reply({ success: true, ...await getStore().list() }); }
      catch { return fail("Could not load enquiries.", 503); }
    },
    async PATCH(request) {
      if (!await authorized()) return fail("Unauthorized.", 401);
      const body = await request.json().catch(() => null);
      if (!validId(body?.id) || !validStatus(body.status)) return fail("Invalid enquiry or status.", 400);
      try {
        const inquiry = await getStore().update(body.id, body.status);
        return inquiry ? reply({ success: true, inquiry }) : fail("Enquiry not found.", 404);
      } catch { return fail("Could not update enquiry.", 503); }
    },
    async DELETE(request) {
      if (!await authorized()) return fail("Unauthorized.", 401);
      const id = new URL(request.url).searchParams.get("id");
      if (!validId(id)) return fail("Valid enquiry ID is required.", 400);
      try { return await getStore().remove(id) ? reply({ success: true }) : fail("Enquiry not found.", 404); }
      catch { return fail("Could not delete enquiry.", 503); }
    }
  };
}
