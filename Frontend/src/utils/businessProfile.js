export const BUSINESS_PROFILE_STORAGE_KEY = "bizpilot-profile";
export const BUSINESS_PROFILE_CHANGE_EVENT = "bizpilot-profile-change";

export function readBusinessProfile() {
  try {
    const stored = localStorage.getItem(BUSINESS_PROFILE_STORAGE_KEY);
    if (!stored) return null;

    const profile = JSON.parse(stored);
    return profile && typeof profile === "object" && !Array.isArray(profile)
      ? profile
      : null;
  } catch (error) {
    console.error("Unable to read business profile from local storage.", error);
    return null;
  }
}

export function publishBusinessProfileDraft(profile) {
  window.dispatchEvent(
    new CustomEvent(BUSINESS_PROFILE_CHANGE_EVENT, { detail: profile })
  );
}
