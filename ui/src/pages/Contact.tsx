import { useState, type FormEvent } from "react";
import { Facebook, Instagram, Mail, MapPin, Phone } from "lucide-react";
import Button from "../components/ui/Button";
import ScrollReveal from "../components/ui/ScrollReveal";
import { brandPhoneHref, brandWhatsAppHref, useBrandContact } from "../context/BrandContactContext";
import { WhatsAppIcon } from "../components/ui/Icons";

const field = "w-full rounded-xl border border-line bg-white px-4 py-3";

export default function Contact() {
  const {
    contactInformation,
    socialMediaInformation,
    contactLoading,
    socialMediaLoading,
    contactError,
    socialMediaError,
  } = useBrandContact();
  const [formError, setFormError] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    if (!contactInformation.email) {
      setFormError("A contact email has not been configured in Shopify.");
      return;
    }

    const formData = new FormData(event.currentTarget);
    const subject = `Store enquiry from ${String(formData.get("name") ?? "").trim()}`;
    const body = [
      `Name: ${String(formData.get("name") ?? "").trim()}`,
      `Email: ${String(formData.get("email") ?? "").trim()}`,
      `Phone: ${String(formData.get("phone") ?? "").trim()}`,
      "",
      String(formData.get("message") ?? "").trim(),
    ].join("\n");
    window.location.href = `mailto:${contactInformation.email}?${new URLSearchParams({ subject, body })}`;
  }

  const whatsappHref = brandWhatsAppHref(contactInformation.whatsapp);
  const hasContactDetails = Boolean(
    contactInformation.email || contactInformation.phone || whatsappHref || contactInformation.address,
  );
  const hasSocialLinks = Boolean(socialMediaInformation.instagram || socialMediaInformation.facebook);

  return (
    <ScrollReveal className="mx-auto max-w-7xl">
    <div className="grid gap-10 px-4 py-10 md:grid-cols-2">
      <div>
        <h1 className="text-4xl font-bold text-paddy">Contact us</h1>
        <p className="mt-3 max-w-md text-muted">Questions about an order or a product? Use the contact details managed in Shopify.</p>
        <ul className="mt-8 space-y-4">
          {contactInformation.phone && <li className="flex gap-3"><Phone className="text-paddy" /><a href={brandPhoneHref(contactInformation.phone)}>{contactInformation.phone}</a></li>}
          {contactInformation.email && <li className="flex gap-3"><Mail className="text-paddy" /><a href={`mailto:${contactInformation.email}`}>{contactInformation.email}</a></li>}
          {whatsappHref && <li className="flex gap-3"><WhatsAppIcon className="text-paddy" /><a href={whatsappHref} target="_blank" rel="noopener noreferrer">{contactInformation.whatsapp}</a></li>}
          {contactInformation.address && <li className="flex gap-3"><MapPin className="shrink-0 text-paddy" />{contactInformation.address}</li>}
        </ul>
        {contactLoading && <p role="status" className="mt-5 text-sm text-muted">Loading Shopify contact details…</p>}
        {contactError && <p role="alert" className="mt-5 text-sm text-red-700">{contactError}</p>}
        {!contactLoading && !contactError && !hasContactDetails && <p role="status" className="mt-5 text-sm text-muted">Contact details have not been added to Shopify yet.</p>}

        <div className="mt-8 flex gap-3">
          {socialMediaInformation.instagram && (
            <a href={socialMediaInformation.instagram} aria-label="Instagram" target="_blank" rel="noopener noreferrer" className="grid size-11 place-items-center rounded-full border border-line text-paddy transition hover:bg-brand-soft">
              <Instagram size={20} />
            </a>
          )}
          {socialMediaInformation.facebook && (
            <a href={socialMediaInformation.facebook} aria-label="Facebook" target="_blank" rel="noopener noreferrer" className="grid size-11 place-items-center rounded-full border border-line text-paddy transition hover:bg-brand-soft">
              <Facebook size={20} />
            </a>
          )}
        </div>
        {socialMediaLoading && <p role="status" className="mt-3 text-sm text-muted">Loading Shopify social links…</p>}
        {socialMediaError && <p role="alert" className="mt-3 text-sm text-red-700">{socialMediaError}</p>}
        {!socialMediaLoading && !socialMediaError && !hasSocialLinks && <p className="mt-3 text-sm text-muted">Social links have not been added to Shopify yet.</p>}
      </div>
      <form className="space-y-4 rounded-2xl border border-line bg-white p-6" onSubmit={submit}>
        <div><label htmlFor="name" className="mb-1 block font-semibold">Name</label><input id="name" name="name" autoComplete="name" required className={field} /></div>
        <div><label htmlFor="email" className="mb-1 block font-semibold">Email</label><input id="email" name="email" type="email" autoComplete="email" required className={field} /></div>
        <div><label htmlFor="phone" className="mb-1 block font-semibold">Phone</label><input id="phone" name="phone" type="tel" autoComplete="tel" className={field} /></div>
        <div><label htmlFor="message" className="mb-1 block font-semibold">Message</label><textarea id="message" name="message" rows={5} required className={field} /></div>
        {formError && <p role="alert" className="text-sm text-red-700">{formError}</p>}
        {!contactLoading && !contactInformation.email && <p className="text-sm text-muted">The form will open your email app after a contact email is added in Shopify.</p>}
        <Button type="submit" disabled={contactLoading || !contactInformation.email}>Open email app</Button>
        <p className="text-xs text-muted">This form opens your email app; the storefront does not submit or store messages.</p>
      </form>
    </div>
    </ScrollReveal>
  );
}
