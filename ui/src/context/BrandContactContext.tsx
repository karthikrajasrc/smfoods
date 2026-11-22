import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { getContactInformation, type ContactInformation } from "../services/shopify/contactService";
import { getSocialMediaInformation, type SocialMediaInformation } from "../services/shopify/socialMediaService";

const emptyContact: ContactInformation = { email: "", phone: "", whatsapp: "", address: "" };
const emptySocialMedia: SocialMediaInformation = { facebook: "", instagram: "" };

const BrandContactContext = createContext<{
  contactInformation: ContactInformation;
  socialMediaInformation: SocialMediaInformation;
  contactLoading: boolean;
  socialMediaLoading: boolean;
  contactError: string;
  socialMediaError: string;
} | null>(null);

export function BrandContactProvider({ children }: { children: ReactNode }) {
  const [contactInformation, setContactInformation] = useState(emptyContact);
  const [socialMediaInformation, setSocialMediaInformation] = useState(emptySocialMedia);
  const [contactLoading, setContactLoading] = useState(true);
  const [socialMediaLoading, setSocialMediaLoading] = useState(true);
  const [contactError, setContactError] = useState("");
  const [socialMediaError, setSocialMediaError] = useState("");

  useEffect(() => {
    let active = true;
    getContactInformation()
      .then((contact) => {
        if (active) setContactInformation(contact);
      })
      .catch((cause: unknown) => {
        console.error("Could not load Shopify contact information:", cause);
        if (active) setContactError(cause instanceof Error ? cause.message : "Could not load Shopify contact information.");
      })
      .finally(() => {
        if (active) setContactLoading(false);
      });
    getSocialMediaInformation()
      .then((socialMedia) => {
        if (active) setSocialMediaInformation(socialMedia);
      })
      .catch((cause: unknown) => {
        console.error("Could not load Shopify social media information:", cause);
        if (active) setSocialMediaError(cause instanceof Error ? cause.message : "Could not load Shopify social media information.");
      })
      .finally(() => {
        if (active) setSocialMediaLoading(false);
      });
    return () => { active = false; };
  }, []);

  return (
    <BrandContactContext.Provider value={{
      contactInformation,
      socialMediaInformation,
      contactLoading,
      socialMediaLoading,
      contactError,
      socialMediaError,
    }}>
      {children}
    </BrandContactContext.Provider>
  );
}

export function useBrandContact() {
  const context = useContext(BrandContactContext);
  if (!context) throw new Error("useBrandContact must be used within a BrandContactProvider.");
  return context;
}

export function brandPhoneHref(phone: string) {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}

export function brandWhatsAppHref(phone: string) {
  const number = phone.replace(/\D/g, "");
  return number ? `https://wa.me/${number}` : "";
}
