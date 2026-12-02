import { useState } from "react";
import Field from "./Field.jsx";
import { User, Mail, Lock, Eye, EyeOff, Chat as WhatsApp, Arrow } from "./icons.jsx";
import { useAppTranslations } from "./context/LanguageContext";

const isValidMobileNumber = (number) => /^[6-9]\d{9}$/.test(number);

export default function SignUp({ onSignIn, onAccountCreated }) {
  const t = useAppTranslations().auth;
  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", whatsapp: "", password: "" });
  const [show, setShow] = useState(false);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [verificationNotice, setVerificationNotice] = useState("");

  const set = (key) => (e) => {
    const value = key === "whatsapp" ? e.target.value.replace(/\D/g, "").slice(0, 10) : e.target.value;
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
    if (key === "whatsapp") setVerificationNotice("");
  };

  const validate = () => {
    const e = {};
    if (!form.firstName.trim()) e.firstName = t.enterFirstName;
    if (!form.lastName.trim()) e.lastName = t.enterLastName;
    if (!form.email.trim()) e.email = t.enterEmailRequired;
    else if (!/^\S+@\S+\.\S+$/.test(form.email)) e.email = t.validEmail;
    if (!form.whatsapp) e.whatsapp = t.enterWhatsapp;
    else if (!isValidMobileNumber(form.whatsapp)) e.whatsapp = t.validMobile;
    if (!form.password) e.password = t.createPassword;
    else if (form.password.length < 8) e.password = t.passwordMin;
    return e;
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) return;
    setLoading(true);
    await new Promise((r) => setTimeout(r, 900));
    setLoading(false);
    onAccountCreated?.();
  };

  return (
    <>
      <h2 className="text-center text-2xl font-bold tracking-tight text-brand-900">{t.createAccount}</h2>
      <p className="mb-3 mt-1 text-center text-sm text-muted">{t.signUpSteps[0]}</p>

      <form onSubmit={handleSubmit} noValidate>
        <div className="mb-2 grid gap-2 sm:grid-cols-2">
          <Field
            id="firstName" label={t.firstName} icon={User} autoComplete="given-name"
            placeholder={t.firstName} value={form.firstName} onChange={set("firstName")} error={errors.firstName}
          />
          <Field
            id="lastName" label={t.lastName} icon={User} autoComplete="family-name"
            placeholder={t.lastName} value={form.lastName} onChange={set("lastName")} error={errors.lastName}
          />
        </div>

        <Field
          className="mb-2" id="email" label={t.email} icon={Mail} type="email" autoComplete="email"
          placeholder={t.enterEmail} value={form.email} onChange={set("email")} error={errors.email}
        />

        <Field
          className="mb-2" id="whatsapp" label={t.whatsapp} icon={WhatsApp} prefix="+91"
          type="tel" inputMode="numeric" autoComplete="tel-national" required
          placeholder={t.enterWhatsapp} value={form.whatsapp} onChange={set("whatsapp")} error={errors.whatsapp}
          trailing={
            <button
              type="button"
              disabled={!form.whatsapp}
              onClick={() => {
                if (!isValidMobileNumber(form.whatsapp)) {
                  setErrors((current) => ({
                    ...current,
                    whatsapp: t.validMobile,
                  }));
                  setVerificationNotice("");
                  return;
                }
                setVerificationNotice(t.verificationUnavailable);
              }}
              className="whitespace-nowrap rounded-lg px-2 py-1 text-sm font-semibold text-brand-700 hover:bg-mint-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {t.verify}
            </button>
          }
        />
        {verificationNotice && (
          <p role="status" className="-mt-1 mb-2 text-xs text-muted">
            {verificationNotice}
          </p>
        )}

        <Field
          className="mb-3" id="password" label={t.password} icon={Lock}
          type={show ? "text" : "password"} autoComplete="new-password"
          placeholder={t.passwordMinPlaceholder} value={form.password} onChange={set("password")}
          error={errors.password}
          trailing={
            <button
              type="button" onClick={() => setShow((s) => !s)}
              aria-label={show ? t.hidePassword : t.showPassword}
              className="grid cursor-pointer place-items-center rounded-lg p-1 text-muted hover:text-brand-700"
            >
              {show ? <EyeOff /> : <Eye />}
            </button>
          }
        />

        <button
          type="submit" disabled={loading}
          className="flex h-11 w-full cursor-pointer items-center justify-center gap-2.5 rounded-xl bg-brand-700 text-base font-semibold text-white transition hover:bg-brand-900 active:translate-y-px disabled:cursor-progress disabled:opacity-70"
        >
          {loading ? t.creatingAccount : (<>{t.createAccountButton} <Arrow /></>)}
        </button>
      </form>

      <div className="my-3 flex items-center gap-3.5 text-sm text-muted before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">
        {t.or}
      </div>

      <p className="text-center text-muted">
        {t.alreadyAccount}{" "}
        <button type="button" onClick={onSignIn} className="font-semibold text-brand-700 hover:underline">{t.signIn}</button>
      </p>
      </>
  );
}
