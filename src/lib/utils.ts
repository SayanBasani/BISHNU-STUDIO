import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(timestamp: number | Date): string {
  const date = typeof timestamp === "number" ? new Date(timestamp) : timestamp;
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

const ORDER_REF_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

export function generateOrderReference(): string {
  const date = new Date();
  const year = date.getFullYear().toString().slice(-2);
  const month = (date.getMonth() + 1).toString().padStart(2, "0");
  const bytes = new Uint8Array(8);
  globalThis.crypto.getRandomValues(bytes);
  let suffix = "";
  for (let i = 0; i < bytes.length; i++) {
    suffix += ORDER_REF_ALPHABET[bytes[i] % ORDER_REF_ALPHABET.length];
  }
  return `BS-${year}${month}-${suffix}`;
}

export function formatPaymentMethod(method?: string | null): string {
  if (!method || typeof method !== "string" || method.trim() === "") {
    return "Not recorded";
  }
  const normalized = method.toLowerCase().trim();
  switch (normalized) {
    case "cash_on_collection":
      return "Cash on Collection";
    case "cash_on_delivery":
    case "cod":
      return "Cash on Delivery";
    case "upi_mock":
    case "upi":
      return "UPI";
    case "online":
      return "Online Payment";
    case "card":
      return "Card";
    default:
      return normalized
        .split(/[_\s]+/)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(" ");
  }
}

export function getPaymentMethodBadgeClass(method?: string | null): string {
  if (!method || typeof method !== "string") {
    return "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700";
  }
  const normalized = method.toLowerCase().trim();
  switch (normalized) {
    case "cash_on_collection":
    case "cash_on_delivery":
    case "cod":
      return "bg-blue-50 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 border-blue-200 dark:border-blue-900";
    case "upi_mock":
    case "upi":
      return "bg-purple-50 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300 border-purple-200 dark:border-purple-900";
    case "online":
    case "card":
      return "bg-cyan-50 text-cyan-800 dark:bg-cyan-950/60 dark:text-cyan-300 border-cyan-200 dark:border-cyan-900";
    default:
      return "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700";
  }
}

export function formatCompactDateTime(
  timestamp: number | Date | string | null | undefined
): string {
  if (!timestamp) return "N/A";
  const date =
    typeof timestamp === "number" || typeof timestamp === "string"
      ? new Date(timestamp)
      : timestamp;
  if (isNaN(date.getTime())) return "N/A";

  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();

  let hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, "0");
  const ampm = hours >= 12 ? "PM" : "AM";
  hours = hours % 12;
  hours = hours ? hours : 12;
  const formattedHours = String(hours).padStart(2, "0");

  return `${day}/${month}/${year}, ${formattedHours}:${minutes} ${ampm}`;
}

export function formatCompactPaymentMethod(method?: string | null): string {
  if (!method || typeof method !== "string" || method.trim() === "") {
    return "Not recorded";
  }
  const normalized = method.toLowerCase().trim();
  switch (normalized) {
    case "cash_on_collection":
      return "Cash";
    case "cash_on_delivery":
    case "cod":
      return "COD";
    case "upi_mock":
    case "upi":
      return "UPI";
    case "online":
    case "card":
      return "Online";
    default:
      return normalized
        .split(/[_\s]+/)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(" ");
  }
}

const SERVICE_OPTION_LABELS: Record<string, string> = {
  // PVC Card document types
  aadhaar: "Aadhaar Card",
  pan: "PAN Card",
  dl: "Driving Licence",
  voter: "Voter ID Card",
  ration: "Ration Card",
  other: "Custom ID Card",

  // Photo sizes
  passport: "Passport Size (35 × 45 mm)",
  stamp_size: "Stamp Size (25 × 30 mm)",
  "4x6": "4 × 6 in Studio Print",
  "5x7": "5 × 7 in Studio Portrait",
  a4_photo: "A4 Studio Enlargement",

  // Photo finishes
  glossy: "Ultra High Gloss",
  matte: "Matte Silk",

  // Document printing options
  a4: "A4",
  a3: "A3",
  legal: "Legal",
  bw: "Black & White",
  color: "Full Color",
  single: "Single Sided",
  double: "Double Sided",

  // Lamination sizes
  a4_glossy: "A4 Thermal Glossy (125 Micron)",
  a4_matte: "A4 Premium Matte (250 Micron)",
  id_card: "ID Card / Badge Pouch",
  legal_glossy: "Legal Size Glossy",
  a3_glossy: "A3 Heavy Duty Glossy",
};

