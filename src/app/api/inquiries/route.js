import { after } from "next/server";
import { cookies } from "next/headers";
import { isAuthorized } from "@/utils/adminAuth";
import { createInquiryHandlers } from "@/utils/inquiryHandlers.mjs";
import { enquiryStore } from "@/utils/enquiryBackends.mjs";
import { createBlobStore, hasBlobStorage } from "@/utils/inquiryStore";
import { notificationsEnabled, sendInquiryEmail } from "@/utils/inquiries.mjs";

export const runtime = "nodejs";
const handlers = createInquiryHandlers({
  getStore: () => enquiryStore({ privateBlob: hasBlobStorage() ? createBlobStore() : undefined }),
  authorized: async () => isAuthorized(await cookies()),
  notifyAfterSave: enquiry => {
    if (!notificationsEnabled()) return;
    after(async () => {
      const result = await sendInquiryEmail(enquiry);
      if (!result.ok) console.warn("Enquiry saved, email notification failed:", result.reason);
    });
  }
});
export const { GET, POST, PATCH, DELETE } = handlers;
