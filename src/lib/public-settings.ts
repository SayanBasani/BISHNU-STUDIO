export interface PublicShopSettings {
  shopName: string;
  businessName: string;
  building: string;
  street: string;
  landmark: string | null;
  cityTown: string;
  state: string;
  pinCode: string;
  contactPhone: string;
  contactEmail: string;
  openingHours: string;
  logoUrl: string | null;
  isOpen: boolean;
  closedMessage: string;
  returnPolicyNotice: string;
  returnWindowDays: number;
  customerFulfillmentNote: string | null;
  upiEnabled: boolean;
  merchantName: string;
  upiId: string;
  qrMode: "uploaded_image" | "generated_upi_id";
  uploadedQrImageUrl: string | null;
  paymentInstructions: string | null;
}

export const FALLBACK_PUBLIC_SHOP_SETTINGS: PublicShopSettings = {
  shopName: "Bishnu Studio",
  businessName: "Bishnu Studio",
  building: "12/B Station Road",
  street: "Main Market",
  landmark: "Near Town Hall & Central Post Office",
  cityTown: "Barasat",
  state: "West Bengal",
  pinCode: "700001",
  contactPhone: "9876543210",
  contactEmail: "support@bishnustudio.com",
  openingHours: "Mon-Sat 8:00 AM - 9:30 PM, Sun 10:00 AM - 4:00 PM",
  logoUrl: "/logo.png",
  isOpen: true,
  closedMessage:
    "We are currently closed for new orders. Store browsing and existing order tracking remain active.",
  returnPolicyNotice:
    "Items can be returned within 7 days of delivery. Custom printed documents and smart cards are non-returnable once produced.",
  returnWindowDays: 7,
  customerFulfillmentNote: null,
  upiEnabled: true,
  merchantName: "Bishnu Studio",
  upiId: "9735154080@slc",
  qrMode: "generated_upi_id",
  uploadedQrImageUrl: null,
  paymentInstructions: null,
};

export function normalizePublicShopSettings(raw: any): PublicShopSettings {
  if (!raw || typeof raw !== "object") {
    return FALLBACK_PUBLIC_SHOP_SETTINGS;
  }
  const shopName =
    (typeof raw.shopName === "string" && raw.shopName.trim()) ||
    (typeof raw.businessName === "string" && raw.businessName.trim()) ||
    FALLBACK_PUBLIC_SHOP_SETTINGS.shopName;

  return {
    shopName,
    businessName: shopName,
    building: raw.building || FALLBACK_PUBLIC_SHOP_SETTINGS.building,
    street: raw.street || FALLBACK_PUBLIC_SHOP_SETTINGS.street,
    landmark: raw.landmark ?? null,
    cityTown: raw.cityTown || raw.city || FALLBACK_PUBLIC_SHOP_SETTINGS.cityTown,
    state: raw.state || FALLBACK_PUBLIC_SHOP_SETTINGS.state,
    pinCode: raw.pinCode || FALLBACK_PUBLIC_SHOP_SETTINGS.pinCode,
    contactPhone: raw.contactPhone || FALLBACK_PUBLIC_SHOP_SETTINGS.contactPhone,
    contactEmail: raw.contactEmail || FALLBACK_PUBLIC_SHOP_SETTINGS.contactEmail,
    openingHours: raw.openingHours || FALLBACK_PUBLIC_SHOP_SETTINGS.openingHours,
    logoUrl: raw.logoUrl ?? FALLBACK_PUBLIC_SHOP_SETTINGS.logoUrl,
    isOpen: raw.isOpen !== undefined && raw.isOpen !== null ? Boolean(raw.isOpen) : true,
    closedMessage: raw.closedMessage || FALLBACK_PUBLIC_SHOP_SETTINGS.closedMessage,
    returnPolicyNotice:
      raw.returnPolicyNotice || FALLBACK_PUBLIC_SHOP_SETTINGS.returnPolicyNotice,
    returnWindowDays:
      typeof raw.returnWindowDays === "number"
        ? raw.returnWindowDays
        : FALLBACK_PUBLIC_SHOP_SETTINGS.returnWindowDays,
    customerFulfillmentNote: raw.customerFulfillmentNote ?? null,
    upiEnabled:
      raw.upiEnabled !== undefined && raw.upiEnabled !== null
        ? Boolean(raw.upiEnabled)
        : true,
    merchantName: raw.merchantName || shopName,
    upiId: raw.upiId || FALLBACK_PUBLIC_SHOP_SETTINGS.upiId,
    qrMode: raw.qrMode || "generated_upi_id",
    uploadedQrImageUrl: raw.uploadedQrImageUrl ?? null,
    paymentInstructions: raw.paymentInstructions ?? null,
  };
}

let inFlightShopPromise: Promise<PublicShopSettings | null> | null = null;
let cachedShopSettings: PublicShopSettings | null = null;

export async function fetchPublicShopSettings(
  forceRefresh: boolean = false
): Promise<PublicShopSettings | null> {
  if (!forceRefresh && cachedShopSettings) {
    return cachedShopSettings;
  }

  if (forceRefresh) {
    inFlightShopPromise = null;
  }

  if (!inFlightShopPromise) {
    inFlightShopPromise = fetch("/api/settings/shop", {
      cache: forceRefresh ? "no-store" : "default",
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        const payload = data?.settings || data?.shop;
        if (payload) {
          const normalized = normalizePublicShopSettings(payload);
          cachedShopSettings = normalized;
          return normalized;
        }
        return null;
      })
      .catch(() => null)
      .finally(() => {
        inFlightShopPromise = null;
      });
  }

  return await inFlightShopPromise;
}
