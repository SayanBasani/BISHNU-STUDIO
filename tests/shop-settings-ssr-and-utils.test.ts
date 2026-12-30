import { describe, it, expect } from "vitest";
import {
  formatLandmark,
  formatOrderItemTitle,
  formatPaymentStatusLabel,
  formatServiceOptionLabel,
  formatCountLabel,
} from "@/lib/utils";
import { normalizePublicShopSettings } from "@/lib/public-settings";
import { getPublicShopSettingsSSR } from "@/lib/business";
import { invalidateShopSettingsCache } from "@/lib/settings";

describe("UI Formatting & SSR Shop Settings Helpers", () => {
  it("formatLandmark avoids duplicate 'Near Near' prefixes and respects existing prepositions", () => {
    expect(formatLandmark(null)).toBeNull();
    expect(formatLandmark("   ")).toBeNull();
    expect(formatLandmark("Near Town Hall & Central Post Office")).toBe(
      "Near Town Hall & Central Post Office"
    );
    expect(formatLandmark("Near Near Town Hall & Central Post Office")).toBe(
      "Near Town Hall & Central Post Office"
    );
    expect(formatLandmark("Opposite Town Post Office")).toBe("Opposite Town Post Office");
    expect(formatLandmark("Behind SBI Main Branch")).toBe("Behind SBI Main Branch");
    expect(formatLandmark("Clock Tower")).toBe("Near Clock Tower");
  });

  it("formatServiceOptionLabel & formatCountLabel produce human-readable copy and grammar", () => {
    expect(formatServiceOptionLabel("aadhaar")).toBe("Aadhaar Card");
    expect(formatServiceOptionLabel("4x6")).toBe("4 × 6 in Studio Print");
    expect(formatServiceOptionLabel("glossy")).toBe("Ultra High Gloss");
    expect(formatServiceOptionLabel("a4_matte")).toBe("A4 Premium Matte (250 Micron)");
    expect(formatCountLabel(1, "sheet")).toBe("1 sheet");
    expect(formatCountLabel(2, "sheet")).toBe("2 sheets");
    expect(formatCountLabel(1, "copy", "copies")).toBe("1 copy");
    expect(formatCountLabel(3, "copy", "copies")).toBe("3 copies");
    expect(formatServiceOptionLabel("bw")).toBe("Black & White");
    expect(formatPaymentStatusLabel("refunded")).toBe("Refunded");
    expect(formatPaymentStatusLabel("partially_refunded")).toBe("Partially Refunded");
    expect(
      formatOrderItemTitle({
        itemType: "document_print",
        configuration: { paperSize: "a4", printMode: "bw" },
      })
    ).toBe("Document Printing (A4, Black & White)");
    expect(
      formatOrderItemTitle({
        itemType: "product",
        productName: "JK Copier A4 Paper Ream (75 GSM, 500 Sheets)",
      })
    ).toBe("JK Copier A4 Paper Ream (75 GSM, 500 Sheets)");
  });

  it("normalizePublicShopSettings handles legacy city field and populates defaults", () => {
    const normalized = normalizePublicShopSettings({
      shopName: "Custom Print Hub",
      city: "Kolkata",
      landmark: "Opposite Park",
      isOpen: false,
    });
    expect(normalized.shopName).toBe("Custom Print Hub");
    expect(normalized.businessName).toBe("Custom Print Hub");
    expect(normalized.cityTown).toBe("Kolkata");
    expect(normalized.landmark).toBe("Opposite Park");
    expect(normalized.isOpen).toBe(false);
  });

  it("getPublicShopSettingsSSR loads authoritative DB settings without client mount fetch", async () => {
    invalidateShopSettingsCache();
    const res = await getPublicShopSettingsSSR();
    expect(res.fromDatabase).toBe(true);
    expect(res.settings.shopName.length).toBeGreaterThan(0);
    expect(res.settings.pinCode).toMatch(/^\d{6}$/);
  });
});
