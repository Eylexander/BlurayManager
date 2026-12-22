/**
 * Shared utility functions for Bluray-related components
 */

/**
 * Get localized text from an i18n text object based on locale preference
 * Falls back to available languages if preferred locale is not available
 */
export const getLocalizedText = (
  text: { "en-US"?: string; "fr-FR"?: string } | undefined,
  locale: 'en-US' | 'fr-FR'
): string => {
  if (!text) return '';
  return text[locale] || text["en-US"] || text["fr-FR"] || '';
};

/** A bluray's title in the user's language, falling back to its original title. */
export const getTitle = (
  bluray: { title: string; titles?: { "en-US"?: string; "fr-FR"?: string } },
  locale: 'en-US' | 'fr-FR'
): string => bluray.titles?.[locale] || bluray.title;

export const getLocalizedTextArray = (
  textArray: { "en-US"?: string[]; "fr-FR"?: string[] } | undefined,
  locale: 'en-US' | 'fr-FR'
): string[] => {
  if (!textArray) return [];
  return textArray[locale] || textArray["en-US"] || textArray["fr-FR"] || [];
};

/**
 * Check if a purchase date string is valid (not null, undefined, or the backend's zero date)
 * The backend returns '0001-01-01T00:00:00Z' for null dates
 */
export const isValidPurchaseDate = (dateString: string | null | undefined): boolean => {
  if (!dateString) return false;
  // Check if it's the zero date that the backend returns for null dates
  return !dateString.startsWith('0001-01-01');
};

/**
 * Format a purchase date string into a localized date string
 * Returns empty string if date is invalid
 */
export const formatPurchaseDate = (dateString: string | null | undefined): string => {
  if (!isValidPurchaseDate(dateString)) return '';
  return new Date(dateString!).toLocaleDateString();
};

/**
 * Normalize a purchase date from the backend for form input
 * Returns empty string if date is invalid or is the backend's zero date
 */
export const normalizePurchaseDateForInput = (dateString: string | null | undefined): string => {
  if (!isValidPurchaseDate(dateString)) return '';
  return dateString!.split('T')[0];
};

/**
 * Link to a title search on the user's Jellyfin server. A search rather than a
 * direct item link, since the bluray may not have been ripped to Jellyfin.
 */
export const getJellyfinSearchUrl = (baseUrl: string, title: string): string =>
  `${baseUrl.replace(/\/+$/, "")}/web/#/search?query=${encodeURIComponent(title)}`;

/** Minutes as "2h 05" */
export const formatRuntime = (minutes: number): string =>
  minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, "0")}`;
