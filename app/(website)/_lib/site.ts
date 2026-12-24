/**
 * Company contact details and enquiry delivery. Edit this one file:
 * the header, footer, contact page and enquiry popup all read from it.
 * Leave a value as "" to hide it everywhere.
 */
export const SITE = {
  name: "RMW-HR",
  phones: ["+91 72900 02168", "+91 92205 16777"],
  /** Digits only with country code. Add a number that is on WhatsApp to show the chat link. */
  whatsapp: "",
  /** Store addresses. A button appears for each one once it is filled in. */
  appLinks: { android: "", ios: "" },
  email: "info@ritzmediaworld.com",
  address: "7th Floor, Tower A2, Corporate Park, Sector 142, Noida 201305, Uttar Pradesh, India",
  /**
   * Where enquiries are sent as a JSON POST. When empty, the form opens a
   * pre-filled WhatsApp message, or an email if there is no WhatsApp number.
   */
  enquiryEndpoint: process.env.NEXT_PUBLIC_ENQUIRY_URL ?? "",
};

export type Enquiry = {
  name: string;
  email: string;
  phone: string;
  company: string;
  teamSize: string;
  topic: string;
  message: string;
};

export type EnquiryResult = "sent" | "whatsapp" | "email";

export const mapHref = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(SITE.address)}`;
export const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, "")}`;
export const whatsappHref = (text = "Hello, I would like to know more about RMW-HR.") =>
  `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(text)}`;

/** Delivers an enquiry, or throws so the form never claims a success that did not happen. */
export async function sendEnquiry(enquiry: Enquiry): Promise<EnquiryResult> {
  if (SITE.enquiryEndpoint) {
    const response = await fetch(SITE.enquiryEndpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...enquiry, source: "website" }),
    });
    if (!response.ok) throw new Error("We could not send your enquiry. Please try again in a moment.");
    return "sent";
  }

  const text = [
    `Enquiry: ${enquiry.topic}`,
    `Name: ${enquiry.name}`,
    `Company: ${enquiry.company}`,
    `Team size: ${enquiry.teamSize}`,
    `Phone: ${enquiry.phone}`,
    `Email: ${enquiry.email}`,
    enquiry.message ? `Message: ${enquiry.message}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  if (SITE.whatsapp) {
    window.open(whatsappHref(text), "_blank", "noopener");
    return "whatsapp";
  }
  if (SITE.email) {
    window.location.href = `mailto:${SITE.email}?subject=${encodeURIComponent(`RMW-HR enquiry: ${enquiry.topic}`)}&body=${encodeURIComponent(text)}`;
    return "email";
  }
  throw new Error("Online enquiries are not switched on yet, so nothing was sent. You can still create a free account.");
}
