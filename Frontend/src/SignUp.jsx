import { useState } from "react";
import Field from "./Field.jsx";
import { useAppTranslations } from "./context/LanguageContext";
import { useAuth } from "./context/contextValues";
import { sendWhatsAppOtp, verifyWhatsAppOtp } from "./utils/authApi.js";
import { isValidPassword } from "./utils/passwordValidation.js";
import { User, Mail, Lock, Eye, EyeOff, Chat as WhatsApp, Arrow, Box } from "./icons.jsx";

const isValidMobileNumber = (number) => /^[6-9]\d{9}$/.test(number);
const isValidName = (value) => /^[\p{L}]+(?:\p{Zs}+[\p{L}]+)*$/u.test(value.trim());
const isValidBusinessName = (value) => /\p{L}/u.test(value.trim());

// The same choices as the business type list in Settings.
const BUSINESS_TYPES = ["Retail", "Wholesale", "Manufacturing", "Food & Beverage", "Services", "Other"];

// Which step each form field is on, and the names the server uses for them.
const FIELD_STEP = {
  firstName: 1, lastName: 1, email: 1, whatsapp: 1, password: 1,
  businessName: 2, businessType: 2, address: 2,
  paymentMethod: 3, workingDays: 3, openingTime: 3, closingTime: 3,
  delivery: 3, refundReturn: 3, discount: 3,
};
const SERVER_FIELD = {
  firstName: "firstName",
  lastName: "lastName",
  email: "email",
  whatsappNumber: "whatsapp",
  password: "password",
  "business.name": "businessName",
  "business.type": "businessType",
  "business.address": "address",
  "faqs.paymentMethod": "paymentMethod",
  "faqs.workingDays": "workingDays",
  "faqs.openingTime": "openingTime",
  "faqs.closingTime": "closingTime",
  "faqs.delivery": "delivery",
  "faqs.refundReturn": "refundReturn",
  "faqs.discount": "discount",
};

const PAYMENT_METHODS = ["UPI", "Cash", "Both"];
const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const POLICY_OPTIONS = ["Yes", "No", "Other"];

const selectWrap =
  "flex h-11 items-center gap-2.5 rounded-xl border bg-[var(--auth-input)] px-3.5 text-muted transition " +
  "focus-within:border-brand-500 focus-within:text-brand-700 focus-within:ring-4 focus-within:ring-mint-100";

