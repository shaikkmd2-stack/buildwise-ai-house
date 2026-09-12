import { useSyncExternalStore } from "react";
import type { CalculationResult } from "./calculator";
import type { DetailedResult, EstimationMethod, ManualQuantities } from "./detailed";
import type { HousePlanSnapshot } from "./house-plan";
import { LocationInfo, NATIONAL_LOCATION, resolveLocation } from "./locations-data";
import { DEFAULT_LOCATION_ID, type CustomRates, type MaterialId } from "./materials";
import { getLastPriceUpdateTime, refreshPriceUpdateTimestamp } from "./pricing-service";

/**
 * In-memory session state shared between the calculator, the materials
 * dashboard and the results page.
 *
 * Nothing is persisted and nothing is pre-seeded: a fresh session starts empty,
 * with no custom rates, no manual quantities and no results.
 */

export interface SessionState {
  locationId: string;
  selectedLocation: LocationInfo;
  customRates: CustomRates;
  manualQuantities: ManualQuantities;
  method: EstimationMethod;
  quickResult: CalculationResult | null;
  detailedResult: DetailedResult | null;
  housePlan: HousePlanSnapshot | null;
  lastPriceUpdate: string;
}

function blankState(): SessionState {
  return {
    locationId: DEFAULT_LOCATION_ID,
    selectedLocation: NATIONAL_LOCATION,
    customRates: {},
    manualQuantities: {},
    method: "quick",
    quickResult: null,
    detailedResult: null,
    housePlan: null,
    lastPriceUpdate: getLastPriceUpdateTime(),
  };
}

let state: SessionState = blankState();
const listeners = new Set<() => void>();

function emit() {
  state = { ...state };
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const serverSnapshot = blankState();

export function getSessionState(): SessionState {
  return state;
}

export function useSessionState(): SessionState {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => serverSnapshot,
  );
}

/* ----------------------------- results ----------------------------- */

export function setCalculationResult(result: CalculationResult | null) {
  state.quickResult = result;
  if (result) state.detailedResult = null;
  state.method = "quick";
  emit();
}

export function setDetailedResult(result: DetailedResult | null) {
  state.detailedResult = result;
  if (result) state.quickResult = null;
  state.method = "detailed";
  emit();
}

export function getCalculationResult(): CalculationResult | null {
  return state.quickResult;
}

export function useCalculationResult(): CalculationResult | null {
  return useSessionState().quickResult;
}

export function useDetailedResult(): DetailedResult | null {
  return useSessionState().detailedResult;
}

/* --------------------------- house plan ---------------------------- */

export function setHousePlan(plan: HousePlanSnapshot | null) {
  state.housePlan = plan;
  emit();
}

export function useHousePlan(): HousePlanSnapshot | null {
  return useSessionState().housePlan;
}

/* --------------------------- location ------------------------------ */

export function setSelectedLocation(location: LocationInfo) {
  state.selectedLocation = location;
  state.locationId = location.id;
  emit();
}

export function setLocationId(locationId: string) {
  state.locationId = locationId;
  state.selectedLocation = resolveLocation(locationId);
  emit();
}

export function useLocationId(): string {
  return useSessionState().locationId;
}

export function useSelectedLocation(): LocationInfo {
  return useSessionState().selectedLocation;
}

export function refreshMarketPrices() {
  const newTimestamp = refreshPriceUpdateTimestamp();
  state.lastPriceUpdate = newTimestamp;
  emit();
}

export function useLastPriceUpdate(): string {
  return useSessionState().lastPriceUpdate;
}

/* -------------------------- custom rates --------------------------- */

export function setCustomRate(materialId: MaterialId, rate: number) {
  state.customRates = { ...state.customRates, [materialId]: rate };
  emit();
}

export function clearCustomRate(materialId: MaterialId) {
  const next = { ...state.customRates };
  delete next[materialId];
  state.customRates = next;
  emit();
}

export function clearAllCustomRates() {
  state.customRates = {};
  emit();
}

export function useCustomRates(): CustomRates {
  return useSessionState().customRates;
}

/* ------------------------ manual quantities ------------------------ */

export function setManualQuantity(materialId: MaterialId, quantity: number) {
  state.manualQuantities = { ...state.manualQuantities, [materialId]: quantity };
  emit();
}

export function clearManualQuantity(materialId: MaterialId) {
  const next = { ...state.manualQuantities };
  delete next[materialId];
  state.manualQuantities = next;
  emit();
}

export function useManualQuantities(): ManualQuantities {
  return useSessionState().manualQuantities;
}

/* ------------------------------ reset ------------------------------ */

/**
 * Clears absolutely everything: location choice, custom rates, manual
 * quantities, the chosen method and both results. A new calculation starts
 * genuinely blank.
 */
export function resetSession() {
  state = blankState();
  emit();
}
