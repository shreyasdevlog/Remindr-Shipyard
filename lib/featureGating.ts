// Feature gating configuration for Pro subscription

export type SnoozePreset = '15m' | '1h' | 'tonight' | 'tomorrow';
export type RecurrenceRule = 'none' | 'daily' | 'weekdays' | 'weekly';

export interface FeatureGatingConfig {
  snoozePresets: {
    free: SnoozePreset[];
    pro: SnoozePreset[];
  };
  recurrenceRules: {
    free: RecurrenceRule[];
    pro: RecurrenceRule[];
  };
}

export const featureGating: FeatureGatingConfig = {
  snoozePresets: {
    free: ['15m', '1h'],
    pro: ['15m', '1h', 'tonight', 'tomorrow'],
  },
  recurrenceRules: {
    free: ['none', 'daily'],
    pro: ['none', 'daily', 'weekdays', 'weekly'],
  },
};

export function getAvailableSnoozePresets(isPro: boolean): SnoozePreset[] {
  return isPro ? featureGating.snoozePresets.pro : featureGating.snoozePresets.free;
}

export function getAvailableRecurrenceRules(isPro: boolean): RecurrenceRule[] {
  return isPro ? featureGating.recurrenceRules.pro : featureGating.recurrenceRules.free;
}

export function isSnoozePresetLocked(preset: SnoozePreset, isPro: boolean): boolean {
  const available = getAvailableSnoozePresets(isPro);
  return !available.includes(preset);
}

export function isRecurrenceRuleLocked(rule: RecurrenceRule, isPro: boolean): boolean {
  const available = getAvailableRecurrenceRules(isPro);
  return !available.includes(rule);
}
