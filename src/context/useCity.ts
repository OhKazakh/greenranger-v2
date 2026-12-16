"use client";

import { useSyncExternalStore } from "react";
import { CITIES, DEFAULT_CITY, type City } from "@/lib/cities";

const STORAGE_KEY = "gr_city";
const listeners = new Set<() => void>();
let fallback: City | null = null; // used only if localStorage cannot be written

function read(): City {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored && Object.hasOwn(CITIES, stored)) return stored as City;
  } catch {
    // storage blocked: use the fallback below
  }
  return fallback ?? DEFAULT_CITY;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export function setCity(city: City) {
  try {
    localStorage.setItem(STORAGE_KEY, city);
  } catch {
    fallback = city;
  }
  listeners.forEach((l) => l());
}

export function useCity(): City {
  return useSyncExternalStore(subscribe, read, () => DEFAULT_CITY);
}
