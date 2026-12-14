import districtsByState from './india-districts.json';

export const DISTRICTS_BY_STATE: Record<string, string[]> = districtsByState;
export const INDIAN_STATES = Object.keys(DISTRICTS_BY_STATE);

export type IndianState = keyof typeof districtsByState;

export function getDistrictsForState(state: string): string[] {
  return DISTRICTS_BY_STATE[state] ?? [];
}
