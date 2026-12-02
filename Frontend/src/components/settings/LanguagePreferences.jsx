
import { useState } from "react";
import {
  Languages,
  Palette,
  CalendarDays,
  Save,
  RotateCcw
} from "lucide-react";

import { useLanguage } from "../../context/LanguageContext";
import "./LanguagePreferences.css";

const translations = {
  English: {
    title: "Language & Preferences",
    subtitle: "Customize your dashboard language and appearance.",
    dashboardLanguage: "Dashboard Language",
    languageDescription: "Select your preferred dashboard language.",
    appearance: "Appearance",
    appearanceDescription: "Choose how your dashboard looks.",
    light: "Light Theme",
    dark: "Dark Theme",
    dateFormat: "Date Format",
    dateDescription: "Select your preferred date display format.",
    datePreview: "Preview:",
    cancel: "Cancel",
    save: "Save Changes",
    success: "Language and preferences saved successfully!",
    error: "Unable to save preferences."
  },

  Hindi: {
    title: "भाषा और प्राथमिकताएँ",
    subtitle: "अपने डैशबोर्ड की भाषा और दिखावट बदलें।",
    dashboardLanguage: "डैशबोर्ड की भाषा",
    languageDescription: "अपनी पसंदीदा डैशबोर्ड भाषा चुनें।",
    appearance: "दिखावट",
    appearanceDescription: "अपने डैशबोर्ड की थीम चुनें।",
    light: "लाइट थीम",
    dark: "डार्क थीम",
    dateFormat: "तारीख का प्रारूप",
    dateDescription: "तारीख दिखाने का पसंदीदा प्रारूप चुनें।",
    datePreview: "पूर्वावलोकन:",
    cancel: "रद्द करें",
    save: "बदलाव सेव करें",
    success: "भाषा और प्राथमिकताएँ सफलतापूर्वक सेव हो गईं!",
    error: "प्राथमिकताएँ सेव नहीं हो पाईं।"
  },

  Hinglish: {
    title: "Language aur preferences",
    subtitle: "Apne dashboard ki language aur appearance customize karein.",
    dashboardLanguage: "Dashboard ki language",
    languageDescription: "Apni preferred dashboard language select karein.",
    appearance: "Dikhavat",
    appearanceDescription: "Apne dashboard ki theme choose karein.",
    light: "Light theme",
    dark: "Dark theme",
    dateFormat: "Date ka format",
    dateDescription: "Date dikhane ka pasandeeda format select karein.",
    datePreview: "Preview:",
    cancel: "Cancel Karein",
    save: "Changes save karein",
    success: "Language aur preferences successfully save ho gayi!",
    error: "Preferences save nahi ho payi."
  }
};

function LanguagePreferences({ language = "English" }) {
  const t = translations[language] || translations.English;
  const {
    preferences,
    updatePreferences,
    savePreferences,
    cancelPreferences,
  } = useLanguage();
  const [message, setMessage] = useState("");
  const datePreview = {
    "DD/MM/YYYY": "01/11/2026",
    "MM/DD/YYYY": "11/01/2026",
    "YYYY-MM-DD": "2026-11-01",
  }[preferences.dateFormat];

  const handleChange = (name, value) => {
    updatePreferences({ [name]: value });
    setMessage("");
  };

  const handleSave = () => {
    try {
      savePreferences();
      setMessage((translations[preferences.language] || translations.English).success);
    } catch (error) {
      console.error("Unable to save language and appearance preferences.", error);
      setMessage(t.error);
    }
  };

  const handleCancel = () => {
    cancelPreferences();
    setMessage("");
  };

  return (
    <div className="language-preferences">

      {/* Section Heading */}
      <div className="section-intro">
        <div className="section-icon">
          <Languages size={22} />
        </div>

        <div>
          <h3>{t.title}</h3>
          <p>{t.subtitle}</p>
        </div>
      </div>

      {/* Language */}
      <div className="language-setting-card">

        <div className="language-setting-heading">
          <Languages size={19} />

          <div>
            <h4>{t.dashboardLanguage}</h4>
            <p>{t.languageDescription}</p>
          </div>
        </div>

        <div className="language-options">

          {["English", "Hindi", "Hinglish"].map((lang) => (
            <button
              type="button"
              key={lang}
              className={`language-option ${
                preferences.language === lang ? "active" : ""
              }`}
              onClick={() => handleChange("language", lang)}
            >
              {lang}
              {preferences.language === lang && " ✓"}
            </button>
          ))}

        </div>

      </div>

      {/* Theme */}
      <div className="language-setting-card">

        <div className="language-setting-heading">
          <Palette size={19} />

          <div>
            <h4>{t.appearance}</h4>
            <p>{t.appearanceDescription}</p>
          </div>
        </div>

        <div className="theme-options">

          <button
            type="button"
            aria-pressed={preferences.theme === "Light"}
            className={`theme-option ${
              preferences.theme === "Light" ? "active" : ""
            }`}
            onClick={() => handleChange("theme", "Light")}
          >
            <div className="theme-preview light-preview">
              <span></span>
              <span></span>
              <span></span>
            </div>

            <span>{t.light}</span>
          </button>

          <button
            type="button"
            aria-pressed={preferences.theme === "Dark"}
            className={`theme-option ${
              preferences.theme === "Dark" ? "active" : ""
            }`}
            onClick={() => handleChange("theme", "Dark")}
          >
            <div className="theme-preview dark-preview">
              <span></span>
              <span></span>
              <span></span>
            </div>

            <span>{t.dark}</span>
          </button>

        </div>

      </div>

      {/* Date Format */}
      <div className="language-setting-card">

        <div className="language-setting-heading">
          <CalendarDays size={19} />

          <div>
            <h4>{t.dateFormat}</h4>
            <p>{t.dateDescription}</p>
          </div>
        </div>

        <select
          className="date-format-select"
          value={preferences.dateFormat}
          onChange={(e) => handleChange("dateFormat", e.target.value)}
        >
          <option value="DD/MM/YYYY">
            DD/MM/YYYY (01/11/2026)
          </option>

          <option value="MM/DD/YYYY">
            MM/DD/YYYY (11/01/2026)
          </option>

          <option value="YYYY-MM-DD">
            YYYY-MM-DD (2026-11-01)
          </option>
        </select>

        <p className="date-format-preview">
          {t.datePreview} <strong>{datePreview}</strong>
        </p>
      </div>

      {/* Message */}
      {message && (
        <p className="preference-message" role="status">
          {message}
        </p>
      )}

      {/* Actions */}
      <div className="profile-actions">

        <button
          type="button"
          className="profile-cancel-btn"
          onClick={handleCancel}
        >
          <RotateCcw size={16} />
          {t.cancel}
        </button>

        <button
          type="button"
          className="profile-save-btn"
          onClick={handleSave}
        >
          <Save size={16} />
          {t.save}
        </button>

      </div>

    </div>
  );
}

export default LanguagePreferences;
