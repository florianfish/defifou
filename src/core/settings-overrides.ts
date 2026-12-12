/**
 * Surcharges de calibrage : `household.settings` ne stocke que ce qui diffère des défauts.
 * Les défauts viennent toujours de `DEFAULT_SETTINGS` (jamais de valeurs en dur ici).
 */
import { DEFAULT_SETTINGS, type HouseholdSettings } from './settings'

function sameValue(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false
  if (Array.isArray(a) !== Array.isArray(b)) return false
  const ka = Object.keys(a)
  const kb = Object.keys(b)
  if (ka.length !== kb.length) return false
  return ka.every((k) => sameValue((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]))
}

/**
 * Surcharges à stocker dans `household.settings` : uniquement les clés dont la valeur
 * diffère des défauts. La fusion de `resolveSettings` étant superficielle, une clé
 * composée (`gains`, `screenMinutes`…) est stockée en entier dès qu'une sous-valeur change.
 */
export function computeOverrides(settings: HouseholdSettings): Partial<HouseholdSettings> {
  const overrides: Partial<HouseholdSettings> = {}
  for (const key of Object.keys(DEFAULT_SETTINGS) as (keyof HouseholdSettings)[]) {
    if (!sameValue(settings[key], DEFAULT_SETTINGS[key])) {
      Object.assign(overrides, { [key]: settings[key] })
    }
  }
  return overrides
}

/** Réglages modifiables depuis l'écran « Réglages du foyer » (forme à plat, pratique pour un formulaire). */
export interface Calibration {
  gain1: number
  gain2: number
  gain3: number
  graceDays: number
  decayPerDay: number
  screen1: number
  screen2: number
  screen3: number
  screenDailyCap: number
}

export function toCalibration(s: HouseholdSettings): Calibration {
  return {
    gain1: s.gains[1],
    gain2: s.gains[2],
    gain3: s.gains[3],
    graceDays: s.graceDays,
    decayPerDay: s.decayPerDay,
    screen1: s.screenMinutes[1],
    screen2: s.screenMinutes[2],
    screen3: s.screenMinutes[3],
    screenDailyCap: s.screenDailyCap,
  }
}

/** Applique un calibrage aux réglages actuels (les clés non éditables sont conservées). */
export function applyCalibration(s: HouseholdSettings, c: Calibration): HouseholdSettings {
  return {
    ...s,
    gains: { 1: c.gain1, 2: c.gain2, 3: c.gain3 },
    graceDays: c.graceDays,
    decayPerDay: c.decayPerDay,
    screenMinutes: { 1: c.screen1, 2: c.screen2, 3: c.screen3 },
    screenDailyCap: c.screenDailyCap,
  }
}
