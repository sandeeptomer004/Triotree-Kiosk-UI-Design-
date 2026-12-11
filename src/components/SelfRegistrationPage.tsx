import { useEffect, useState } from 'react';
import { LanguageCode, PatientRecord, ServiceId, TRANSLATIONS } from '../data/kioskData';
import {
  DEMO_OTP,
  INITIAL_REGISTRATION_FORM,
  RegistrationFormData,
  RegistrationStep,
  buildPatientRecordFromForm,
  calculateAgeFromDob,
  getAbhaDemoProfile,
  isValidIndianMobile,
  sanitizeDigits,
  validateStep,
} from '../utils/registration';
import { ServiceIcon } from './ServiceIcons';

interface SelfRegistrationPageProps {
  language: LanguageCode;
  existingPatientCount: number;
  onBackHome: () => void;
  onRegisterPatient: (patient: PatientRecord) => void;
  onContinueToService: (serviceId: ServiceId) => void;
  onNotify: (message: string) => void;
}

interface StepMeta {
  step: RegistrationStep;
  title: string;
  subtitle: string;
  icon: string;
}

const STEPS: StepMeta[] = [
  {
    step: 1,
    title: 'Identity & Verify',
    subtitle: 'Mobile OTP or ABHA QR scan',
    icon: 'verified_user',
  },
  {
    step: 2,
    title: 'Personal Details',
    subtitle: 'Name, age, gender & blood group',
    icon: 'badge',
  },
  {
    step: 3,
    title: 'Contact & Payer',
    subtitle: 'Address, emergency & insurance',
    icon: 'contact_phone',
  },
  {
    step: 4,
    title: 'Review & UHID',
    subtitle: 'Confirm details & get ID card',
    icon: 'qr_code_2',
  },
];

const BLOOD_GROUPS = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'Unknown'];
const TITLES: RegistrationFormData['title'][] = ['Mr.', 'Mrs.', 'Ms.', 'Master', 'Dr.'];
const RELATIONS: RegistrationFormData['emergencyRelation'][] = [
  'Spouse',
  'Parent',
  'Sibling',
  'Child',
  'Friend',
];
const PAYER_TYPES: { value: PatientRecord['payer']['type']; label: string; icon: string }[] = [
  { value: 'Self-Pay', label: 'Self-Pay', icon: 'payments' },
  { value: 'Insurance', label: 'Health Insurance', icon: 'health_and_safety' },
  { value: 'Corporate', label: 'Corporate TPA', icon: 'business' },
  { value: 'Government Scheme', label: 'Govt. Scheme', icon: 'account_balance' },
];

