"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import {
  PublicShopSettings,
  FALLBACK_PUBLIC_SHOP_SETTINGS,
  fetchPublicShopSettings,
} from "@/lib/public-settings";

interface ShopSettingsContextType {
  shop: PublicShopSettings;
  fromDatabase: boolean;
  refreshShopSettings: () => Promise<PublicShopSettings | null>;
}

const ShopSettingsContext = createContext<ShopSettingsContextType>({
  shop: FALLBACK_PUBLIC_SHOP_SETTINGS,
  fromDatabase: false,
  refreshShopSettings: async () => null,
});

export function ShopSettingsProvider({
  children,
  initialSettings,
  initialFromDatabase = false,
}: {
  children: React.ReactNode;
  initialSettings?: PublicShopSettings;
  initialFromDatabase?: boolean;
}) {
  const [shop, setShop] = useState<PublicShopSettings>(
    () => initialSettings || FALLBACK_PUBLIC_SHOP_SETTINGS
  );
  const [fromDatabase, setFromDatabase] = useState<boolean>(initialFromDatabase);

  // Sync if server layout props update on soft navigation / revalidation
  useEffect(() => {
    if (initialSettings) {
      setShop(initialSettings);
      setFromDatabase(initialFromDatabase);
    }
  }, [initialSettings, initialFromDatabase]);

  // Only hydrate via API if the initial SSR payload fell back (e.g. static build page without live DB)
  useEffect(() => {
    if (initialFromDatabase) return;
    let active = true;
    fetchPublicShopSettings().then((loaded) => {
      if (loaded && active) {
        setShop(loaded);
        setFromDatabase(true);
      }
    });
    return () => {
      active = false;
    };
  }, [initialFromDatabase]);

  const refreshShopSettings = useCallback(async () => {
    const loaded = await fetchPublicShopSettings(true);
    if (loaded) {
      setShop(loaded);
      setFromDatabase(true);
    }
    return loaded;
  }, []);

  return (
    <ShopSettingsContext.Provider value={{ shop, fromDatabase, refreshShopSettings }}>
      {children}
    </ShopSettingsContext.Provider>
  );
}

export function useShopSettings() {
  return useContext(ShopSettingsContext);
}
