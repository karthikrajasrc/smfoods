import { useState, type FormEvent } from "react";
import { Mail, MapPin, Phone } from "lucide-react";
import Button from "../components/ui/Button";
import ScrollReveal from "../components/ui/ScrollReveal";
import { brandPhoneHref, useBrandContact } from "../context/BrandContactContext";

const field = "w-full rounded-xl border border-line bg-white px-4 py-3";

export default function Contact() {
  const { brandContact, loading, error: contactError } = useBrandContact();
  const [formError, setFormError] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    if (!brandContact.email) {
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
    window.location.href = `mailto:${brandContact.email}?${new URLSearchParams({ subject, body })}`;
  }

  return (
    <ScrollReveal className="mx-auto max-w-7xl">
    <div className="grid gap-10 px-4 py-10 md:grid-cols-2">
      <div>
        <h1 className="text-4xl font-bold text-paddy">Contact us</h1>
        <p className="mt-3 max-w-md text-muted">Questions about an order or a product? Use the contact details managed in Shopify.</p>
        <ul className="mt-8 space-y-4">
          {brandContact.phone && <li className="flex gap-3"><Phone className="text-paddy" /><a href={brandPhoneHref(brandContact.phone)}>{brandContact.phone}</a></li>}
          {brandContact.email && <li className="flex gap-3"><Mail className="text-paddy" /><a href={`mailto:${brandContact.email}`}>{brandContact.email}</a></li>}
          {brandContact.address && <li className="flex gap-3"><MapPin className="shrink-0 text-paddy" />{brandContact.address}</li>}
        </ul>
        {(loading || contactError) && <p role={contactError ? "alert" : "status"} className="mt-5 text-sm text-muted">{loading ? "Loading Shopify contact details…" : contactError}</p>}
      </div>
      <form className="space-y-4 rounded-2xl border border-line bg-white p-6" onSubmit={submit}>
        <div><label htmlFor="name" className="mb-1 block font-semibold">Name</label><input id="name" name="name" autoComplete="name" required className={field} /></div>
        <div><label htmlFor="email" className="mb-1 block font-semibold">Email</label><input id="email" name="email" type="email" autoComplete="email" required className={field} /></div>
        <div><label htmlFor="phone" className="mb-1 block font-semibold">Phone</label><input id="phone" name="phone" type="tel" autoComplete="tel" className={field} /></div>
        <div><label htmlFor="message" className="mb-1 block font-semibold">Message</label><textarea id="message" name="message" rows={5} required className={field} /></div>
        {formError && <p role="alert" className="text-sm text-red-700">{formError}</p>}
        {!loading && !brandContact.email && <p className="text-sm text-muted">The form will open your email app after a contact email is added in Shopify.</p>}
        <Button type="submit" disabled={loading || !brandContact.email}>Open email app</Button>
        <p className="text-xs text-muted">This form opens your email app; the storefront does not submit or store messages.</p>
      </form>
    </div>
    </ScrollReveal>
  );
}
