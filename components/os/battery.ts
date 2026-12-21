"use client";

import { useEffect, useState } from "react";

// The visitor's real battery, where the browser shares it. The Battery Status
// API exists in Chromium (Chrome, Edge, Android) only; Safari and Firefox
// withhold it for privacy, so everywhere else the machine reads as a plugged-in
// Mac at 100%.
export type BatteryState = {
  // 0-100.
  level: number;
  charging: boolean;
  // False when the browser gives no reading and the values are the fallback.
  isReal: boolean;
};

export const FALLBACK_BATTERY: BatteryState = { level: 100, charging: true, isReal: false };

type BatteryManager = EventTarget & { level: number; charging: boolean };
type BatteryNavigator = Navigator & { getBattery?: () => Promise<BatteryManager> };

export const useBattery = (): BatteryState => {
  const [state, setState] = useState<BatteryState>(FALLBACK_BATTERY);

  useEffect(() => {
    const getBattery = (navigator as BatteryNavigator).getBattery;
    if (typeof getBattery !== "function") return;
    let cancelled = false;
    let manager: BatteryManager | null = null;
    const read = () => {
      if (!manager || cancelled) return;
      const level = Math.round(manager.level * 100);
      if (!Number.isFinite(level)) return;
      setState({ level: Math.min(100, Math.max(0, level)), charging: manager.charging, isReal: true });
    };
    getBattery
      .call(navigator)
      .then((battery) => {
        if (cancelled) return;
        manager = battery;
        read();
        battery.addEventListener("levelchange", read);
        battery.addEventListener("chargingchange", read);
      })
      .catch(() => {
        // Blocked by a permissions policy: keep the fallback.
      });
    return () => {
      cancelled = true;
      manager?.removeEventListener("levelchange", read);
      manager?.removeEventListener("chargingchange", read);
    };
  }, []);

  return state;
};

export const batteryStatusLines = ({ level, charging }: BatteryState): [string, string] => {
  if (!charging) return ["Power Source: Battery", level <= 20 ? "Low Battery" : "On Battery Power"];
  return ["Power Source: Power Adapter", level >= 100 ? "Battery Is Charged" : "Battery Is Charging"];
};