export function SelfRegistrationPage({
  language,
  existingPatientCount,
  onBackHome,
  onRegisterPatient,
  onContinueToService,
  onNotify,
}: SelfRegistrationPageProps) {
  const [step, setStep] = useState<RegistrationStep>(1);
  const [form, setForm] = useState<RegistrationFormData>(INITIAL_REGISTRATION_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [scanningAbha, setScanningAbha] = useState(false);
  const [showKeypad, setShowKeypad] = useState(false);
  const [registeredPatient, setRegisteredPatient] = useState<PatientRecord | null>(null);

  const t = TRANSLATIONS[language];
  const serviceCopy = t.services['self-registration'];

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [step, registeredPatient]);

  const updateField = <K extends keyof RegistrationFormData>(
    key: K,
    value: RegistrationFormData[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleSendOtp = () => {
    if (!isValidIndianMobile(form.mobile)) {
      setErrors((prev) => ({
        ...prev,
        mobile: 'Enter a valid 10-digit mobile number starting with 6–9.',
      }));
      return;
    }
    setErrors((prev) => {
      const next = { ...prev };
      delete next.mobile;
      delete next.otpCode;
      return next;
    });
    setForm((prev) => ({ ...prev, otpSent: true, otpVerified: false, otpCode: '' }));
    onNotify(`Verification OTP sent to +91 ${form.mobile} (Demo code: ${DEMO_OTP})`);
  };

  const handleVerifyOtp = () => {
    if (form.otpCode.trim() !== DEMO_OTP) {
      setErrors((prev) => ({
        ...prev,
        otpCode: `Invalid OTP. Enter ${DEMO_OTP} to verify on this demo kiosk.`,
      }));
      return;
    }
    setErrors((prev) => {
      const next = { ...prev };
      delete next.otpCode;
      return next;
    });
    setForm((prev) => ({ ...prev, otpVerified: true }));
    onNotify('Mobile number verified successfully.');
  };

  const handleSimulateAbhaScan = () => {
    setScanningAbha(true);
    window.setTimeout(() => {
      const demo = getAbhaDemoProfile();
      setForm((prev) => ({ ...prev, ...demo }));
      setErrors({});
      setScanningAbha(false);
      onNotify('ABHA / Aadhaar QR verified — patient details auto-filled.');
    }, 850);
  };

  const handleNext = () => {
    const result = validateStep(step, form);
    if (!result.valid) {
      setErrors(result.errors);
      onNotify('Please complete the highlighted fields to continue.');
      return;
    }
    setErrors({});
    if (step < 4) {
      setStep((prev) => (prev + 1) as RegistrationStep);
    }
  };

  const handlePrevious = () => {
    setErrors({});
    if (step > 1) {
      setStep((prev) => (prev - 1) as RegistrationStep);
    }
  };

  const handleCompleteRegistration = () => {
    const result = validateStep(4, form);
    if (!result.valid) {
      setErrors(result.errors);
      onNotify('Please accept the patient registration consent first.');
      return;
    }
    const record = buildPatientRecordFromForm(form, existingPatientCount);
    onRegisterPatient(record);
    setRegisteredPatient(record);
    setErrors({});
    onNotify(`UHID ${record.uhid} generated for ${record.name}`);
  };

  const handleReset = () => {
    setForm(INITIAL_REGISTRATION_FORM);
    setErrors({});
    setStep(1);
    setRegisteredPatient(null);
    setShowKeypad(false);
  };

  const handleKeypadDigit = (digit: string) => {
    if (!form.otpSent) {
      const next = sanitizeDigits(form.mobile + digit, 10);
      updateField('mobile', next);
    } else if (!form.otpVerified) {
      const next = sanitizeDigits(form.otpCode + digit, 4);
      updateField('otpCode', next);
    }
  };

  const handleKeypadBackspace = () => {
    if (!form.otpSent) {
      updateField('mobile', form.mobile.slice(0, -1));
    } else if (!form.otpVerified) {
      updateField('otpCode', form.otpCode.slice(0, -1));
    }
  };

  const activeStepMeta = STEPS[step - 1];

  return (
    <div className="flex-1 w-full flex flex-col lg:flex-row">
      {/* Left Branded Step Sidebar (matches Kiosk Home Sidebar visual architecture) */}
      <aside className="brand-sidebar text-light-on-primary lg:w-80 xl:w-96 shrink-0 flex flex-col justify-between relative overflow-hidden lg:rounded-r-[36px] p-gutter-lg md:p-gutter-xl gap-gutter-lg">
        {/* Ambient Decorative Rings */}
        <div
          className="absolute -top-16 -right-16 w-56 h-56 rounded-full border border-light-on-primary/15 pointer-events-none"
          aria-hidden="true"
        />
        <div
          className="absolute top-14 -right-8 w-36 h-36 rounded-full bg-light-surface-container-lowest/10 pointer-events-none"
          aria-hidden="true"
        />
        <div
          className="hidden lg:block absolute bottom-20 left-1/2 -translate-x-1/2 w-64 h-64 rounded-full border border-light-on-primary/10 pointer-events-none"
          aria-hidden="true"
        />

        <div className="relative z-10 flex flex-col gap-gutter-lg">
          {/* Back to Services Button */}
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-light-surface-container-lowest/15 hover:bg-light-surface-container-lowest/25 border border-light-on-primary/25 text-light-on-primary font-label text-label-lg w-fit transition-colors cursor-pointer whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              arrow_back
            </span>
            <span>Back to Services</span>
          </button>

          {/* Page Identity */}
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-mono text-mono-sm text-light-on-primary/85 tracking-wide">
              NEW PATIENT ONBOARDING
            </span>
            <h1 className="font-display text-display-lg-mobile lg:text-[34px] lg:leading-[40px] text-light-on-primary text-balance">
              {serviceCopy.title}
            </h1>
            <p className="font-body text-body-md text-light-on-primary/90 text-pretty mt-1">
              Create your TrioTree digital UHID in under 90 seconds with mobile OTP or ABHA scan.
            </p>
          </div>

          {/* 4-Step Vertical Progress Rail */}
          <nav aria-label="Registration Steps" className="hidden lg:flex flex-col gap-2 pt-2">
            {STEPS.map((item) => {
              const isCompleted = registeredPatient !== null || step > item.step;
              const isCurrent = registeredPatient === null && step === item.step;
              const canJump = registeredPatient === null && item.step < step;

              return (
                <button
                  key={item.step}
                  type="button"
                  disabled={!canJump}
                  aria-current={isCurrent ? 'step' : undefined}
                  onClick={() => {
                    if (canJump) {
                      setErrors({});
                      setStep(item.step);
                    }
                  }}
                  className={`w-full text-left px-4 py-3.5 rounded-lg border transition-colors flex items-center gap-3.5 ${
                    isCurrent
                      ? 'bg-light-surface-container-lowest text-light-on-surface border-white shadow-md'
                      : isCompleted
                      ? `bg-light-surface-container-lowest/15 text-light-on-primary border-light-on-primary/25 ${
                          canJump ? 'hover:bg-light-surface-container-lowest/25 cursor-pointer' : 'cursor-default'
                        }`
                      : 'bg-light-surface-container-lowest/5 text-light-on-primary/70 border-light-on-primary/10 cursor-default'
                  }`}
                >
                  <span
                    className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 font-mono text-label-lg ${
                      isCurrent
                        ? 'brand-bg text-white'
                        : isCompleted
                        ? 'bg-cat-emerald text-white'
                        : 'bg-light-surface-container-lowest/15 text-light-on-primary'
                    }`}
                  >
                    {isCompleted ? (
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        check
                      </span>
                    ) : (
                      `0${item.step}`
                    )}
                  </span>
                  <div className="min-w-0">
                    <span className="font-headline text-title-md block leading-tight truncate">
                      {item.title}
                    </span>
                    <span
                      className={`font-body text-label-sm block truncate mt-0.5 ${
                        isCurrent ? 'text-light-on-surface-variant' : 'text-light-on-primary/80'
                      }`}
                    >
                      {item.subtitle}
                    </span>
                  </div>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Kiosk Security Note */}
        <div className="hidden lg:flex flex-col gap-3 relative z-10 pt-4 border-t border-light-on-primary/15">
          <div className="rounded-lg bg-light-surface-container-lowest/10 border border-light-on-primary/15 p-3.5 flex items-start gap-3">
            <span className="material-symbols-outlined text-title-lg text-light-on-primary shrink-0" aria-hidden="true">
              encrypted
            </span>
            <div>
              <span className="font-label text-label-sm text-light-on-primary block">
                ABDM &amp; HIPAA Compliant
              </span>
              <span className="font-body text-label-sm text-light-on-primary/80">
                Your session clears automatically after printing your UHID card.
              </span>
            </div>
          </div>
          <div className="flex items-center justify-between text-label-sm text-light-on-primary/85 font-mono">
            <span>KIOSK-04</span>
            <span>EST. TIME ~90s</span>
          </div>
        </div>
      </aside>

      {/* Right Main Self-Registration Workspace */}
      <main className="flex-1 p-gutter-md md:p-gutter-xl flex flex-col gap-gutter-lg w-full max-w-5xl mx-auto">
        {/* Top Workspace Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-light-outline-variant">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-lg bg-cat-emerald-tint border border-cat-emerald/25 flex items-center justify-center shrink-0">
              <ServiceIcon id="self-registration" />
            </div>
            <div>
              <div className="flex items-center gap-2 text-label-sm text-light-on-surface-variant font-label">
                <span>Kiosk Services</span>
                <span aria-hidden="true">/</span>
                <span className="brand-text">{serviceCopy.title}</span>
                {!registeredPatient && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">Step {step} of 4</span>
                  </>
                )}
              </div>
              <h2 className="font-headline text-headline-md md:text-headline-lg text-light-on-surface mt-0.5">
                {registeredPatient ? 'Registration Complete — Digital UHID Ready' : activeStepMeta.title}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {!registeredPatient && (
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-md border border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container font-label text-label-lg text-light-on-surface cursor-pointer whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  restart_alt
                </span>
                <span>Start Over</span>
              </button>
            )}
            <button
              type="button"
              onClick={onBackHome}
              className="lg:hidden inline-flex items-center gap-1.5 px-4 py-2.5 rounded-md border border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container font-label text-label-lg text-light-on-surface cursor-pointer whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                home
              </span>
              <span>Home</span>
            </button>
          </div>
        </div>

        {/* Compact Mobile Step Indicator */}
        {!registeredPatient && (
          <div className="grid grid-cols-4 gap-2 lg:hidden" aria-label="Step progress">
            {STEPS.map((item) => {
              const isActive = step === item.step;
              const isDone = step > item.step;
              return (
                <div
                  key={item.step}
                  className={`rounded-md px-2.5 py-2 border text-center ${
                    isActive
                      ? 'brand-bg text-white border-transparent'
                      : isDone
                      ? 'bg-cat-emerald-tint text-cat-emerald border-cat-emerald/30'
                      : 'bg-light-surface-container-lowest text-light-on-surface-variant border-light-outline-variant'
                  }`}
                >
                  <span className="font-mono text-label-sm block">0{item.step}</span>
                  <span className="font-label text-[11px] block truncate">{item.title}</span>
                </div>
              );
            })}
          </div>
        )}

        {/* SUCCESS STATE: Official Digital UHID Patient Card */}
        {registeredPatient ? (
          <div className="flex flex-col gap-6">
            <div className="rounded-xl bg-cat-emerald-tint/80 border border-cat-emerald/35 p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-full bg-cat-emerald text-white flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-3xl" aria-hidden="true">
                    how_to_reg
                  </span>
                </div>
                <div>
                  <h3 className="font-headline text-headline-md text-light-on-surface">
                    Welcome to TrioTree Hospital, {registeredPatient.name}!
                  </h3>
                  <p className="font-body text-body-md text-light-on-surface-variant mt-0.5">
                    Your Universal Hospital ID (UHID) is active immediately across OPD, Labs, and Pharmacy.
                  </p>
                </div>
              </div>
              <span className="font-mono text-label-lg px-3.5 py-1.5 rounded-md bg-white border border-cat-emerald/30 text-cat-emerald shrink-0">
                ACTIVE RECORD
              </span>
            </div>

            {/* Printable Hospital UHID Card */}
            <div
              id="kiosk-printable-slip"
              className="rounded-xl border border-light-outline-variant bg-light-surface-container-lowest shadow-sm overflow-hidden"
            >
              <div className="brand-sidebar text-white px-6 py-5 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-lg bg-white/15 flex items-center justify-center">
                    <span className="material-symbols-outlined text-2xl" aria-hidden="true">
                      park
                    </span>
                  </div>
                  <div>
                    <span className="font-mono text-label-sm text-white/80 block tracking-wide">
                      TRIOTREE SELF-SERVICE HEALTHCARE
                    </span>
                    <span className="font-headline text-title-lg block">
                      OFFICIAL PATIENT UHID CARD
                    </span>
                  </div>
                </div>
                <div className="text-left sm:text-right">
                  <span className="font-label text-label-sm text-white/80 block">UHID NUMBER</span>
                  <span className="font-mono text-headline-md tabular-nums tracking-wider">
                    {registeredPatient.uhid}
                  </span>
                </div>
              </div>

              <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
                <div className="md:col-span-2 grid grid-cols-2 sm:grid-cols-3 gap-4">
                  <div className="col-span-2 sm:col-span-3 pb-3 border-b border-light-outline-variant">
                    <span className="font-label text-label-sm text-light-on-surface-variant block">
                      Patient Full Name
                    </span>
                    <span className="font-headline text-headline-md text-light-on-surface">
                      {form.title} {registeredPatient.name}
                    </span>
                  </div>

                  <div>
                    <span className="font-label text-label-sm text-light-on-surface-variant block">
                      Age &amp; Gender
                    </span>
                    <span className="font-label text-title-md text-light-on-surface tabular-nums">
                      {registeredPatient.age} yrs · {registeredPatient.gender}
                    </span>
                  </div>

                  <div>
                    <span className="font-label text-label-sm text-light-on-surface-variant block">
                      Blood Group
                    </span>
                    <span className="font-mono text-title-md text-cat-rose">
                      {registeredPatient.bloodGroup}
                    </span>
                  </div>

                  <div>
                    <span className="font-label text-label-sm text-light-on-surface-variant block">
                      Verified Mobile
                    </span>
                    <span className="font-mono text-title-md text-light-on-surface tabular-nums">
                      +91 {registeredPatient.phone}
                    </span>
                  </div>

                  <div className="col-span-2 sm:col-span-2">
                    <span className="font-label text-label-sm text-light-on-surface-variant block">
                      Registered Address
                    </span>
                    <span className="font-body text-body-md text-light-on-surface">
                      {registeredPatient.address}
                    </span>
                  </div>

                  <div>
                    <span className="font-label text-label-sm text-light-on-surface-variant block">
                      Payer Category
                    </span>
                    <span className="font-label text-body-md brand-text">
                      {registeredPatient.payer.type}
                    </span>
                  </div>
                </div>

                {/* Scannable Kiosk QR Block */}
                <div className="flex flex-col items-center justify-center p-5 rounded-xl bg-light-surface-container-low border border-light-outline-variant gap-2.5">
                  <div className="w-32 h-32 rounded-lg bg-white border border-light-outline-variant p-2.5 flex items-center justify-center">
                    <UhidQrSvg value={registeredPatient.uhid} />
                  </div>
                  <span className="font-mono text-mono-sm brand-text tabular-nums font-semibold">
                    {registeredPatient.uhid}
                  </span>
                  <span className="font-body text-label-sm text-light-on-surface-variant text-center">
                    Scan at OPD &amp; Lab counters
                  </span>
                </div>
              </div>
            </div>

            {/* Next Actions Bar */}
            <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={onBackHome}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-md border border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container font-label text-label-lg text-light-on-surface cursor-pointer whitespace-nowrap"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    home
                  </span>
                  <span>Return to Kiosk Home</span>
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-md border border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container font-label text-label-lg text-light-on-surface cursor-pointer whitespace-nowrap"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    person_add
                  </span>
                  <span>Register Another Patient</span>
                </button>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => {
                    onNotify(`Sending UHID card ${registeredPatient.uhid} to kiosk printer...`);
                    window.print();
                  }}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-md border border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container font-label text-label-lg text-light-on-surface cursor-pointer whitespace-nowrap"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    print
                  </span>
                  <span>Print UHID Card</span>
                </button>
                <button
                  type="button"
                  onClick={() => onContinueToService('book-appointment')}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-md brand-bg text-white font-label text-title-md hover:opacity-95 cursor-pointer whitespace-nowrap shadow-sm"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    calendar_month
                  </span>
                  <span>Book Appointment Now</span>
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    arrow_forward
                  </span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* MULTI-STEP FORM WORKSPACE */
          <div className="flex-1 flex flex-col justify-between gap-6">
            {/* STEP 1: IDENTITY & VERIFICATION */}
            {step === 1 && (
              <div className="flex flex-col gap-6">
                {/* Verification Mode Selector */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <button
                    type="button"
                    onClick={() => updateField('verificationMode', 'mobile')}
                    className={`p-5 rounded-xl border text-left transition-all cursor-pointer flex items-start gap-4 ${
                      form.verificationMode === 'mobile'
                        ? 'border-[var(--brand-primary)] bg-[var(--brand-tint)] shadow-sm'
                        : 'border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container-low'
                    }`}
                  >
                    <span className="w-12 h-12 rounded-lg bg-cat-emerald-tint text-cat-emerald flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-2xl" aria-hidden="true">
                        smartphone
                      </span>
                    </span>
                    <div>
                      <span className="font-headline text-title-md text-light-on-surface block">
                        Mobile OTP Registration
                      </span>
                      <span className="font-body text-body-md text-light-on-surface-variant block mt-0.5">
                        Verify your 10-digit mobile number and enter personal details step-by-step.
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => updateField('verificationMode', 'abha')}
                    className={`p-5 rounded-xl border text-left transition-all cursor-pointer flex items-start gap-4 ${
                      form.verificationMode === 'abha'
                        ? 'border-cat-violet bg-cat-violet-tint/55 shadow-sm'
                        : 'border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container-low'
                    }`}
                  >
                    <span className="w-12 h-12 rounded-lg bg-cat-violet-tint text-cat-violet flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-2xl" aria-hidden="true">
                        qr_code_scanner
                      </span>
                    </span>
                    <div>
                      <span className="font-headline text-title-md text-light-on-surface block">
                        Scan ABHA / Aadhaar QR
                      </span>
                      <span className="font-body text-body-md text-light-on-surface-variant block mt-0.5">
                        Fast-track registration by scanning your ABHA card to auto-fill verified demographics.
                      </span>
                    </div>
                  </button>
                </div>

                {form.verificationMode === 'mobile' ? (
                  <div className="rounded-xl border border-light-outline-variant bg-light-surface-container-lowest p-6 flex flex-col gap-5 shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="font-headline text-title-lg text-light-on-surface">
                          Verify Patient Mobile Number
                        </h3>
                        <p className="font-body text-body-md text-light-on-surface-variant">
                          Your UHID, appointment tokens, and digital lab reports will be linked to this number.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowKeypad((prev) => !prev)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-light-outline-variant bg-light-surface-container-low hover:bg-light-surface-container font-label text-label-sm text-light-on-surface cursor-pointer whitespace-nowrap"
                      >
                        <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                          dialpad
                        </span>
                        <span>{showKeypad ? 'Hide Touch Keypad' : 'Touch Keypad'}</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
                      <div className="md:col-span-8 flex flex-col gap-1.5">
                        <label htmlFor="reg-mobile" className="font-label text-label-sm text-light-on-surface">
                          Mobile Number *
                        </label>
                        <div className="flex items-stretch">
                          <span className="inline-flex items-center px-4 rounded-l-md border border-r-0 border-light-outline-variant bg-light-surface-container-low font-mono text-title-md text-light-on-surface-variant">
                            +91
                          </span>
                          <input
                            id="reg-mobile"
                            type="tel"
                            inputMode="numeric"
                            placeholder="10-digit mobile number"
                            value={form.mobile}
                            onChange={(e) => {
                              const digits = sanitizeDigits(e.target.value, 10);
                              setForm((prev) => ({
                                ...prev,
                                mobile: digits,
                                otpSent: false,
                                otpVerified: false,
                                otpCode: '',
                              }));
                              setErrors((prev) => {
                                const next = { ...prev };
                                delete next.mobile;
                                return next;
                              });
                            }}
                            className="flex-1 min-w-0 px-3.5 sm:px-4 py-3 rounded-r-md border border-light-outline-variant bg-white font-mono text-body-lg sm:text-title-lg sm:tracking-wider focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]"
                          />
                        </div>
                      </div>

                      <div className="md:col-span-4">
                        <button
                          type="button"
                          onClick={handleSendOtp}
                          disabled={form.otpVerified}
                          className={`w-full py-3.5 px-5 rounded-md font-label text-label-lg cursor-pointer transition-colors whitespace-nowrap ${
                            form.otpVerified
                              ? 'bg-cat-emerald-tint text-cat-emerald border border-cat-emerald/30 cursor-default'
                              : 'brand-bg text-white hover:opacity-95'
                          }`}
                        >
                          {form.otpVerified
                            ? 'Mobile Verified'
                            : form.otpSent
                            ? 'Resend OTP'
                            : 'Send OTP'}
                        </button>
                      </div>
                    </div>

                    {errors.mobile && (
                      <p role="alert" className="font-label text-label-sm text-light-error flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-title-md" aria-hidden="true">error</span>
                        <span>{errors.mobile}</span>
                      </p>
                    )}

                    {/* OTP Entry Block */}
                    {form.otpSent && !form.otpVerified && (
                      <div className="p-5 rounded-lg bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <label htmlFor="reg-otp" className="font-label text-label-lg text-light-on-surface">
                            Enter 4-Digit Verification OTP
                          </label>
                          <span className="font-mono text-mono-sm px-2.5 py-1 rounded-sm bg-cat-blue-tint text-cat-blue">
                            Kiosk Demo OTP: {DEMO_OTP}
                          </span>
                        </div>

                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                          <input
                            id="reg-otp"
                            type="text"
                            inputMode="numeric"
                            placeholder="1 2 3 4"
                            value={form.otpCode}
                            onChange={(e) => updateField('otpCode', sanitizeDigits(e.target.value, 4))}
                            className="sm:w-52 px-4 py-3 rounded-md border border-light-outline-variant bg-white font-mono text-headline-md tracking-[0.4em] text-center focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]"
                          />
                          <button
                            type="button"
                            onClick={handleVerifyOtp}
                            className="px-6 py-3.5 rounded-md bg-cat-emerald text-white font-label text-label-lg hover:opacity-95 cursor-pointer whitespace-nowrap"
                          >
                            Verify OTP
                          </button>
                        </div>
                      </div>
                    )}

                    {form.otpVerified && (
                      <div className="p-4 rounded-lg bg-cat-emerald-tint/80 border border-cat-emerald/35 flex items-center gap-3">
                        <span className="material-symbols-outlined text-cat-emerald text-2xl" aria-hidden="true">
                          check_circle
                        </span>
                        <div>
                          <span className="font-label text-label-lg text-light-on-surface block">
                            Mobile +91 {form.mobile} verified
                          </span>
                          <span className="font-body text-label-sm text-light-on-surface-variant">
                            Tap Continue below to enter patient personal details.
                          </span>
                        </div>
                      </div>
                    )}

                    {errors.otpCode && (
                      <p role="alert" className="font-label text-label-sm text-light-error flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-title-md" aria-hidden="true">error</span>
                        <span>{errors.otpCode}</span>
                      </p>
                    )}

                    {/* Optional Kiosk Touch Keypad */}
                    {showKeypad && !form.otpVerified && (
                      <div className="pt-4 border-t border-light-outline-variant">
                        <div className="grid grid-cols-3 gap-2.5 max-w-xs mx-auto">
                          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
                            <button
                              key={d}
                              type="button"
                              onClick={() => handleKeypadDigit(d)}
                              className="h-12 rounded-md border border-light-outline-variant bg-light-surface-container-low hover:bg-light-surface-container font-mono text-title-lg text-light-on-surface cursor-pointer active:scale-95"
                            >
                              {d}
                            </button>
                          ))}
                          <button
                            type="button"
                            onClick={() =>
                              form.otpSent ? updateField('otpCode', '') : updateField('mobile', '')
                            }
                            className="h-12 rounded-md border border-light-outline-variant bg-light-surface-container text-label-sm font-label text-light-on-surface-variant cursor-pointer"
                          >
                            Clear
                          </button>
                          <button
                            type="button"
                            onClick={() => handleKeypadDigit('0')}
                            className="h-12 rounded-md border border-light-outline-variant bg-light-surface-container-low hover:bg-light-surface-container font-mono text-title-lg text-light-on-surface cursor-pointer active:scale-95"
                          >
                            0
                          </button>
                          <button
                            type="button"
                            onClick={handleKeypadBackspace}
                            aria-label="Backspace"
                            className="h-12 rounded-md border border-light-outline-variant bg-light-surface-container flex items-center justify-center text-light-on-surface cursor-pointer"
                          >
                            <span className="material-symbols-outlined">backspace</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  /* ABHA / AADHAAR QR SCANNER PANEL */
                  <div className="rounded-xl border border-cat-violet/35 bg-light-surface-container-lowest p-6 flex flex-col md:flex-row items-center gap-6 shadow-sm">
                    <div className="w-full md:w-64 h-56 rounded-xl bg-[#161224] text-white relative overflow-hidden flex flex-col items-center justify-center p-4 shrink-0 border border-cat-violet/45">
                      <div className="ai-grid-bg absolute inset-0 opacity-35" aria-hidden="true" />
                      <div className="relative z-10 w-36 h-36 rounded-lg border-2 border-violet-400/80 flex items-center justify-center">
                        <span className="material-symbols-outlined text-6xl text-violet-200" aria-hidden="true">
                          qr_code_2
                        </span>
                        {scanningAbha && (
                          <div className="ai-scan-beam absolute left-2 right-2 h-1 rounded-full" />
                        )}
                      </div>
                      <span className="relative z-10 font-mono text-label-sm text-violet-200 mt-3">
                        {scanningAbha
                          ? 'READING ABDM QR...'
                          : form.abhaScanned
                          ? 'ABHA QR VERIFIED'
                          : 'HOLD QR BELOW READER'}
                      </span>
                    </div>

                    <div className="flex-1 flex flex-col gap-4">
                      <div>
                        <span className="font-mono text-label-sm text-cat-violet">
                          AYUSHMAN BHARAT DIGITAL MISSION (ABDM)
                        </span>
                        <h3 className="font-headline text-title-lg text-light-on-surface mt-0.5">
                          Instant ABHA / Aadhaar QR Auto-Fill
                        </h3>
                        <p className="font-body text-body-md text-light-on-surface-variant mt-1">
                          Hold your ABHA Health Card or mAadhaar QR code beneath the kiosk optical scanner to populate verified identity details automatically.
                        </p>
                      </div>

                      {form.abhaScanned ? (
                        <div className="p-4 rounded-lg bg-cat-emerald-tint/80 border border-cat-emerald/35 flex items-center gap-3">
                          <span className="material-symbols-outlined text-cat-emerald text-2xl" aria-hidden="true">
                            verified
                          </span>
                          <div>
                            <span className="font-label text-label-lg text-light-on-surface block">
                              ABHA ID {form.abhaId} Verified
                            </span>
                            <span className="font-body text-label-sm text-light-on-surface-variant">
                              Auto-filled for {form.firstName} {form.lastName} (+91 {form.mobile}). Proceed to review details.
                            </span>
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={scanningAbha}
                          onClick={handleSimulateAbhaScan}
                          className="ai-cta-btn inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-md font-label text-title-md w-fit cursor-pointer"
                        >
                          <span className="material-symbols-outlined" aria-hidden="true">
                            qr_code_scanner
                          </span>
                          <span>{scanningAbha ? 'Scanning QR...' : 'Simulate ABHA QR Scan'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* STEP 2: PERSONAL DETAILS */}
            {step === 2 && (
              <div className="rounded-xl border border-light-outline-variant bg-light-surface-container-lowest p-6 flex flex-col gap-6 shadow-sm">
                {/* Title & Full Name */}
                <div className="flex flex-col gap-4">
                  <div>
                    <span className="font-label text-label-sm text-light-on-surface block mb-2">
                      Salutation
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {TITLES.map((item) => (
                        <button
                          key={item}
                          type="button"
                          onClick={() => updateField('title', item)}
                          className={`px-4 py-2 rounded-md border font-label text-label-lg cursor-pointer transition-colors ${
                            form.title === item
                              ? 'brand-bg text-white border-transparent'
                              : 'bg-light-surface-container-low text-light-on-surface border-light-outline-variant hover:border-[var(--brand-primary)]'
                          }`}
                        >
                          {item}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="reg-first-name" className="font-label text-label-sm text-light-on-surface">
                        First Name *
                      </label>
                      <input
                        id="reg-first-name"
                        type="text"
                        placeholder="e.g. Ananya"
                        value={form.firstName}
                        onChange={(e) => updateField('firstName', e.target.value)}
                        className="px-4 py-3 rounded-md border border-light-outline-variant bg-white text-body-lg focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]"
                      />
                      {errors.firstName && (
                        <span role="alert" className="font-label text-label-sm text-light-error">
                          {errors.firstName}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="reg-last-name" className="font-label text-label-sm text-light-on-surface">
                        Last Name *
                      </label>
                      <input
                        id="reg-last-name"
                        type="text"
                        placeholder="e.g. Verma"
                        value={form.lastName}
                        onChange={(e) => updateField('lastName', e.target.value)}
                        className="px-4 py-3 rounded-md border border-light-outline-variant bg-white text-body-lg focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]"
                      />
                      {errors.lastName && (
                        <span role="alert" className="font-label text-label-sm text-light-error">
                          {errors.lastName}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* DOB & Age */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-light-outline-variant">
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="reg-dob" className="font-label text-label-sm text-light-on-surface">
                      Date of Birth
                    </label>
                    <input
                      id="reg-dob"
                      type="date"
                      value={form.dob}
                      onChange={(e) => {
                        const dobVal = e.target.value;
                        const computed = calculateAgeFromDob(dobVal);
                        setForm((prev) => ({
                          ...prev,
                          dob: dobVal,
                          age: computed !== null ? String(computed) : prev.age,
                        }));
                        setErrors((prev) => {
                          const next = { ...prev };
                          delete next.age;
                          return next;
                        });
                      }}
                      className="px-4 py-3 rounded-md border border-light-outline-variant bg-white font-mono text-body-lg focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="reg-age" className="font-label text-label-sm text-light-on-surface">
                      Age (Years) *
                    </label>
                    <input
                      id="reg-age"
                      type="number"
                      min={0}
                      max={120}
                      placeholder="Auto-calculated or enter age"
                      value={form.age}
                      onChange={(e) => updateField('age', e.target.value)}
                      className="px-4 py-3 rounded-md border border-light-outline-variant bg-white font-mono text-body-lg focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]"
                    />
                    {errors.age && (
                      <span role="alert" className="font-label text-label-sm text-light-error">
                        {errors.age}
                      </span>
                    )}
                  </div>
                </div>

                {/* Gender Touch Cards */}
                <div className="flex flex-col gap-2 pt-2 border-t border-light-outline-variant">
                  <span className="font-label text-label-sm text-light-on-surface">Gender *</span>
                  <div className="grid grid-cols-3 gap-3">
                    {(
                      [
                        { value: 'Female', icon: 'female' },
                        { value: 'Male', icon: 'male' },
                        { value: 'Other', icon: 'transgender' },
                      ] as const
                    ).map((g) => (
                      <button
                        key={g.value}
                        type="button"
                        onClick={() => updateField('gender', g.value)}
                        className={`p-3.5 rounded-lg border flex items-center justify-center gap-2 font-label text-title-md cursor-pointer transition-colors ${
                          form.gender === g.value
                            ? 'brand-bg text-white border-transparent shadow-sm'
                            : 'bg-light-surface-container-low text-light-on-surface border-light-outline-variant hover:border-[var(--brand-primary)]'
                        }`}
                      >
                        <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                          {g.icon}
                        </span>
                        <span>{g.value}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Blood Group Grid */}
                <div className="flex flex-col gap-2 pt-2 border-t border-light-outline-variant">
                  <span className="font-label text-label-sm text-light-on-surface">Blood Group</span>
                  <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-9 gap-2">
                    {BLOOD_GROUPS.map((bg) => (
                      <button
                        key={bg}
                        type="button"
                        onClick={() => updateField('bloodGroup', bg)}
                        className={`py-2.5 px-2 rounded-md border font-mono text-label-lg cursor-pointer transition-colors ${
                          form.bloodGroup === bg
                            ? 'bg-cat-rose text-white border-transparent shadow-sm'
                            : 'bg-light-surface-container-low text-light-on-surface border-light-outline-variant hover:border-cat-rose'
                        }`}
                      >
                        {bg}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Optional Gov ID */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-light-outline-variant">
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="reg-id-type" className="font-label text-label-sm text-light-on-surface">
                      Government ID Type (Optional)
                    </label>
                    <select
                      id="reg-id-type"
                      value={form.idProofType}
                      onChange={(e) =>
                        updateField(
                          'idProofType',
                          e.target.value as RegistrationFormData['idProofType']
                        )
                      }
                      className="px-4 py-3 rounded-md border border-light-outline-variant bg-white text-body-md focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]"
                    >
                      <option value="Aadhaar">Aadhaar Card</option>
                      <option value="PAN">PAN Card</option>
                      <option value="Passport">Passport</option>
                      <option value="Driving License">Driving License</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="reg-id-num" className="font-label text-label-sm text-light-on-surface">
                      ID Number (Optional)
                    </label>
                    <input
                      id="reg-id-num"
                      type="text"
                      placeholder="Last 4 digits or ID number"
                      value={form.idProofNumber}
                      onChange={(e) => updateField('idProofNumber', e.target.value)}
                      className="px-4 py-3 rounded-md border border-light-outline-variant bg-white font-mono text-body-md focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* STEP 3: CONTACT, EMERGENCY & PAYER */}
            {step === 3 && (
              <div className="flex flex-col gap-5">
                {/* Address & Contact Card */}
                <div className="rounded-xl border border-light-outline-variant bg-light-surface-container-lowest p-6 flex flex-col gap-4 shadow-sm">
                  <h3 className="font-headline text-title-md text-light-on-surface">
                    Residential Address &amp; Email
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="reg-email" className="font-label text-label-sm text-light-on-surface">
                        Email Address (For Digital Lab Reports)
                      </label>
                      <input
                        id="reg-email"
                        type="email"
                        placeholder="name@example.com"
                        value={form.email}
                        onChange={(e) => updateField('email', e.target.value)}
                        className="px-4 py-3 rounded-md border border-light-outline-variant bg-white text-body-md focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]"
                      />
                      {errors.email && (
                        <span role="alert" className="font-label text-label-sm text-light-error">
                          {errors.email}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="reg-address" className="font-label text-label-sm text-light-on-surface">
                        House No., Building &amp; Street *
                      </label>
                      <input
                        id="reg-address"
                        type="text"
                        placeholder="e.g. 14 Indiranagar 100ft Road"
                        value={form.address}
                        onChange={(e) => updateField('address', e.target.value)}
                        className="px-4 py-3 rounded-md border border-light-outline-variant bg-white text-body-md focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]"
                      />
                      {errors.address && (
                        <span role="alert" className="font-label text-label-sm text-light-error">
                          {errors.address}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="reg-city" className="font-label text-label-sm text-light-on-surface">
                        City *
                      </label>
                      <input
                        id="reg-city"
                        type="text"
                        value={form.city}
                        onChange={(e) => updateField('city', e.target.value)}
                        className="px-4 py-3 rounded-md border border-light-outline-variant bg-white text-body-md focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]"
                      />
                      {errors.city && (
                        <span role="alert" className="font-label text-label-sm text-light-error">
                          {errors.city}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="reg-pin" className="font-label text-label-sm text-light-on-surface">
                        6-Digit PIN Code *
                      </label>
                      <input
                        id="reg-pin"
                        type="text"
                        inputMode="numeric"
                        placeholder="e.g. 560038"
                        value={form.pinCode}
                        onChange={(e) => updateField('pinCode', sanitizeDigits(e.target.value, 6))}
                        className="px-4 py-3 rounded-md border border-light-outline-variant bg-white font-mono text-body-lg focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]"
                      />
                      {errors.pinCode && (
                        <span role="alert" className="font-label text-label-sm text-light-error">
                          {errors.pinCode}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Emergency Contact Card */}
                <div className="rounded-xl border border-light-outline-variant bg-light-surface-container-lowest p-6 flex flex-col gap-4 shadow-sm">
                  <h3 className="font-headline text-title-md text-light-on-surface">
                    Emergency Next-of-Kin Contact
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="reg-em-name" className="font-label text-label-sm text-light-on-surface">
                        Contact Name *
                      </label>
                      <input
                        id="reg-em-name"
                        type="text"
                        placeholder="e.g. Rajesh Verma"
                        value={form.emergencyName}
                        onChange={(e) => updateField('emergencyName', e.target.value)}
                        className="px-4 py-3 rounded-md border border-light-outline-variant bg-white text-body-md focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]"
                      />
                      {errors.emergencyName && (
                        <span role="alert" className="font-label text-label-sm text-light-error">
                          {errors.emergencyName}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="reg-em-rel" className="font-label text-label-sm text-light-on-surface">
                        Relationship
                      </label>
                      <select
                        id="reg-em-rel"
                        value={form.emergencyRelation}
                        onChange={(e) =>
                          updateField(
                            'emergencyRelation',
                            e.target.value as RegistrationFormData['emergencyRelation']
                          )
                        }
                        className="px-4 py-3 rounded-md border border-light-outline-variant bg-white text-body-md focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]"
                      >
                        {RELATIONS.map((rel) => (
                          <option key={rel} value={rel}>
                            {rel}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="reg-em-phone" className="font-label text-label-sm text-light-on-surface">
                        Emergency Mobile *
                      </label>
                      <input
                        id="reg-em-phone"
                        type="tel"
                        inputMode="numeric"
                        placeholder="10-digit mobile"
                        value={form.emergencyPhone}
                        onChange={(e) =>
                          updateField('emergencyPhone', sanitizeDigits(e.target.value, 10))
                        }
                        className="px-4 py-3 rounded-md border border-light-outline-variant bg-white font-mono text-body-md focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]"
                      />
                      {errors.emergencyPhone && (
                        <span role="alert" className="font-label text-label-sm text-light-error">
                          {errors.emergencyPhone}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Payer / Insurance Tagging */}
                <div className="rounded-xl border border-light-outline-variant bg-light-surface-container-lowest p-6 flex flex-col gap-4 shadow-sm">
                  <h3 className="font-headline text-title-md text-light-on-surface">
                    Primary Billing / Payer Category
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {PAYER_TYPES.map((p) => (
                      <button
                        key={p.value}
                        type="button"
                        onClick={() => updateField('payerType', p.value)}
                        className={`p-3.5 rounded-lg border flex flex-col items-center gap-1.5 font-label text-label-sm cursor-pointer transition-colors ${
                          form.payerType === p.value
                            ? 'brand-bg text-white border-transparent shadow-sm'
                            : 'bg-light-surface-container-low text-light-on-surface border-light-outline-variant hover:border-[var(--brand-primary)]'
                        }`}
                      >
                        <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                          {p.icon}
                        </span>
                        <span className="whitespace-nowrap">{p.label}</span>
                      </button>
                    ))}
                  </div>

                  {form.payerType !== 'Self-Pay' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-light-outline-variant">
                      <div className="flex flex-col gap-1.5">
                        <label htmlFor="reg-payer-provider" className="font-label text-label-sm text-light-on-surface">
                          Insurer / TPA / Organization Name *
                        </label>
                        <input
                          id="reg-payer-provider"
                          type="text"
                          placeholder="e.g. Star Health & Allied Insurance"
                          value={form.payerProvider}
                          onChange={(e) => updateField('payerProvider', e.target.value)}
                          className="px-4 py-3 rounded-md border border-light-outline-variant bg-white text-body-md focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]"
                        />
                        {errors.payerProvider && (
                          <span role="alert" className="font-label text-label-sm text-light-error">
                            {errors.payerProvider}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label htmlFor="reg-payer-policy" className="font-label text-label-sm text-light-on-surface">
                          Policy / Member ID *
                        </label>
                        <input
                          id="reg-payer-policy"
                          type="text"
                          placeholder="e.g. SH-IND-884120"
                          value={form.payerPolicyNumber}
                          onChange={(e) => updateField('payerPolicyNumber', e.target.value)}
                          className="px-4 py-3 rounded-md border border-light-outline-variant bg-white font-mono text-body-md focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]"
                        />
                        {errors.payerPolicyNumber && (
                          <span role="alert" className="font-label text-label-sm text-light-error">
                            {errors.payerPolicyNumber}
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* STEP 4: REVIEW & CONSENT */}
            {step === 4 && (
              <div className="flex flex-col gap-5">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Identity & Personal Review */}
                  <div className="rounded-xl border border-light-outline-variant bg-light-surface-container-lowest p-5 flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex items-center justify-between pb-2.5 border-b border-light-outline-variant">
                        <span className="font-headline text-title-md text-light-on-surface">
                          Personal Details
                        </span>
                        <button
                          type="button"
                          onClick={() => setStep(2)}
                          className="font-label text-label-sm brand-text hover:underline cursor-pointer"
                        >
                          Edit
                        </button>
                      </div>
                      <dl className="mt-3 flex flex-col gap-2 text-body-md">
                        <div>
                          <dt className="text-label-sm text-light-on-surface-variant">Full Name</dt>
                          <dd className="font-label text-light-on-surface">
                            {form.title} {form.firstName} {form.lastName}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-label-sm text-light-on-surface-variant">Age &amp; Gender</dt>
                          <dd className="text-light-on-surface tabular-nums">
                            {form.age} yrs · {form.gender}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-label-sm text-light-on-surface-variant">Blood Group</dt>
                          <dd className="font-mono text-cat-rose">{form.bloodGroup}</dd>
                        </div>
                        {form.abhaId && (
                          <div>
                            <dt className="text-label-sm text-light-on-surface-variant">ABHA ID</dt>
                            <dd className="font-mono text-label-sm text-cat-violet">{form.abhaId}</dd>
                          </div>
                        )}
                      </dl>
                    </div>
                  </div>

                  {/* Contact & Emergency Review */}
                  <div className="rounded-xl border border-light-outline-variant bg-light-surface-container-lowest p-5 flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex items-center justify-between pb-2.5 border-b border-light-outline-variant">
                        <span className="font-headline text-title-md text-light-on-surface">
                          Contact &amp; Emergency
                        </span>
                        <button
                          type="button"
                          onClick={() => setStep(3)}
                          className="font-label text-label-sm brand-text hover:underline cursor-pointer"
                        >
                          Edit
                        </button>
                      </div>
                      <dl className="mt-3 flex flex-col gap-2 text-body-md">
                        <div>
                          <dt className="text-label-sm text-light-on-surface-variant">Verified Mobile</dt>
                          <dd className="font-mono text-light-on-surface">+91 {form.mobile}</dd>
                        </div>
                        <div>
                          <dt className="text-label-sm text-light-on-surface-variant">Address</dt>
                          <dd className="text-light-on-surface">
                            {form.address}, {form.city} - {form.pinCode}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-label-sm text-light-on-surface-variant">Emergency Contact</dt>
                          <dd className="text-light-on-surface">
                            {form.emergencyName} ({form.emergencyRelation}) · +91 {form.emergencyPhone}
                          </dd>
                        </div>
                      </dl>
                    </div>
                  </div>

                  {/* Payer Review */}
                  <div className="rounded-xl border border-light-outline-variant bg-light-surface-container-lowest p-5 flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex items-center justify-between pb-2.5 border-b border-light-outline-variant">
                        <span className="font-headline text-title-md text-light-on-surface">
                          Payer Account
                        </span>
                        <button
                          type="button"
                          onClick={() => setStep(3)}
                          className="font-label text-label-sm brand-text hover:underline cursor-pointer"
                        >
                          Edit
                        </button>
                      </div>
                      <dl className="mt-3 flex flex-col gap-2 text-body-md">
                        <div>
                          <dt className="text-label-sm text-light-on-surface-variant">Billing Category</dt>
                          <dd className="font-label brand-text">{form.payerType}</dd>
                        </div>
                        <div>
                          <dt className="text-label-sm text-light-on-surface-variant">Provider</dt>
                          <dd className="text-light-on-surface">
                            {form.payerType === 'Self-Pay'
                              ? 'Direct Patient Account'
                              : form.payerProvider}
                          </dd>
                        </div>
                        {form.payerType !== 'Self-Pay' && (
                          <div>
                            <dt className="text-label-sm text-light-on-surface-variant">Policy ID</dt>
                            <dd className="font-mono text-light-on-surface">
                              {form.payerPolicyNumber}
                            </dd>
                          </div>
                        )}
                      </dl>
                    </div>
                  </div>
                </div>

                {/* Consent Agreement Box */}
                <div className="rounded-xl border border-light-outline-variant bg-light-surface-container-low p-5 flex flex-col gap-3">
                  <label className="flex items-start gap-3.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.consentAccepted}
                      onChange={(e) => updateField('consentAccepted', e.target.checked)}
                      className="mt-1 w-5 h-5 rounded border-light-outline accent-[var(--brand-primary)] cursor-pointer shrink-0"
                    />
                    <span className="font-body text-body-md text-light-on-surface">
                      I confirm that the patient details entered above are accurate and consent to TrioTree Hospital creating my electronic health record (UHID) and sending appointment/lab notifications to <strong>+91 {form.mobile}</strong>.
                    </span>
                  </label>
                  {errors.consentAccepted && (
                    <p role="alert" className="font-label text-label-sm text-light-error flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">error</span>
                      <span>{errors.consentAccepted}</span>
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Bottom Step Action Bar */}
            <div className="flex flex-wrap items-center justify-between gap-4 pt-5 border-t border-light-outline-variant">
              <div>
                {step > 1 ? (
                  <button
                    type="button"
                    onClick={handlePrevious}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-md border border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container font-label text-label-lg text-light-on-surface cursor-pointer whitespace-nowrap"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      arrow_back
                    </span>
                    <span>Previous Step</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onBackHome}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-md border border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container font-label text-label-lg text-light-on-surface cursor-pointer whitespace-nowrap"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      close
                    </span>
                    <span>Cancel</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-3">
                {step < 4 ? (
                  <button
                    type="button"
                    onClick={handleNext}
                    className="inline-flex items-center gap-2 px-7 py-3.5 rounded-md brand-bg text-white font-label text-title-md hover:opacity-95 cursor-pointer whitespace-nowrap shadow-sm"
                  >
                    <span>Continue to {STEPS[step].title}</span>
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      arrow_forward
                    </span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleCompleteRegistration}
                    className="inline-flex items-center gap-2 px-7 py-3.5 rounded-md bg-cat-emerald text-white font-label text-title-md hover:opacity-95 cursor-pointer whitespace-nowrap shadow-sm"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      how_to_reg
                    </span>
                    <span>Complete Registration &amp; Issue UHID</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

function UhidQrSvg({ value }: { value: string }) {
  // Deterministic 11x11 visual QR matrix with standard 3 finder patterns
  const size = 11;
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const cells: { x: number; y: number }[] = [];
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const inTopLeft = x < 3 && y < 3;
      const inTopRight = x >= size - 3 && y < 3;
      const inBottomLeft = x < 3 && y >= size - 3;

      if (inTopLeft || inTopRight || inBottomLeft) {
        const lx = inTopRight ? x - (size - 3) : x;
        const ly = inBottomLeft ? y - (size - 3) : y;
        if (lx === 0 || lx === 2 || ly === 0 || ly === 2 || (lx === 1 && ly === 1)) {
          cells.push({ x, y });
        }
        continue;
      }

      const bitIndex = (y * size + x) % 29;
      const filled = ((hash >>> bitIndex) ^ (x * 7 + y * 13)) % 2 === 0;
      if (filled) {
        cells.push({ x, y });
      }
    }
  }

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      className="w-full h-full text-light-on-surface"
      shapeRendering="crispEdges"
      role="img"
      aria-label={`QR code for ${value}`}
    >
      {cells.map((cell) => (
        <rect
          key={`${cell.x}-${cell.y}`}
          x={cell.x}
          y={cell.y}
          width="0.92"
          height="0.92"
          fill="currentColor"
          rx="0.12"
        />
      ))}
    </svg>
  );
}