export function formatServiceOptionLabel(key?: string | null): string {
  if (!key || typeof key !== "string" || key.trim() === "") {
    return "Standard";
  }
  const normalized = key.toLowerCase().trim();
  if (SERVICE_OPTION_LABELS[normalized]) {
    return SERVICE_OPTION_LABELS[normalized];
  }
  return normalized
    .split(/[_\s-]+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export function formatCountLabel(
  count: number,
  singular: string,
  plural?: string
): string {
  const safeCount = Number.isFinite(count) ? count : 0;
  const word = safeCount === 1 ? singular : plural ?? `${singular}s`;
  return `${safeCount} ${word}`;
}

export function formatLandmark(landmark?: string | null): string | null {
  if (!landmark || typeof landmark !== "string") return null;
  const cleaned = landmark.trim().replace(/^(?:near\s+)+/i, "Near ");
  if (!cleaned) return null;
  if (
    /^(near|opposite|opp\.?|behind|beside|next\s+to|in\s+front\s+of|at|above|below)\b/i.test(
      cleaned
    )
  ) {
    return cleaned;
  }
  return `Near ${cleaned}`;
}

export function formatPaymentStatusLabel(status?: string | null): string {
  if (!status || typeof status !== "string" || status.trim() === "") {
    return "Unpaid";
  }
  const normalized = status.toLowerCase().trim();
  const labels: Record<string, string> = {
    unpaid: "Unpaid",
    pending: "Pending",
    pending_verification: "Pending Verification",
    paid: "Paid",
    verified: "Verified",
    failed: "Failed",
    rejected: "Rejected",
    partially_refunded: "Partially Refunded",
    refunded: "Refunded",
    cod: "Pay on Delivery",
  };
  if (labels[normalized]) return labels[normalized];
  return normalized
    .split(/[_\s-]+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export function formatSpecKeyLabel(key: string): string {
  return key
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export function formatOrderItemTitle(item: {
  itemType?: string | null;
  productName?: string | null;
  itemTitle?: string | null;
  configuration?: Record<string, any> | null;
}): string {
  const cfg = item.configuration || {};
  if (item.itemType === "pvc_card") {
    const doc = cfg.documentType ? `${formatServiceOptionLabel(cfg.documentType)} ` : "";
    return `${doc}PVC Smart Card`.trim();
  }
  if (item.itemType === "document_print") {
    const parts = [
      cfg.paperSize ? formatServiceOptionLabel(cfg.paperSize) : null,
      cfg.printMode ? formatServiceOptionLabel(cfg.printMode) : null,
    ].filter(Boolean);
    return parts.length > 0 ? `Document Printing (${parts.join(", ")})` : "Document Printing";
  }
  if (item.itemType === "lamination") {
    const size = cfg.laminationSize ? ` (${formatServiceOptionLabel(cfg.laminationSize)})` : "";
    return `Document Lamination${size}`;
  }
  if (item.itemType === "photo_print") {
    const size = cfg.photoSize ? ` (${formatServiceOptionLabel(cfg.photoSize)})` : "";
    return `Photo Studio Print${size}`;
  }
  return (
    item.productName ||
    item.itemTitle ||
    cfg.productName ||
    (item.itemType === "product"
      ? "Product details unavailable (historical item)"
      : formatSpecKeyLabel(item.itemType || "Order Item"))
  );
}


