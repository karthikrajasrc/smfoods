import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { getStoreContact, type StoreContact } from "../services/shopify/storeContactService";

const emptyContact: StoreContact = {
  phone: "",
  email: "",
  address: "",
  facebook: "",
  instagram: "",
};

const BrandContactContext = createContext<{
  brandContact: StoreContact;
  loading: boolean;
  error: string;
} | null>(null);

export function BrandContactProvider({ children }: { children: ReactNode }) {
  const [brandContact, setBrandContact] = useState(emptyContact);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getStoreContact()
      .then((contact) => {
        if (active) setBrandContact(contact);
      })
      .catch((cause: unknown) => {
        console.error("Could not load brand contact settings:", cause);
        if (active) setError(cause instanceof Error ? cause.message : "Could not load Shopify contact details.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  return (
    <BrandContactContext.Provider value={{ brandContact, loading, error }}>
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
  return `https://wa.me/${phone.replace(/\D/g, "")}`;
}