export default function SignUp({ onSignIn, onAccountCreated }) {
  const { signUp } = useAuth();
  const appT = useAppTranslations();
  const t = appT.auth;
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    firstName: "", lastName: "", email: "", whatsapp: "", password: "",
    businessName: "", businessType: "", address: "",
    paymentMethod: "", workingDays: [], openingTime: "", closingTime: "",
    delivery: "", deliveryDetails: "",
    refundReturn: "", refundReturnDetails: "",
    discount: "", discountDetails: "",
  });
  const [show, setShow] = useState(false);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [verificationNotice, setVerificationNotice] = useState("");
  const [otp, setOtp] = useState("");
  const [otpDialogOpen, setOtpDialogOpen] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [verifiedNumber, setVerifiedNumber] = useState("");

  const fullWhatsappNumber = `+91${form.whatsapp}`;
  const isWhatsappVerified = verifiedNumber === fullWhatsappNumber;

  const set = (key) => (e) => {
    const value = key === "whatsapp" ? e.target.value.replace(/\D/g, "").slice(0, 10) : e.target.value;
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((current) => {
      if (!current[key] && !current.form) return current;
      const next = { ...current };
      delete next[key];
      delete next.form;
      return next;
    });
    if (key === "whatsapp") {
      setVerificationNotice("");
      setOtp("");
      setOtpDialogOpen(false);
      setVerifiedNumber("");
    }
  };

  const handleSendOtp = async () => {
    if (!isValidMobileNumber(form.whatsapp)) {
      setErrors((current) => ({ ...current, whatsapp: t.validMobile }));
      setVerificationNotice("");
      return;
    }

    setSendingOtp(true);
    setVerificationNotice("");
    try {
      await sendWhatsAppOtp(fullWhatsappNumber);
      setOtp("");
      setOtpDialogOpen(true);
      setVerificationNotice(t.otpSent.replace("{number}", fullWhatsappNumber));
    } catch (error) {
      setVerificationNotice(error.message);
      setOtpDialogOpen(false);
    } finally {
      setSendingOtp(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!/^\d{6}$/.test(otp)) {
      setVerificationNotice(t.enterOtpWhatsApp);
      return;
    }

    setVerifyingOtp(true);
    setVerificationNotice("");
    try {
      await verifyWhatsAppOtp(fullWhatsappNumber, otp);
      setVerifiedNumber(fullWhatsappNumber);
      setOtpDialogOpen(false);
      setVerificationNotice(t.whatsappVerified);
      setErrors((current) => {
        const next = { ...current };
        delete next.whatsapp;
        return next;
      });
    } catch (error) {
      setVerificationNotice(error.message);
    } finally {
      setVerifyingOtp(false);
    }
  };

  const validateAccount = () => {
    const e = {};
    if (!form.firstName.trim()) e.firstName = t.enterFirstName;
    else if (form.firstName.trim().length < 2) e.firstName = t.firstNameMin;
    else if (!isValidName(form.firstName)) e.firstName = t.firstNameLetters;
    if (!form.lastName.trim()) e.lastName = t.enterLastName;
    else if (!isValidName(form.lastName)) e.lastName = t.lastNameLetters;
    if (!form.email.trim()) e.email = t.enterEmailRequired;
    else if (!/^\S+@\S+\.\S+$/.test(form.email)) e.email = t.validEmail;
    if (!form.whatsapp) e.whatsapp = t.enterWhatsapp;
    else if (!isValidMobileNumber(form.whatsapp)) e.whatsapp = t.validMobile;
    else if (!isWhatsappVerified) e.whatsapp = t.verifyWhatsappFirst;
    if (!form.password) e.password = t.createPassword;
    else if (!isValidPassword(form.password)) e.password = t.passwordPolicy;
    return e;
  };

  const validateBusiness = () => {
    const e = {};
    if (!form.businessName.trim()) e.businessName = t.businessRequired;
    else if (!isValidBusinessName(form.businessName)) e.businessName = t.businessRequired;
    if (!form.businessType) e.businessType = t.chooseBusinessType;
    if (!form.address.trim() || !/[^\d\s]/u.test(form.address)) e.address = t.enterBusinessAddress;
    return e;
  };

  const validateFaqs = () => {
    const e = {};
    if (!form.paymentMethod) e.paymentMethod = t.choosePayment;
    if (form.workingDays.length === 0) e.workingDays = t.chooseWorkingDay;
    if (!form.openingTime) e.openingTime = t.enterOpeningTime;
    if (!form.closingTime) e.closingTime = t.enterClosingTime;
    else if (form.openingTime && form.closingTime <= form.openingTime) {
      e.closingTime = t.closingAfterOpening;
    }
    if (!form.delivery) e.delivery = t.chooseDelivery;
    else if (form.delivery === "Other" && !form.deliveryDetails.trim()) e.delivery = t.specifyDelivery;
    if (!form.refundReturn) e.refundReturn = t.chooseRefund;
    else if (form.refundReturn === "Other" && !form.refundReturnDetails.trim()) e.refundReturn = t.specifyRefund;
    if (!form.discount) e.discount = t.chooseDiscount;
    else if (form.discount === "Other" && !form.discountDetails.trim()) e.discount = t.specifyDiscount;
    return e;
  };

  const setFaq = (key) => (e) => {
    const value = e.target.value;
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((current) => {
      if (!current[key] && !current.form) return current;
      const next = { ...current };
      delete next[key];
      delete next.form;
      return next;
    });
  };

  const toggleWorkingDay = (day) => {
    setForm((f) => ({
      ...f,
      workingDays: f.workingDays.includes(day)
        ? f.workingDays.filter((item) => item !== day)
        : [...f.workingDays, day],
    }));
    setErrors((current) => {
      if (!current.workingDays) return current;
      const next = { ...current };
      delete next.workingDays;
      return next;
    });
  };

  const handleNext = (ev) => {
    ev.preventDefault();
    const e = validateAccount();
    setErrors(e);
    if (Object.keys(e).length === 0) setStep(2);
  };

  const handleBusinessNext = (ev) => {
    ev.preventDefault();
    const e = validateBusiness();
    setErrors(e);
    if (Object.keys(e).length === 0) setStep(3);
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    const e = validateFaqs();
    setErrors(e);
    if (Object.keys(e).length) return;

    setLoading(true);
    try {
      await signUp({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim(),
        whatsappNumber: `+91${form.whatsapp}`,
        password: form.password,
        business: {
          name: form.businessName.trim(),
          type: form.businessType,
          address: form.address.trim(),
        },
        faqs: {
          paymentMethod: form.paymentMethod,
          workingDays: form.workingDays,
          openingTime: form.openingTime,
          closingTime: form.closingTime,
          delivery: form.delivery,
          deliveryDetails: form.deliveryDetails.trim(),
          refundReturn: form.refundReturn,
          refundReturnDetails: form.refundReturnDetails.trim(),
          discount: form.discount,
          discountDetails: form.discountDetails.trim(),
        },
      });
    } catch (error) {
      setLoading(false);
      const next = {};
      if (error.status === 409) {
        next.email = error.message;
      } else if (error.errors?.length) {
        error.errors.forEach(({ field, message }) => {
          const key = SERVER_FIELD[field];
          if (key) next[key] = message;
        });
      }
      if (Object.keys(next).length === 0) next.form = error.message;
      setErrors(next);
      // Show the step that has the problem.
      const fieldKeys = Object.keys(next).filter((key) => key !== "form");
      if (fieldKeys.some((key) => FIELD_STEP[key] === 1)) setStep(1);
      else if (fieldKeys.some((key) => FIELD_STEP[key] === 2)) setStep(2);
      else if (fieldKeys.some((key) => FIELD_STEP[key] === 3)) setStep(3);
      return;
    }
    setLoading(false);
    onAccountCreated?.();
  };

  const buttonClasses =
    "flex h-11 w-full cursor-pointer items-center justify-center gap-2.5 rounded-xl bg-brand-700 text-base font-semibold text-white transition hover:bg-brand-900 active:translate-y-px disabled:cursor-progress disabled:opacity-70";

  return (
    <>
      <h2 className="text-center text-2xl font-bold tracking-tight text-brand-900">{t.createAccount}</h2>
      <p className="mb-1 mt-1 text-center text-sm text-muted">
        {t.signUpSteps[step - 1]}
      </p>
      <p className="mb-3 text-center text-xs font-semibold uppercase tracking-wide text-brand-700" aria-live="polite">
        {t.step.replace("{current}", step)}
      </p>

      {step === 1 ? (
        <form onSubmit={handleNext} noValidate>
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
                disabled={!form.whatsapp || sendingOtp || isWhatsappVerified}
                onClick={handleSendOtp}
                className="whitespace-nowrap rounded-lg px-2 py-1 text-sm font-semibold text-brand-700 hover:bg-mint-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {isWhatsappVerified ? t.verified : sendingOtp ? t.sending : t.verify}
              </button>
            }
          />

          {otpDialogOpen && (
            <div
              role="dialog"
              aria-label={t.otpDialog}
              className="mb-3 rounded-xl border border-line bg-[var(--auth-input)] p-3 shadow-sm"
            >
              <div className="mb-2 flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-brand-900">{t.verifyWhatsapp}</p>
                  <p className="mt-0.5 text-xs text-muted">{t.codeSentTo.replace("{number}", fullWhatsappNumber)}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setOtpDialogOpen(false)}
                  aria-label={t.closeOtp}
                  className="rounded-md px-2 text-lg leading-none text-muted hover:bg-mint-50"
                >
                  ×
                </button>
              </div>
              <div className="flex gap-2">
                <input
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  placeholder={t.enterOtp}
                  aria-label={t.sixDigitOtp}
                  className="h-10 min-w-0 flex-1 rounded-lg border border-line bg-[var(--card)] px-3 text-sm text-ink outline-none focus:border-brand-500 focus:ring-2 focus:ring-mint-100"
                />
                <button
                  type="button"
                  onClick={handleVerifyOtp}
                  disabled={verifyingOtp || otp.length !== 6}
                  className="rounded-lg bg-brand-700 px-4 text-sm font-semibold text-white hover:bg-brand-900 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {verifyingOtp ? t.checking : t.confirm}
                </button>
              </div>
              <button
                type="button"
                onClick={handleSendOtp}
                disabled={sendingOtp}
                className="mt-2 text-xs font-semibold text-brand-700 hover:underline disabled:opacity-50"
              >
                {sendingOtp ? t.sending : t.resendOtp}
              </button>
            </div>
          )}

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
          <p className="-mt-2 mb-3 text-xs text-muted">{t.passwordPolicy}</p>

          <button type="submit" className={buttonClasses}>
            {t.next} <Arrow />
          </button>
        </form>
      ) : step === 2 ? (
        <form onSubmit={handleBusinessNext} noValidate>
          <Field
            className="mb-2" id="businessName" label={t.shopName} icon={Box}
            autoComplete="organization" placeholder={t.shopNamePlaceholder}
            value={form.businessName} onChange={set("businessName")} error={errors.businessName}
          />

          <div className="mb-2">
            <label htmlFor="businessType" className="mb-1 block text-sm font-semibold text-ink">{t.businessType}</label>
            <div className={`${selectWrap} ${errors.businessType ? "border-danger-700" : "border-line"}`}>
              <select
                id="businessType" value={form.businessType} onChange={set("businessType")}
                aria-invalid={!!errors.businessType}
                className="min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none"
              >
                <option value="">{t.selectBusinessType}</option>
                {BUSINESS_TYPES.map((type) => (
                  <option key={type} value={type}>{t.businessTypes[type]}</option>
                ))}
              </select>
            </div>
            {errors.businessType && (
              <p role="alert" className="mt-1.5 text-[13px] text-danger-700">{errors.businessType}</p>
            )}
          </div>

          <Field
            className="mb-3" id="address" label={t.businessAddress}
            autoComplete="street-address" placeholder={t.addressPlaceholder}
            value={form.address} onChange={set("address")} error={errors.address}
          />

          {errors.form && (
            <p role="alert" className="mb-3 rounded-xl border border-danger-700 px-3.5 py-2.5 text-sm text-danger-700">
              {errors.form}
            </p>
          )}

          <div className="grid grid-cols-[auto_1fr] gap-2">
            <button
              type="button" disabled={loading} onClick={() => setStep(1)}
              className="h-11 cursor-pointer rounded-xl border border-line px-5 text-base font-semibold text-brand-700 transition hover:bg-mint-50 disabled:opacity-60"
            >
              {t.back}
            </button>
            <button type="submit" className={buttonClasses}>
              {t.next} <Arrow />
            </button>
          </div>
        </form>
      ) : (
        <form onSubmit={handleSubmit} noValidate>
          <div className="mb-2">
            <label htmlFor="paymentMethod" className="mb-1 block text-sm font-semibold text-ink">{t.acceptedPayment}</label>
            <div className={`${selectWrap} ${errors.paymentMethod ? "border-danger-700" : "border-line"}`}>
              <select id="paymentMethod" value={form.paymentMethod} onChange={setFaq("paymentMethod")} className="min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none">
                <option value="">{t.selectPayment}</option>
                {PAYMENT_METHODS.map((method) => <option key={method} value={method}>{t.paymentMethods[method]}</option>)}
              </select>
            </div>
            {errors.paymentMethod && <p role="alert" className="mt-1.5 text-[13px] text-danger-700">{errors.paymentMethod}</p>}
          </div>

          <fieldset className="mb-2">
            <legend className="mb-1 block text-sm font-semibold text-ink">{t.workingDays}</legend>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              {WEEKDAYS.map((day) => (
                <label key={day} className="flex h-9 items-center gap-2 rounded-lg border border-line px-2 text-sm text-ink">
                  <input
                    type="checkbox"
                    checked={form.workingDays.includes(day)}
                    onChange={() => toggleWorkingDay(day)}
                    className="accent-brand-700"
                  />
                  {t.weekdays[day].slice(0, 3)}
                </label>
              ))}
            </div>
            {errors.workingDays && <p role="alert" className="mt-1.5 text-[13px] text-danger-700">{errors.workingDays}</p>}
          </fieldset>

          <div className="mb-2 grid grid-cols-2 gap-2">
            <Field
              id="openingTime" label={t.openingTime}
              type="time" value={form.openingTime} onChange={set("openingTime")} error={errors.openingTime}
            />
            <Field
              id="closingTime" label={t.closingTime}
              type="time" value={form.closingTime} onChange={set("closingTime")} error={errors.closingTime}
            />
          </div>

          {[
            { key: "delivery", detailsKey: "deliveryDetails", label: t.deliveryAvailable },
            { key: "refundReturn", detailsKey: "refundReturnDetails", label: t.refundAccepted },
            { key: "discount", detailsKey: "discountDetails", label: t.discountAvailable },
          ].map(({ key, detailsKey, label }) => (
            <div className="mb-2" key={key}>
              <label htmlFor={key} className="mb-1 block text-sm font-semibold text-ink">{label}</label>
              <div className={`${selectWrap} ${errors[key] ? "border-danger-700" : "border-line"}`}>
                <select id={key} value={form[key]} onChange={setFaq(key)} className="min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none">
                  <option value="">{appT.common.selectOption}</option>
                  {POLICY_OPTIONS.map((option) => <option key={option} value={option}>{t.policyOptions[option]}</option>)}
                </select>
              </div>
              {errors[key] && <p role="alert" className="mt-1.5 text-[13px] text-danger-700">{errors[key]}</p>}
              {form[key] === "Other" && (
                <Field
                  className="mt-2" id={detailsKey} label={t.pleaseSpecify}
                  placeholder={t.detailsPlaceholder} value={form[detailsKey]} onChange={set(detailsKey)}
                />
              )}
            </div>
          ))}

          {errors.form && (
            <p role="alert" className="mb-3 rounded-xl border border-danger-700 px-3.5 py-2.5 text-sm text-danger-700">
              {errors.form}
            </p>
          )}

          <div className="grid grid-cols-[auto_1fr] gap-2">
            <button
              type="button" disabled={loading} onClick={() => setStep(2)}
              className="h-11 cursor-pointer rounded-xl border border-line px-5 text-base font-semibold text-brand-700 transition hover:bg-mint-50 disabled:opacity-60"
            >
              {t.back}
            </button>
            <button type="submit" disabled={loading} className={buttonClasses}>
              {loading ? t.creatingAccount : (<>{t.createAccountButton} <Arrow /></>)}
            </button>
          </div>
        </form>
      )}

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
