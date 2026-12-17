import emailjs from "@emailjs/browser";

// One EmailJS config for every lead form → invincioleads@gmail.com
const EJ_SERVICE = "service_2daf7np";
const EJ_TEMPLATE = "template_kkpre0a";
const EJ_KEY = "SvrHhhstrSZ11Wbwx";
// template_kkpre0a uses {{email}} as Reply-To; an empty one makes EmailJS reject the send (422).
const EJ_FALLBACK_REPLY_TO = "invincioleads@gmail.com";

/** Emails a lead to the team and records the Google Ads conversion. Throws if the send fails. */
export async function sendLead(title: string, name: string, phone: string) {
  await emailjs.send(EJ_SERVICE, EJ_TEMPLATE, { title, name, phone, email: EJ_FALLBACK_REPLY_TO }, EJ_KEY);
  window.gtag?.("event", "conversion", { send_to: "AW-18079951507/aN3HCOPdqtYcEJPVmK1D" });
}
