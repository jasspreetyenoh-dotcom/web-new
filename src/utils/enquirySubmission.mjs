// Public constants and receipt handling shared by Contact and Join as Creative.
export const JOIN_CREATIVE_TYPE = "Join as Creative";
export const ENQUIRY_RETRY_MESSAGE = "Message not delivered. Please try again.";

export function hasSavedEnquiry(response, payload) {
  return response.status === 201 && payload?.success === true &&
    typeof payload.id === "string" && /^inq_[a-zA-Z0-9_-]{1,100}$/.test(payload.id);
}

export function enquiryFailureMessage(response, payload) {
  if ((response.status === 400 || response.status === 413) && typeof payload?.error === "string" && payload.error) {
    return payload.error;
  }
  return ENQUIRY_RETRY_MESSAGE;
}

export function isCreativeApplication(inquiry) {
  return Array.isArray(inquiry?.projectTypes) && inquiry.projectTypes.includes(JOIN_CREATIVE_TYPE);
}
