export const CUSTOMER_PROFILE_STORAGE_KEY = "hardi-customer-profile";

export type CustomerProfile = {
  name: string;
  phone: string;
};

export const DEFAULT_CUSTOMER_PROFILE: CustomerProfile = {
  name: "Tamu Dom Social Hub",
  phone: "",
};

export function getCustomerProfile(): CustomerProfile {
  try {
    const saved = window.localStorage.getItem(CUSTOMER_PROFILE_STORAGE_KEY);
    if (!saved) return DEFAULT_CUSTOMER_PROFILE;

    const parsed: unknown = JSON.parse(saved);
    if (!parsed || typeof parsed !== "object") return DEFAULT_CUSTOMER_PROFILE;

    const value = parsed as Partial<CustomerProfile>;
    return {
      name: typeof value.name === "string" && value.name.trim() ? value.name : DEFAULT_CUSTOMER_PROFILE.name,
      phone: typeof value.phone === "string" ? value.phone : "",
    };
  } catch {
    return DEFAULT_CUSTOMER_PROFILE;
  }
}

export function saveCustomerProfile(profile: CustomerProfile): boolean {
  try {
    window.localStorage.setItem(CUSTOMER_PROFILE_STORAGE_KEY, JSON.stringify({
      name: profile.name.trim() || DEFAULT_CUSTOMER_PROFILE.name,
      phone: profile.phone.trim(),
    }));
    return true;
  } catch {
    return false;
  }
}
