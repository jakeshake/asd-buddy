/**
 * Two editions are built from this one codebase.
 * - full (sideload APK, "ASD Buddy"): everything, including the example protocol, dose calculators and guide text.
 * - play (Google Play, "ASD Companion"): a tracker. Amounts are always typed in by the parent; no dose is ever suggested.
 * Set EXPO_PUBLIC_EDITION=play when building the Play bundle.
 */
export const PLAY = process.env.EXPO_PUBLIC_EDITION === 'play';
export const APP_NAME = PLAY ? 'ASD Companion' : 'ASD Buddy';
