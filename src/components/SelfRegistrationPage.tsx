import { useEffect, useMemo, useState } from 'react';
import { LanguageCode, PatientRecord, ServiceId, TRANSLATIONS } from '../data/kioskData';
import {
  DEMO_OTP,
  INITIAL_REGISTRATION_FORM,
  KioskRegStep,
  RegistrationFormData,
  RegistrationMethod,
  buildPatientRecordFromForm,
  calculateAgeFromDob,
  findPatientsByMobile,
  findPotentialDuplicates,
  getAbhaDemoProfile,
  isValidIndianMobile,
  lookupPinCode,
  lookupPreRegistration,
  maskMobileNumber,
  sanitizeDigits,
  validateExpressForm,
} from '../utils/registration';
import { KioskNumpad, KioskVirtualKeyboard } from './KioskKeypad';
import { ServiceIcon } from './ServiceIcons';

interface SelfRegistrationPageProps {
  language: LanguageCode;
  patients: PatientRecord[];
  activePatient?: PatientRecord | null;
  onBackHome: () => void;
  onEndSession?: () => void;
  onLoginPatient?: (uhid: string) => void;
  onRegisterPatient: (patient: PatientRecord) => void;
  onContinueToService: (serviceId: ServiceId, patientUhid?: string) => void;
  onNotify: (message: string) => void;
}

const STEPS: { step: KioskRegStep; title: string; subtitle: string }[] = [
  { step: 1, title: 'Verify or Scan QR', subtitle: 'Mobile OTP or ABHA QR' },
  { step: 2, title: 'Patient Profile', subtitle: 'Existing or quick form' },
  { step: 3, title: 'Confirm & UHID', subtitle: 'Consent & digital ID card' },
];

const TITLES: RegistrationFormData['title'][] = ['Mr.', 'Mrs.', 'Ms.', 'Master', 'Dr.'];
const RELATIONS: RegistrationFormData['kinRelation'][] = [
  'Spouse',
  'Parent',
  'Child',
  'Sibling',
  'Friend',
];
const BLOOD_GROUPS = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'];
const PAYER_TYPES: { value: PatientRecord['payer']['type']; label: string }[] = [
  { value: 'Self-Pay', label: 'Self-Pay' },
  { value: 'Insurance', label: 'Insurance / TPA' },
  { value: 'Corporate', label: 'Corporate' },
  { value: 'Government Scheme', label: 'Govt. Scheme' },
];

const CONSENT_TEXT: Record<LanguageCode, [string, string]> = {
  en: [
    'I hereby voluntarily consent to physical examination, radiological investigations (X-Ray, scans, etc.), blood/body fluid sample collection, and necessary emergency, diagnostic, or therapeutic procedures required for my medical care.',
    'I agree to the hospital maintaining my electronic health record (UHID) and sharing medical care information strictly in accordance with Government and insurance regulatory norms.',
  ],
  hi: [
    'मैं स्वेच्छा से शारीरिक जांच, रेडियोलॉजिकल परीक्षण (एक्स-रे, स्कैन आदि), रक्त/नमूना संग्रह तथा मेरे उपचार हेतु आवश्यक नैदानिक एवं आपातकालीन प्रक्रियाओं के लिए सहमति देता/देती हूँ।',
    'मैं अस्पताल द्वारा मेरे इलेक्ट्रॉनिक स्वास्थ्य रिकॉर्ड (UHID) के रखरखाव तथा सरकारी एवं बीमा नियमों के अनुसार आवश्यक चिकित्सा जानकारी साझा करने के लिए सहमत हूँ।',
  ],
  mr: [
    'मी स्वेच्छेने शारीरिक तपासणी, रेडिओलॉजिकल चाचण्या (एक्स-रे, स्कॅन इ.), रक्त/नमुना संकलन आणि माझ्या उपचारासाठी आवश्यक वैद्यकीय प्रक्रियांसाठी संमती देतो/देते.',
    'मी रुग्णालयाला माझा इलेक्ट्रॉनिक आरोग्य रेकॉर्ड (UHID) जतन करण्यास आणि शासकीय व विमा नियमांनुसार माहिती सामायिक करण्यास सहमत आहे.',
  ],
  ta: [
    'உடல் பரிசோதனை, எக்ஸ்-ரே/ஸ்கேன் சோதனைகள், இரத்த மாதிரி சேகரிப்பு மற்றும் எனது மருத்துவ சிகிச்சைக்குத் தேவையான பரிசோதனைகளுக்கு மனப்பூர்வமாக சம்மதிக்கிறேன்.',
    'மருத்துவமனை எனது மின்னணு மருத்துவப் பதிவை (UHID) பராமரிக்கவும், அரசு மற்றும் காப்பீட்டு விதிகளின்படி தகவல்களைப் பகிரவும் சம்மதிக்கிறேன்.',
  ],
};

type TextFieldKey =
  | 'firstName'
  | 'lastName'
  | 'pinCode'
  | 'locality'
  | 'address'
  | 'city'
  | 'state'
  | 'kinName'
  | 'kinPhone'
  | 'email'
  | 'idProofNumber'
  | 'preRegId';

const FIELD_LABELS: Record<TextFieldKey, string> = {
  firstName: 'First Name',
  lastName: 'Last Name',
  pinCode: 'PIN Code',
  locality: 'Locality / Area',
  address: 'House / Street',
  city: 'City',
  state: 'State',
  kinName: 'Kin Name',
  kinPhone: 'Kin Mobile',
  email: 'Email ID',
  idProofNumber: 'National ID Number',
  preRegId: 'Pre-Registered ID',
};

export function SelfRegistrationPage({
  language,
  patients,
  activePatient,
  onBackHome,
  onEndSession,
  onLoginPatient,
  onRegisterPatient,
  onContinueToService,
  onNotify,
}: SelfRegistrationPageProps) {
  const [step, setStep] = useState<KioskRegStep>(1);
  const [method, setMethod] = useState<RegistrationMethod>('hub');
  const [form, setForm] = useState<RegistrationFormData>(INITIAL_REGISTRATION_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Step 1 helpers
  const [showStep1QrScanner, setShowStep1QrScanner] = useState(false);
  const [scanningQr, setScanningQr] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);

  // Step 2 helpers
  const [existingSearch, setExistingSearch] = useState('');
  const [showOptionalDetails, setShowOptionalDetails] = useState(false);
  const [pinLookupNote, setPinLookupNote] = useState<string | null>(null);
  const [activeKeyboardField, setActiveKeyboardField] = useState<TextFieldKey | null>(null);

  // Step 3 helpers
  const [consentLang, setConsentLang] = useState<LanguageCode>(language);
  const [confirmedPatient, setConfirmedPatient] = useState<{
    record: PatientRecord;
    isExisting: boolean;
  } | null>(null);

  const t = TRANSLATIONS[language];
  const serviceCopy = t.services['self-registration'];

  useEffect(() => {
    setConsentLang(language);
  }, [language]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [step, method, confirmedPatient]);

  useEffect(() => {
    if (resendTimer <= 0) return;
    const id = window.setInterval(() => {
      setResendTimer((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [resendTimer]);

  const linkedPatients = useMemo(
    () => findPatientsByMobile(patients, form.mobile),
    [patients, form.mobile]
  );

  const filteredLinkedPatients = useMemo(() => {
    const q = existingSearch.trim().toLowerCase();
    if (!q) return linkedPatients;
    return linkedPatients.filter(
      (p) => p.name.toLowerCase().includes(q) || p.uhid.toLowerCase().includes(q)
    );
  }, [linkedPatients, existingSearch]);

  const potentialDuplicates = useMemo(
    () => findPotentialDuplicates(patients, form.firstName, form.lastName, form.mobile),
    [patients, form.firstName, form.lastName, form.mobile]
  );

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

  const handlePinChange = (raw: string) => {
    const digits = sanitizeDigits(raw, 6);
    const match = lookupPinCode(digits);
    setForm((prev) => ({
      ...prev,
      pinCode: digits,
      city: match ? match.city : prev.city,
      state: match ? match.state : prev.state,
      locality: match && !prev.locality ? match.localityHint : prev.locality,
    }));
    if (match) {
      setPinLookupNote(`Auto-filled: ${match.city}, ${match.state}`);
    } else {
      setPinLookupNote(null);
    }
    setErrors((prev) => {
      const next = { ...prev };
      delete next.pinCode;
      if (match) {
        delete next.city;
        delete next.locality;
      }
      return next;
    });
  };

  // Step 1: Send OTP
  const handleSendOtp = () => {
    if (!isValidIndianMobile(form.mobile)) {
      setErrors({ mobile: 'Enter a valid 10-digit mobile number starting with 6–9.' });
      return;
    }
    setErrors({});
    setForm((prev) => ({ ...prev, otpSent: true, otpCode: '', otpVerified: false }));
    setResendTimer(55);
    onNotify(`6-digit OTP sent to ${maskMobileNumber(form.mobile)} (Demo OTP: ${DEMO_OTP})`);
  };

  // Step 1: Verify 6-digit OTP
  const handleVerifyOtp = () => {
    if (form.otpCode.trim() !== DEMO_OTP) {
      setErrors({ otpCode: `Enter the 6-digit OTP (Demo kiosk code: ${DEMO_OTP}).` });
      return;
    }
    setErrors({});
    setForm((prev) => ({ ...prev, otpVerified: true }));
    setStep(2);
    setMethod('hub');
    onNotify('Mobile number verified.');
  };

  // Step 1 or Step 2: Instant ABHA / Aadhaar QR Scan Shortcut
  const handleSimulateQrScan = () => {
    setScanningQr(true);
    window.setTimeout(() => {
      const demo = getAbhaDemoProfile(form.mobile);
      setForm((prev) => ({ ...prev, ...demo }));
      setErrors({});
      setScanningQr(false);
      setShowStep1QrScanner(false);
      setStep(3);
      onNotify('ABHA / Aadhaar QR scanned — review details & accept consent.');
    }, 700);
  };

  // Step 2: Pre-Registered ID Lookup
  const handleFetchPreReg = (overrideCode?: string) => {
    const code = (overrideCode ?? form.preRegId).trim().toUpperCase();
    const match = lookupPreRegistration(code);
    if (!match) {
      setErrors({
        preRegId: 'Pre-registration ID not found. Try demo ID PRE-8821 or PRE-4409.',
      });
      return;
    }
    setForm((prev) => ({
      ...prev,
      ...match,
      preRegId: code,
      mobile: prev.mobile || '9876543210',
    }));
    setErrors({});
    setStep(3);
    onNotify(`Pre-registered profile loaded for ${match.firstName} ${match.lastName}.`);
  };

  // Step 2: Select an existing linked patient (zero duplicate!)
  const handleSelectExistingPatient = (patient: PatientRecord) => {
    setConfirmedPatient({ record: patient, isExisting: true });
    onLoginPatient?.(patient.uhid);
    setStep(3);
    onNotify(`Logged in as ${patient.name} (${patient.uhid})`);
  };

  // Step 2: Submit Express Short Form -> Step 3 Confirm & Consent
  const handleContinueFromManual = () => {
    const validation = validateExpressForm(form);
    if (!validation.valid) {
      setErrors(validation.errors);
      onNotify('Please complete the highlighted mandatory fields.');
      return;
    }
    setErrors({});
    setActiveKeyboardField(null);
    setStep(3);
  };

  // Step 3: Finalize Registration & Generate UHID
  const handleFinalizeRegistration = () => {
    if (!form.consentAccepted) {
      setErrors({
        consentAccepted: 'Please check the Medical Consent box to generate your UHID.',
      });
      return;
    }
    const newRecord = buildPatientRecordFromForm(form, patients.length);
    onRegisterPatient(newRecord);
    onLoginPatient?.(newRecord.uhid);
    setConfirmedPatient({ record: newRecord, isExisting: false });
    setErrors({});
    onNotify(`UHID ${newRecord.uhid} generated for ${newRecord.name}`);
  };

  const handleStepBack = () => {
    setErrors({});
    setActiveKeyboardField(null);
    if (confirmedPatient) {
      if (confirmedPatient.isExisting) {
        setConfirmedPatient(null);
        setStep(2);
        setMethod('hub');
      } else {
        onBackHome();
      }
      return;
    }
    if (step === 3) {
      setStep(2);
      setMethod(form.abhaScanned ? 'abha-scan' : form.preRegId ? 'pre-reg' : 'manual');
      return;
    }
    if (step === 2 && method !== 'hub') {
      setMethod('hub');
      return;
    }
    if (step === 2) {
      setStep(1);
      setForm((prev) => ({ ...prev, otpSent: false, otpCode: '' }));
      return;
    }
    if (showStep1QrScanner) {
      setShowStep1QrScanner(false);
      return;
    }
    if (form.otpSent) {
      setForm((prev) => ({ ...prev, otpSent: false, otpCode: '' }));
      return;
    }
    onBackHome();
  };

  const handleResetSession = () => {
    setForm(INITIAL_REGISTRATION_FORM);
    setErrors({});
    setStep(1);
    setMethod('hub');
    setShowStep1QrScanner(false);
    setConfirmedPatient(null);
    setActiveKeyboardField(null);
    setPinLookupNote(null);
    setResendTimer(0);
  };

  // Virtual Keyboard handlers for Step 2 manual form (functional updaters prevent dropped rapid taps)
  const handleVirtualKey = (char: string) => {
    if (!activeKeyboardField) return;
    if (activeKeyboardField === 'pinCode') {
      setForm((prev) => {
        const digits = sanitizeDigits(prev.pinCode + char, 6);
        const match = lookupPinCode(digits);
        if (match) {
          setPinLookupNote(`Auto-filled: ${match.city}, ${match.state}`);
        } else {
          setPinLookupNote(null);
        }
        return {
          ...prev,
          pinCode: digits,
          city: match ? match.city : prev.city,
          state: match ? match.state : prev.state,
          locality: match && !prev.locality ? match.localityHint : prev.locality,
        };
      });
      return;
    }
    if (activeKeyboardField === 'kinPhone') {
      setForm((prev) => ({
        ...prev,
        kinPhone: sanitizeDigits(prev.kinPhone + char, 10),
      }));
      return;
    }
    const field = activeKeyboardField;
    setForm((prev) => ({
      ...prev,
      [field]: String(prev[field] || '') + char,
    }));
  };

  const handleVirtualBackspace = () => {
    if (!activeKeyboardField) return;
    if (activeKeyboardField === 'pinCode') {
      setForm((prev) => {
        const digits = prev.pinCode.slice(0, -1);
        if (digits.length < 6) setPinLookupNote(null);
        return { ...prev, pinCode: digits };
      });
      return;
    }
    const field = activeKeyboardField;
    setForm((prev) => ({
      ...prev,
      [field]: String(prev[field] || '').slice(0, -1),
    }));
  };

  const handleVirtualClear = () => {
    if (!activeKeyboardField) return;
    if (activeKeyboardField === 'pinCode') {
      handlePinChange('');
      return;
    }
    updateField(activeKeyboardField, '');
  };

  const activeStepMeta = STEPS[step - 1];

  return (
    <div className="flex-1 w-full flex flex-col lg:flex-row">
      {/* Left Branded Kiosk Rail (Compact for maximum Kiosk Touchscreen workspace) */}
      <aside className="brand-sidebar text-light-on-primary lg:w-72 xl:w-80 shrink-0 flex flex-col justify-between relative overflow-hidden lg:rounded-r-[32px] p-gutter-lg gap-gutter-lg">
        <div
          className="absolute -top-16 -right-16 w-48 h-48 rounded-full border border-light-on-primary/15 pointer-events-none"
          aria-hidden="true"
        />
        <div
          className="hidden lg:block absolute bottom-20 left-1/2 -translate-x-1/2 w-56 h-56 rounded-full border border-light-on-primary/10 pointer-events-none"
          aria-hidden="true"
        />

        <div className="relative z-10 flex flex-col gap-5">
          {/* Kiosk Top Navigation Controls */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleStepBack}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-full bg-light-surface-container-lowest/15 hover:bg-light-surface-container-lowest/25 border border-light-on-primary/25 text-light-on-primary font-label text-label-sm cursor-pointer whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                arrow_back
              </span>
              <span>Back</span>
            </button>

            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-full bg-light-surface-container-lowest/15 hover:bg-light-surface-container-lowest/25 border border-light-on-primary/25 text-light-on-primary font-label text-label-sm cursor-pointer whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                home
              </span>
              <span>Home</span>
            </button>
          </div>

          {/* Kiosk Screen Identity */}
          <div className="flex flex-col gap-1">
            <span className="font-mono text-mono-sm text-light-on-primary/80">
              EXPRESS KIOSK FLOW
            </span>
            <h1 className="font-display text-display-lg-mobile lg:text-[30px] lg:leading-[36px] text-light-on-primary">
              {serviceCopy.title}
            </h1>
            <p className="font-body text-body-md text-light-on-primary/90">
              Fast touch registration with built-in keypad &amp; ABHA QR scan.
            </p>
          </div>

          {/* 3-Step Vertical Kiosk Stepper */}
          <nav aria-label="Registration Steps" className="hidden lg:flex flex-col gap-2.5 pt-1">
            {STEPS.map((item) => {
              const isCompleted = confirmedPatient !== null || step > item.step;
              const isCurrent = confirmedPatient === null && step === item.step;
              const canJump = confirmedPatient === null && item.step < step;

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
                  className={`w-full text-left px-3.5 py-3.5 rounded-xl border transition-colors flex items-center gap-3 ${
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

        {/* Bottom Kiosk Speed & End Session Controls */}
        <div className="hidden lg:flex flex-col gap-3 relative z-10 pt-4 border-t border-light-on-primary/15">
          <div className="rounded-xl bg-light-surface-container-lowest/10 border border-light-on-primary/15 p-3 flex items-center justify-between">
            <div>
              <span className="font-mono text-label-sm text-light-on-primary block">~15s QR · ~45s Form</span>
              <span className="font-body text-[11px] text-light-on-primary/80">Auto-clears after print</span>
            </div>
            <span className="material-symbols-outlined text-2xl text-light-on-primary/90" aria-hidden="true">
              bolt
            </span>
          </div>

          {activePatient || confirmedPatient ? (
            <button
              type="button"
              onClick={() => {
                handleResetSession();
                if (onEndSession) {
                  onEndSession();
                } else {
                  onBackHome();
                }
              }}
              className="w-full py-2.5 px-4 rounded-xl bg-light-error/90 hover:bg-light-error text-white font-label text-label-lg flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                logout
              </span>
              <span>End Session</span>
            </button>
          ) : (
            <div className="rounded-xl bg-white/10 border border-white/15 px-3.5 py-2.5 text-center">
              <span className="font-mono text-[10px] uppercase tracking-wider text-white/75 block">
                NO ACTIVE SESSION
              </span>
              <span className="font-body text-[11px] text-white/85 block mt-0.5">
                Verify mobile OTP or ABHA QR to begin
              </span>
            </div>
          )}
        </div>
      </aside>

      {/* Right Main Kiosk Touch Workspace */}
      <main className="flex-1 p-gutter-md md:p-gutter-lg xl:p-gutter-xl flex flex-col gap-5 w-full max-w-6xl mx-auto">
        {/* Top Workspace Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-light-outline-variant">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-cat-emerald-tint border border-cat-emerald/25 flex items-center justify-center shrink-0">
              <ServiceIcon id="self-registration" />
            </div>
            <div>
              <div className="flex items-center gap-2 text-label-sm text-light-on-surface-variant font-label">
                <span>Self Registration</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono brand-text tabular-nums">
                  {confirmedPatient ? 'UHID Ready' : `Step ${step} of 3`}
                </span>
              </div>
              <h2 className="font-headline text-headline-md md:text-headline-lg text-light-on-surface leading-tight">
                {confirmedPatient
                  ? confirmedPatient.isExisting
                    ? 'Existing Patient Profile Verified'
                    : 'Registration Complete — Digital UHID Ready'
                  : step === 1 && showStep1QrScanner
                  ? 'Scan ABHA / Aadhaar QR'
                  : step === 2 && method === 'manual'
                  ? 'Quick Patient Details'
                  : step === 2 && method === 'pre-reg'
                  ? 'Pre-Registered Patient Lookup'
                  : activeStepMeta.title}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {step === 2 && method === 'manual' && !confirmedPatient && (
              <button
                type="button"
                onClick={() =>
                  setActiveKeyboardField((prev) => (prev ? null : 'firstName'))
                }
                className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border font-label text-label-sm cursor-pointer whitespace-nowrap ${
                  activeKeyboardField
                    ? 'brand-bg text-white border-transparent'
                    : 'bg-light-surface-container-lowest border-light-outline-variant text-light-on-surface hover:bg-light-surface-container'
                }`}
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  keyboard
                </span>
                <span>{activeKeyboardField ? 'Hide Keyboard' : 'Touch Keyboard'}</span>
              </button>
            )}

            {!confirmedPatient && (
              <button
                type="button"
                onClick={handleResetSession}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container font-label text-label-sm text-light-on-surface cursor-pointer whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  restart_alt
                </span>
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        {/* Mobile 3-Step Indicator */}
        {!confirmedPatient && (
          <div className="grid grid-cols-3 gap-2 lg:hidden" aria-label="Step progress">
            {STEPS.map((item) => {
              const isActive = step === item.step;
              const isDone = step > item.step;
              return (
                <div
                  key={item.step}
                  className={`rounded-lg px-2 py-2 border text-center ${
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

        {/* =====================================================================
            STEP 1: MOBILE OTP + ALWAYS-ON KIOSK NUMPAD + ABHA QR EXPRESS SHORTCUT
            ===================================================================== */}
        {step === 1 && !confirmedPatient && (
          <>
            {showStep1QrScanner ? (
              <div className="rounded-2xl border border-cat-violet/35 bg-light-surface-container-lowest p-6 shadow-sm flex flex-col md:flex-row items-center gap-6">
                <div className="w-full md:w-72 h-64 rounded-2xl bg-[#141022] text-white relative overflow-hidden flex flex-col items-center justify-center p-5 shrink-0 border border-cat-violet/50">
                  <div className="ai-grid-bg absolute inset-0 opacity-35" aria-hidden="true" />
                  <div className="relative z-10 w-40 h-40 rounded-xl border-2 border-violet-400 flex items-center justify-center">
                    <span className="material-symbols-outlined text-7xl text-violet-200" aria-hidden="true">
                      qr_code_2
                    </span>
                    <div className="ai-scan-beam absolute left-2 right-2 h-1 rounded-full" />
                  </div>
                  <span className="relative z-10 font-mono text-label-sm text-violet-200 mt-3">
                    {scanningQr ? 'READING ABDM / AADHAAR QR...' : 'PLACE QR UNDER SCANNER'}
                  </span>
                </div>

                <div className="flex-1 flex flex-col gap-4">
                  <div>
                    <span className="font-mono text-label-sm text-cat-violet">
                      FASTEST SHORTCUT · ~15 SECONDS
                    </span>
                    <h3 className="font-headline text-headline-md text-light-on-surface mt-1">
                      Hold your ABHA or Aadhaar QR under the Kiosk Reader
                    </h3>
                    <p className="font-body text-body-md text-light-on-surface-variant mt-1">
                      Automatically fills Name, Date of Birth, Gender, Verified Mobile &amp; Address — skip straight to confirmation &amp; UHID printing!
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <button
                      type="button"
                      disabled={scanningQr}
                      onClick={handleSimulateQrScan}
                      className="ai-cta-btn inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl font-label text-title-md cursor-pointer"
                    >
                      <span className="material-symbols-outlined" aria-hidden="true">
                        qr_code_scanner
                      </span>
                      <span>
                        {scanningQr ? 'Scanning QR...' : 'Simulate ABHA / Aadhaar QR Scan'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowStep1QrScanner(false)}
                      className="px-5 py-3.5 rounded-xl border border-light-outline-variant bg-light-surface-container-low hover:bg-light-surface-container font-label text-label-lg text-light-on-surface cursor-pointer"
                    >
                      Use Mobile OTP Instead
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                {/* Left Main Verification Column */}
                <div className="lg:col-span-7 flex flex-col gap-4">
                  {/* Express ABHA / Aadhaar QR Shortcut Banner */}
                  <div className="ai-banner border rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xs">
                    <div className="ai-grid-bg absolute inset-0 opacity-50 pointer-events-none" aria-hidden="true" />
                    <div className="relative z-10 flex items-center gap-3.5">
                      <div className="w-12 h-12 rounded-xl bg-white border border-cat-violet/30 flex items-center justify-center shrink-0 text-cat-violet shadow-xs">
                        <span className="material-symbols-outlined text-2xl" aria-hidden="true">
                          qr_code_scanner
                        </span>
                      </div>
                      <div>
                        <span className="font-mono text-label-sm text-cat-violet block">
                          EXPRESS SHORTCUT · 15 SEC
                        </span>
                        <h3 className="font-headline text-title-md text-light-on-surface">
                          Have ABHA or Aadhaar Card? Scan QR &amp; Skip Typing
                        </h3>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowStep1QrScanner(true)}
                      className="relative z-10 ai-cta-btn px-5 py-3 rounded-xl font-label text-label-lg whitespace-nowrap shrink-0 cursor-pointer w-full sm:w-auto inline-flex items-center justify-center gap-2"
                    >
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        qr_code_2
                      </span>
                      <span>Scan ABHA / Aadhaar QR</span>
                    </button>
                  </div>

                  {/* Mobile + 6-Digit OTP Card */}
                  <div className="flex-1 rounded-2xl border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:p-6 shadow-sm flex flex-col justify-between gap-5">
                    {!form.otpSent ? (
                      <div className="flex flex-col gap-4">
                        <div>
                          <span className="font-label text-label-sm brand-text">
                            STEP 1 · MOBILE VERIFICATION
                          </span>
                          <h3 className="font-headline text-headline-md text-light-on-surface mt-0.5">
                            Enter mobile number to link or register
                          </h3>
                          <p className="font-body text-body-md text-light-on-surface-variant mt-1">
                            We check existing patient records linked to your number and send a 6-digit OTP.
                          </p>
                        </div>

                        <div className="flex flex-col gap-2">
                          <label htmlFor="kiosk-mobile" className="font-label text-label-sm text-light-on-surface">
                            Mobile Number *
                          </label>
                          <div className="flex items-stretch">
                            <span className="inline-flex items-center px-4 rounded-l-xl border-2 border-r-0 border-light-outline-variant bg-light-surface-container-low font-mono text-title-lg text-light-on-surface">
                              +91
                            </span>
                            <input
                              id="kiosk-mobile"
                              type="tel"
                              inputMode="numeric"
                              placeholder="Tap keypad or type 10 digits"
                              value={form.mobile}
                              onChange={(e) => updateField('mobile', sanitizeDigits(e.target.value, 10))}
                              className="flex-1 min-w-0 px-4 py-3.5 rounded-r-xl border-2 border-light-outline-variant bg-white font-mono text-headline-md tracking-wider text-light-on-surface focus:outline-none focus:border-[var(--brand-primary)]"
                            />
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                            <span className="font-body text-label-sm text-light-on-surface-variant">
                              Tap digits on the keypad on the right
                            </span>
                            <button
                              type="button"
                              onClick={() => updateField('mobile', '9876543210')}
                              className="font-mono text-label-sm px-2.5 py-1 rounded-md bg-light-surface-container-low border border-light-outline-variant hover:border-[var(--brand-primary)] brand-text cursor-pointer"
                            >
                              Demo: 9876543210
                            </button>
                          </div>

                          {errors.mobile && (
                            <p role="alert" className="font-label text-label-sm text-light-error flex items-center gap-1.5">
                              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                                error
                              </span>
                              <span>{errors.mobile}</span>
                            </p>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={handleSendOtp}
                          className="w-full sm:w-fit px-8 py-4 rounded-xl brand-bg text-white font-label text-title-md hover:opacity-95 cursor-pointer inline-flex items-center justify-center gap-2 shadow-sm active:scale-[0.99]"
                        >
                          <span>Get 6-Digit OTP</span>
                          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                            arrow_forward
                          </span>
                        </button>
                      </div>
                    ) : (
                      /* In-place 6-digit OTP Entry */
                      <div className="flex flex-col gap-4">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <span className="font-label text-label-sm brand-text">
                              OTP VERIFICATION
                            </span>
                            <h3 className="font-headline text-headline-md text-light-on-surface mt-0.5">
                              Enter the 6-digit OTP sent to{' '}
                              <span className="font-mono brand-text">{maskMobileNumber(form.mobile)}</span>
                            </h3>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setForm((prev) => ({ ...prev, otpSent: false, otpCode: '' }));
                              setErrors({});
                            }}
                            className="px-3 py-1.5 rounded-lg border border-light-outline-variant bg-light-surface-container-low hover:bg-light-surface-container font-label text-label-sm text-light-on-surface cursor-pointer"
                          >
                            Change Number
                          </button>
                        </div>

                        {/* 6 Tactile OTP Boxes + Accessible Hidden/Sync Input */}
                        <div className="flex flex-col gap-2">
                          <label htmlFor="kiosk-otp" className="sr-only">
                            Enter 6-Digit Verification OTP
                          </label>
                          <div className="grid grid-cols-6 gap-2 sm:gap-3">
                            {[0, 1, 2, 3, 4, 5].map((idx) => {
                              const digit = form.otpCode[idx] || '';
                              const isCurrent = form.otpCode.length === idx;
                              return (
                                <div
                                  key={idx}
                                  className={`h-14 sm:h-16 rounded-xl border-2 flex items-center justify-center font-mono text-headline-md transition-colors ${
                                    digit
                                      ? 'border-[var(--brand-primary)] bg-[var(--brand-tint)] text-light-on-surface'
                                      : isCurrent
                                      ? 'border-[var(--brand-primary)] bg-white text-light-on-surface'
                                      : 'border-light-outline-variant bg-light-surface-container-low text-light-on-surface-variant'
                                  }`}
                                >
                                  {digit || (isCurrent ? '|' : '')}
                                </div>
                              );
                            })}
                          </div>
                          <input
                            id="kiosk-otp"
                            type="text"
                            inputMode="numeric"
                            aria-label="Enter 6-Digit Verification OTP"
                            placeholder="Type or use keypad: 123456"
                            value={form.otpCode}
                            onChange={(e) => updateField('otpCode', sanitizeDigits(e.target.value, 6))}
                            className="mt-1 px-3.5 py-2.5 rounded-lg border border-light-outline-variant bg-white font-mono text-body-md text-light-on-surface focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]"
                          />
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 text-label-sm">
                            {resendTimer > 0 ? (
                              <span className="font-mono text-cat-rose tabular-nums">
                                Resend OTP in 0:{String(resendTimer).padStart(2, '0')}
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={handleSendOtp}
                                className="font-label brand-text hover:underline cursor-pointer"
                              >
                                Resend OTP
                              </button>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => updateField('otpCode', DEMO_OTP)}
                            className="font-mono text-label-sm px-2.5 py-1 rounded-md bg-cat-blue-tint text-cat-blue cursor-pointer"
                          >
                            Demo OTP: {DEMO_OTP} (Tap to fill)
                          </button>
                        </div>

                        {errors.otpCode && (
                          <p role="alert" className="font-label text-label-sm text-light-error flex items-center gap-1.5">
                            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                              error
                            </span>
                            <span>{errors.otpCode}</span>
                          </p>
                        )}

                        <button
                          type="button"
                          onClick={handleVerifyOtp}
                          className="w-full sm:w-fit px-8 py-4 rounded-xl bg-cat-emerald text-white font-label text-title-md hover:opacity-95 cursor-pointer inline-flex items-center justify-center gap-2 shadow-sm active:scale-[0.99]"
                        >
                          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                            verified
                          </span>
                          <span>Verify &amp; Continue</span>
                        </button>
                      </div>
                    )}

                    {/* Clean 3-Point Trust Strip (matching old Kiosk reassurance in modern TrioTree style) */}
                    <div className="grid grid-cols-3 gap-3 pt-4 border-t border-light-outline-variant">
                      <div className="flex items-center gap-2">
                        <span className="w-8 h-8 rounded-lg bg-cat-blue-tint text-cat-blue flex items-center justify-center shrink-0">
                          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                            shield
                          </span>
                        </span>
                        <span className="font-label text-label-sm text-light-on-surface-variant leading-tight">
                          Encrypted &amp; Private
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="w-8 h-8 rounded-lg bg-cat-emerald-tint text-cat-emerald flex items-center justify-center shrink-0">
                          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                            sms
                          </span>
                        </span>
                        <span className="font-label text-label-sm text-light-on-surface-variant leading-tight">
                          Instant 6-Digit OTP
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="w-8 h-8 rounded-lg bg-cat-violet-tint text-cat-violet flex items-center justify-center shrink-0">
                          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                            schedule
                          </span>
                        </span>
                        <span className="font-label text-label-sm text-light-on-surface-variant leading-tight">
                          Under 45 Seconds
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Always-Visible Tactile Kiosk Numpad */}
                <div className="lg:col-span-5">
                  <KioskNumpad
                    title={form.otpSent ? 'Enter 6-Digit OTP' : 'Enter Mobile Using Keypad'}
                    subtitle={
                      form.otpSent
                        ? `Digits entered: ${form.otpCode.length} / 6`
                        : `Digits entered: ${form.mobile.length} / 10`
                    }
                    onDigit={(d) => {
                      setForm((prev) =>
                        !prev.otpSent
                          ? { ...prev, mobile: sanitizeDigits(prev.mobile + d, 10) }
                          : { ...prev, otpCode: sanitizeDigits(prev.otpCode + d, 6) }
                      );
                      setErrors((prev) => {
                        if (!prev.mobile && !prev.otpCode) return prev;
                        const next = { ...prev };
                        delete next.mobile;
                        delete next.otpCode;
                        return next;
                      });
                    }}
                    onBackspace={() => {
                      setForm((prev) =>
                        !prev.otpSent
                          ? { ...prev, mobile: prev.mobile.slice(0, -1) }
                          : { ...prev, otpCode: prev.otpCode.slice(0, -1) }
                      );
                    }}
                    onClear={() => {
                      setForm((prev) =>
                        !prev.otpSent
                          ? { ...prev, mobile: '' }
                          : { ...prev, otpCode: '' }
                      );
                    }}
                  />
                </div>
              </div>
            )}
          </>
        )}

        {/* =====================================================================
            STEP 2: EXISTING LINKED PATIENTS HUB + 3 MODERN SHORTCUTS / SHORT FORM
            ===================================================================== */}
        {step === 2 && !confirmedPatient && (
          <div className="flex flex-col gap-5">
            {/* Verified Mobile Status Strip */}
            <div className="rounded-xl bg-light-surface-container-low border border-light-outline-variant px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-full bg-cat-emerald text-white flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-label-lg" aria-hidden="true">
                    check
                  </span>
                </span>
                <span className="font-label text-label-lg text-light-on-surface">
                  Verified Mobile:{' '}
                  <strong className="font-mono brand-text">+91 {form.mobile}</strong>
                </span>
              </div>
              {method !== 'hub' && (
                <button
                  type="button"
                  onClick={() => {
                    setMethod('hub');
                    setActiveKeyboardField(null);
                  }}
                  className="font-label text-label-sm brand-text hover:underline cursor-pointer"
                >
                  View All Registration Options
                </button>
              )}
            </div>

            {/* MODE 2A: LINKED PATIENTS HUB + 3 EXPRESS SHORTCUT CARDS */}
            {method === 'hub' && (
              <div className="flex flex-col gap-6">
                {/* Linked Existing Patients Section (Prevents Duplicate Registrations!) */}
                {linkedPatients.length > 0 && (
                  <section className="rounded-2xl border border-light-outline-variant bg-light-surface-container-lowest p-5 shadow-sm flex flex-col gap-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <span className="font-mono text-label-sm text-cat-emerald">
                          EXISTING RECORDS FOUND · 1-TAP SELECT
                        </span>
                        <h3 className="font-headline text-title-lg text-light-on-surface">
                          Already registered with +91 {form.mobile}? Tap your profile
                        </h3>
                      </div>
                      {linkedPatients.length > 2 && (
                        <input
                          type="text"
                          placeholder="Search name or UHID..."
                          value={existingSearch}
                          onChange={(e) => setExistingSearch(e.target.value)}
                          className="px-3.5 py-2 rounded-lg border border-light-outline-variant bg-light-surface-container-low text-body-md"
                        />
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {filteredLinkedPatients.map((patient) => (
                        <button
                          key={patient.uhid}
                          type="button"
                          onClick={() => handleSelectExistingPatient(patient)}
                          className="p-4 rounded-xl border-2 border-light-outline-variant hover:border-[var(--brand-primary)] bg-light-surface-container-low hover:bg-[var(--brand-tint)] text-left flex items-center justify-between gap-4 transition-colors cursor-pointer"
                        >
                          <div className="flex items-center gap-3.5 min-w-0">
                            <span className="w-12 h-12 rounded-full brand-logo-badge font-headline text-title-md flex items-center justify-center shrink-0">
                              {patient.name
                                .split(' ')
                                .map((n) => n[0])
                                .slice(0, 2)
                                .join('')}
                            </span>
                            <div className="min-w-0">
                              <span className="font-headline text-title-md text-light-on-surface block truncate">
                                {patient.name}
                              </span>
                              <span className="font-mono text-label-sm brand-text block">
                                {patient.uhid}
                              </span>
                              <span className="font-body text-label-sm text-light-on-surface-variant">
                                {patient.age} yrs · {patient.gender} · Blood {patient.bloodGroup}
                              </span>
                            </div>
                          </div>
                          <span className="px-4 py-2.5 rounded-lg brand-bg text-white font-label text-label-sm whitespace-nowrap shrink-0 inline-flex items-center gap-1">
                            <span>Select</span>
                            <span className="material-symbols-outlined text-label-lg" aria-hidden="true">
                              arrow_forward
                            </span>
                          </span>
                        </button>
                      ))}
                    </div>
                  </section>
                )}

                {/* 3 Modern Express New-Patient Shortcut Cards (Upgrading Old Screen 3) */}
                <section className="flex flex-col gap-3">
                  <div>
                    <h3 className="font-headline text-title-lg text-light-on-surface">
                      {linkedPatients.length > 0
                        ? 'Or Register a New Family Member / Patient'
                        : 'Choose the Fastest Way to Register'}
                    </h3>
                    <p className="font-body text-body-md text-light-on-surface-variant">
                      Pick a touch shortcut below — QR scan and Pre-Registered ID skip manual typing.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Shortcut 1: Scan ABHA / Aadhaar QR */}
                    <button
                      type="button"
                      onClick={() => setMethod('abha-scan')}
                      className="kiosk-card p-5 rounded-2xl border-2 border-cat-violet/35 bg-cat-violet-tint/35 text-left flex flex-col justify-between gap-4 min-h-52 cursor-pointer"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="w-14 h-14 rounded-xl bg-cat-violet text-white flex items-center justify-center shadow-xs">
                          <span className="material-symbols-outlined text-3xl" aria-hidden="true">
                            qr_code_scanner
                          </span>
                        </span>
                        <span className="font-mono text-label-sm px-2.5 py-1 rounded-md bg-white border border-cat-violet/25 text-cat-violet">
                          FASTEST · 15s
                        </span>
                      </div>
                      <div>
                        <h4 className="font-headline text-title-lg text-light-on-surface">
                          Register With ABHA / Aadhaar QR
                        </h4>
                        <p className="font-body text-body-md text-light-on-surface-variant mt-1">
                          Scan your Aadhaar or ABHA QR code to auto-fill all details instantly.
                        </p>
                      </div>
                      <span className="font-label text-label-lg text-cat-violet inline-flex items-center gap-1">
                        <span>Open QR Scanner</span>
                        <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                          arrow_forward
                        </span>
                      </span>
                    </button>

                    {/* Shortcut 2: Quick Express Manual Form */}
                    <button
                      type="button"
                      onClick={() => setMethod('manual')}
                      className="kiosk-card p-5 rounded-2xl border-2 border-light-outline-variant bg-light-surface-container-lowest text-left flex flex-col justify-between gap-4 min-h-52 cursor-pointer"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="w-14 h-14 rounded-xl bg-cat-emerald-tint text-cat-emerald flex items-center justify-center">
                          <span className="material-symbols-outlined text-3xl" aria-hidden="true">
                            edit_note
                          </span>
                        </span>
                        <span className="font-mono text-label-sm px-2.5 py-1 rounded-md bg-cat-emerald-tint text-cat-emerald">
                          SHORT FORM · 45s
                        </span>
                      </div>
                      <div>
                        <h4 className="font-headline text-title-lg text-light-on-surface">
                          Quick Register (Without Aadhaar)
                        </h4>
                        <p className="font-body text-body-md text-light-on-surface-variant mt-1">
                          Streamlined essential fields with PIN auto-fill and touch keyboard.
                        </p>
                      </div>
                      <span className="font-label text-label-lg brand-text inline-flex items-center gap-1">
                        <span>Start Short Form</span>
                        <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                          arrow_forward
                        </span>
                      </span>
                    </button>

                    {/* Shortcut 3: Pre-Registered ID */}
                    <button
                      type="button"
                      onClick={() => setMethod('pre-reg')}
                      className="kiosk-card p-5 rounded-2xl border-2 border-light-outline-variant bg-light-surface-container-lowest text-left flex flex-col justify-between gap-4 min-h-52 cursor-pointer"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="w-14 h-14 rounded-xl bg-cat-blue-tint text-cat-blue flex items-center justify-center">
                          <span className="material-symbols-outlined text-3xl" aria-hidden="true">
                            badge
                          </span>
                        </span>
                        <span className="font-mono text-label-sm px-2.5 py-1 rounded-md bg-cat-blue-tint text-cat-blue">
                          ONLINE / APP ID
                        </span>
                      </div>
                      <div>
                        <h4 className="font-headline text-title-lg text-light-on-surface">
                          Register With Pre-Registered ID
                        </h4>
                        <p className="font-body text-body-md text-light-on-surface-variant mt-1">
                          Pre-registered online? Enter your code to fetch details &amp; print UHID.
                        </p>
                      </div>
                      <span className="font-label text-label-lg text-cat-blue inline-flex items-center gap-1">
                        <span>Enter Pre-Reg ID</span>
                        <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                          arrow_forward
                        </span>
                      </span>
                    </button>
                  </div>
                </section>
              </div>
            )}

            {/* MODE 2B: ABHA / AADHAAR QR SCANNER */}
            {method === 'abha-scan' && (
              <div className="rounded-2xl border border-cat-violet/35 bg-light-surface-container-lowest p-6 shadow-sm flex flex-col md:flex-row items-center gap-6">
                <div className="w-full md:w-72 h-60 rounded-2xl bg-[#141022] text-white relative overflow-hidden flex flex-col items-center justify-center p-5 shrink-0 border border-cat-violet/50">
                  <div className="ai-grid-bg absolute inset-0 opacity-35" aria-hidden="true" />
                  <div className="relative z-10 w-36 h-36 rounded-xl border-2 border-violet-400 flex items-center justify-center">
                    <span className="material-symbols-outlined text-6xl text-violet-200" aria-hidden="true">
                      qr_code_2
                    </span>
                    <div className="ai-scan-beam absolute left-2 right-2 h-1 rounded-full" />
                  </div>
                  <span className="relative z-10 font-mono text-label-sm text-violet-200 mt-3">
                    {scanningQr ? 'READING QR...' : 'ALIGN QR INSIDE FRAME'}
                  </span>
                </div>

                <div className="flex-1 flex flex-col gap-4">
                  <h3 className="font-headline text-headline-md text-light-on-surface">
                    Scan ABHA Health Card or Aadhaar QR
                  </h3>
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    Verified demographics will be pre-filled automatically and linked to your mobile{' '}
                    <strong className="font-mono">+91 {form.mobile}</strong>.
                  </p>
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      disabled={scanningQr}
                      onClick={handleSimulateQrScan}
                      className="ai-cta-btn inline-flex items-center gap-2 px-6 py-3.5 rounded-xl font-label text-title-md cursor-pointer"
                    >
                      <span className="material-symbols-outlined" aria-hidden="true">
                        qr_code_scanner
                      </span>
                      <span>
                        {scanningQr ? 'Scanning...' : 'Simulate ABHA / Aadhaar QR Scan'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setMethod('hub')}
                      className="px-5 py-3.5 rounded-xl border border-light-outline-variant bg-light-surface-container-low font-label text-label-lg cursor-pointer"
                    >
                      Back
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* MODE 2C: PRE-REGISTERED ID LOOKUP */}
            {method === 'pre-reg' && (
              <div className="rounded-2xl border border-light-outline-variant bg-light-surface-container-lowest p-6 shadow-sm flex flex-col gap-5 max-w-2xl">
                <div>
                  <h3 className="font-headline text-title-lg text-light-on-surface">
                    Enter Your Pre-Registration Code
                  </h3>
                  <p className="font-body text-body-md text-light-on-surface-variant mt-0.5">
                    Find this code in your SMS or TrioTree Mobile App confirmation.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    type="text"
                    aria-label="Pre-Registration ID"
                    placeholder="e.g. PRE-8821"
                    value={form.preRegId}
                    onChange={(e) => updateField('preRegId', e.target.value.toUpperCase())}
                    className="flex-1 px-4 py-3.5 rounded-xl border-2 border-light-outline-variant bg-white font-mono text-title-lg uppercase tracking-wider focus:outline-none focus:border-[var(--brand-primary)]"
                  />
                  <button
                    type="button"
                    onClick={() => handleFetchPreReg()}
                    className="px-7 py-3.5 rounded-xl brand-bg text-white font-label text-title-md cursor-pointer whitespace-nowrap"
                  >
                    Fetch Details
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    Quick demo codes:
                  </span>
                  <button
                    type="button"
                    onClick={() => handleFetchPreReg('PRE-8821')}
                    className="px-3 py-1.5 rounded-lg bg-cat-blue-tint text-cat-blue font-mono text-label-sm cursor-pointer"
                  >
                    PRE-8821 (Aryan Rajput)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleFetchPreReg('PRE-4409')}
                    className="px-3 py-1.5 rounded-lg bg-cat-blue-tint text-cat-blue font-mono text-label-sm cursor-pointer"
                  >
                    PRE-4409 (Neha Kapoor)
                  </button>
                </div>

                {errors.preRegId && (
                  <p role="alert" className="font-label text-label-sm text-light-error">
                    {errors.preRegId}
                  </p>
                )}
              </div>
            )}

            {/* MODE 2D: STREAMLINED SHORT KIOSK FORM (Replaces overwhelming 19-field legacy form!) */}
            {method === 'manual' && (
              <div className="flex flex-col gap-5">
                {/* Compact Essential Fields Grid */}
                <div className="rounded-2xl border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:p-6 shadow-sm flex flex-col gap-5">
                  {/* Section A: Patient Identity */}
                  <div className="flex flex-col gap-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-headline text-title-md text-light-on-surface">
                        1. Patient Identity
                      </h3>
                      <div className="flex flex-wrap gap-1.5">
                        {TITLES.map((sal) => (
                          <button
                            key={sal}
                            type="button"
                            onClick={() => updateField('title', sal)}
                            className={`px-3.5 py-2 rounded-lg border font-label text-label-sm cursor-pointer transition-colors ${
                              form.title === sal
                                ? 'brand-bg text-white border-transparent'
                                : 'bg-light-surface-container-low text-light-on-surface border-light-outline-variant'
                            }`}
                          >
                            {sal}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      <div className="flex flex-col gap-1">
                        <label htmlFor="kiosk-fname" className="font-label text-label-sm text-light-on-surface">
                          First Name *
                        </label>
                        <input
                          id="kiosk-fname"
                          type="text"
                          placeholder="e.g. Aryan"
                          value={form.firstName}
                          onFocus={() => activeKeyboardField && setActiveKeyboardField('firstName')}
                          onChange={(e) => updateField('firstName', e.target.value)}
                          className="px-3.5 py-3 rounded-xl border border-light-outline-variant bg-white text-body-lg focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]"
                        />
                        {errors.firstName && (
                          <span role="alert" className="font-label text-label-sm text-light-error">
                            {errors.firstName}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-col gap-1">
                        <label htmlFor="kiosk-lname" className="font-label text-label-sm text-light-on-surface">
                          Last Name *
                        </label>
                        <input
                          id="kiosk-lname"
                          type="text"
                          placeholder="e.g. Rajput"
                          value={form.lastName}
                          onFocus={() => activeKeyboardField && setActiveKeyboardField('lastName')}
                          onChange={(e) => updateField('lastName', e.target.value)}
                          className="px-3.5 py-3 rounded-xl border border-light-outline-variant bg-white text-body-lg focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]"
                        />
                        {errors.lastName && (
                          <span role="alert" className="font-label text-label-sm text-light-error">
                            {errors.lastName}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-col gap-1">
                        <label htmlFor="kiosk-dob" className="font-label text-label-sm text-light-on-surface">
                          Date of Birth
                        </label>
                        <input
                          id="kiosk-dob"
                          type="date"
                          value={form.dob}
                          onChange={(e) => {
                            const dobVal = e.target.value;
                            const computed = calculateAgeFromDob(dobVal);
                            setForm((prev) => ({
                              ...prev,
                              dob: dobVal,
                              age: computed !== null ? String(computed) : prev.age,
                              ageUnit: 'Years',
                            }));
                            setErrors((prev) => {
                              const next = { ...prev };
                              delete next.age;
                              return next;
                            });
                          }}
                          className="px-3.5 py-3 rounded-xl border border-light-outline-variant bg-white font-mono text-body-md focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]"
                        />
                      </div>

                      <div className="flex flex-col gap-1">
                        <label htmlFor="kiosk-age" className="font-label text-label-sm text-light-on-surface">
                          Age *
                        </label>
                        <div className="flex gap-2">
                          <input
                            id="kiosk-age"
                            type="number"
                            min={0}
                            max={120}
                            placeholder="Age"
                            value={form.age}
                            onChange={(e) => updateField('age', e.target.value)}
                            className="w-24 px-3 py-3 rounded-xl border border-light-outline-variant bg-white font-mono text-body-lg focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]"
                          />
                          <select
                            aria-label="Age Unit"
                            value={form.ageUnit}
                            onChange={(e) =>
                              updateField('ageUnit', e.target.value as RegistrationFormData['ageUnit'])
                            }
                            className="flex-1 min-w-0 px-2.5 py-3 rounded-xl border border-light-outline-variant bg-white text-body-md"
                          >
                            <option value="Years">Years</option>
                            <option value="Months">Months</option>
                            <option value="Days">Days</option>
                          </select>
                        </div>
                        {errors.age && (
                          <span role="alert" className="font-label text-label-sm text-light-error">
                            {errors.age}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Gender Big Touch Selector */}
                    <div className="grid grid-cols-3 gap-3">
                      {(
                        [
                          { value: 'Male', icon: 'male' },
                          { value: 'Female', icon: 'female' },
                          { value: 'Other', icon: 'transgender' },
                        ] as const
                      ).map((g) => (
                        <button
                          key={g.value}
                          type="button"
                          onClick={() => updateField('gender', g.value)}
                          className={`py-3 px-4 rounded-xl border flex items-center justify-center gap-2 font-label text-title-md cursor-pointer transition-colors ${
                            form.gender === g.value
                              ? 'brand-bg text-white border-transparent shadow-xs'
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

                  {/* Section B: Smart PIN Code Address */}
                  <div className="pt-4 border-t border-light-outline-variant flex flex-col gap-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-headline text-title-md text-light-on-surface">
                        2. Address (Enter PIN to Auto-Fill City &amp; State)
                      </h3>
                      {pinLookupNote && (
                        <span className="font-label text-label-sm px-2.5 py-1 rounded-md bg-cat-emerald-tint text-cat-emerald">
                          {pinLookupNote}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      <div className="flex flex-col gap-1">
                        <label htmlFor="kiosk-pin" className="font-label text-label-sm text-light-on-surface">
                          PIN Code (Auto-Lookup)
                        </label>
                        <input
                          id="kiosk-pin"
                          type="text"
                          inputMode="numeric"
                          placeholder="e.g. 201301"
                          value={form.pinCode}
                          onFocus={() => activeKeyboardField && setActiveKeyboardField('pinCode')}
                          onChange={(e) => handlePinChange(e.target.value)}
                          className="px-3.5 py-3 rounded-xl border border-light-outline-variant bg-white font-mono text-body-lg focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]"
                        />
                        {errors.pinCode && (
                          <span role="alert" className="font-label text-label-sm text-light-error">
                            {errors.pinCode}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-col gap-1">
                        <label htmlFor="kiosk-locality" className="font-label text-label-sm text-light-on-surface">
                          Locality / House No. *
                        </label>
                        <input
                          id="kiosk-locality"
                          type="text"
                          placeholder="e.g. H-60, Sector 63"
                          value={form.locality}
                          onFocus={() => activeKeyboardField && setActiveKeyboardField('locality')}
                          onChange={(e) => updateField('locality', e.target.value)}
                          className="px-3.5 py-3 rounded-xl border border-light-outline-variant bg-white text-body-md focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]"
                        />
                        {errors.locality && (
                          <span role="alert" className="font-label text-label-sm text-light-error">
                            {errors.locality}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-col gap-1">
                        <label htmlFor="kiosk-city" className="font-label text-label-sm text-light-on-surface">
                          City *
                        </label>
                        <input
                          id="kiosk-city"
                          type="text"
                          value={form.city}
                          onFocus={() => activeKeyboardField && setActiveKeyboardField('city')}
                          onChange={(e) => updateField('city', e.target.value)}
                          className="px-3.5 py-3 rounded-xl border border-light-outline-variant bg-white text-body-md focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]"
                        />
                        {errors.city && (
                          <span role="alert" className="font-label text-label-sm text-light-error">
                            {errors.city}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-col gap-1">
                        <label htmlFor="kiosk-state" className="font-label text-label-sm text-light-on-surface">
                          State
                        </label>
                        <input
                          id="kiosk-state"
                          type="text"
                          value={form.state}
                          onFocus={() => activeKeyboardField && setActiveKeyboardField('state')}
                          onChange={(e) => updateField('state', e.target.value)}
                          className="px-3.5 py-3 rounded-xl border border-light-outline-variant bg-white text-body-md focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Section C: Next of Kin (Emergency Contact) */}
                  <div className="pt-4 border-t border-light-outline-variant flex flex-col gap-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-headline text-title-md text-light-on-surface">
                        3. Next of Kin (Emergency Contact)
                      </h3>
                      <button
                        type="button"
                        onClick={() => updateField('kinPhone', form.mobile)}
                        className="font-label text-label-sm px-3 py-1 rounded-lg bg-light-surface-container-low border border-light-outline-variant hover:border-[var(--brand-primary)] brand-text cursor-pointer"
                      >
                        Use Same Mobile (+91 {form.mobile})
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="flex flex-col gap-1">
                        <label htmlFor="kiosk-kin-name" className="font-label text-label-sm text-light-on-surface">
                          Kin Name *
                        </label>
                        <input
                          id="kiosk-kin-name"
                          type="text"
                          placeholder="Emergency contact name"
                          value={form.kinName}
                          onFocus={() => activeKeyboardField && setActiveKeyboardField('kinName')}
                          onChange={(e) => updateField('kinName', e.target.value)}
                          className="px-3.5 py-3 rounded-xl border border-light-outline-variant bg-white text-body-md focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]"
                        />
                        {errors.kinName && (
                          <span role="alert" className="font-label text-label-sm text-light-error">
                            {errors.kinName}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-col gap-1">
                        <label htmlFor="kiosk-kin-rel" className="font-label text-label-sm text-light-on-surface">
                          Relationship *
                        </label>
                        <select
                          id="kiosk-kin-rel"
                          value={form.kinRelation}
                          onChange={(e) =>
                            updateField(
                              'kinRelation',
                              e.target.value as RegistrationFormData['kinRelation']
                            )
                          }
                          className="px-3.5 py-3 rounded-xl border border-light-outline-variant bg-white text-body-md focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]"
                        >
                          {RELATIONS.map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="flex flex-col gap-1">
                        <label htmlFor="kiosk-kin-phone" className="font-label text-label-sm text-light-on-surface">
                          Kin Mobile *
                        </label>
                        <input
                          id="kiosk-kin-phone"
                          type="tel"
                          inputMode="numeric"
                          placeholder="10-digit mobile"
                          value={form.kinPhone}
                          onFocus={() => activeKeyboardField && setActiveKeyboardField('kinPhone')}
                          onChange={(e) => updateField('kinPhone', sanitizeDigits(e.target.value, 10))}
                          className="px-3.5 py-3 rounded-xl border border-light-outline-variant bg-white font-mono text-body-md focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]"
                        />
                        {errors.kinPhone && (
                          <span role="alert" className="font-label text-label-sm text-light-error">
                            {errors.kinPhone}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Section D: Collapsible Optional HIS Details */}
                  <div className="pt-3 border-t border-light-outline-variant">
                    <button
                      type="button"
                      aria-expanded={showOptionalDetails}
                      onClick={() => setShowOptionalDetails((prev) => !prev)}
                      className="w-full py-2.5 px-4 rounded-xl bg-light-surface-container-low hover:bg-light-surface-container border border-light-outline-variant flex items-center justify-between font-label text-label-lg text-light-on-surface cursor-pointer"
                    >
                      <span>
                        Optional Details (Email, Blood Group, Marital Status, National ID, Insurance)
                      </span>
                      <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                        {showOptionalDetails ? 'expand_less' : 'expand_more'}
                      </span>
                    </button>

                    {showOptionalDetails && (
                      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="flex flex-col gap-1">
                          <label htmlFor="kiosk-email" className="font-label text-label-sm text-light-on-surface">
                            Email ID
                          </label>
                          <input
                            id="kiosk-email"
                            type="email"
                            placeholder="Optional for e-reports"
                            value={form.email}
                            onFocus={() => activeKeyboardField && setActiveKeyboardField('email')}
                            onChange={(e) => updateField('email', e.target.value)}
                            className="px-3.5 py-2.5 rounded-xl border border-light-outline-variant bg-white text-body-md"
                          />
                          {errors.email && (
                            <span role="alert" className="font-label text-label-sm text-light-error">
                              {errors.email}
                            </span>
                          )}
                        </div>

                        <div className="flex flex-col gap-1">
                          <label htmlFor="kiosk-marital" className="font-label text-label-sm text-light-on-surface">
                            Marital Status
                          </label>
                          <select
                            id="kiosk-marital"
                            value={form.maritalStatus}
                            onChange={(e) =>
                              updateField(
                                'maritalStatus',
                                e.target.value as RegistrationFormData['maritalStatus']
                              )
                            }
                            className="px-3.5 py-2.5 rounded-xl border border-light-outline-variant bg-white text-body-md"
                          >
                            <option value="Single">Single</option>
                            <option value="Married">Married</option>
                            <option value="Other">Other</option>
                          </select>
                        </div>

                        <div className="flex flex-col gap-1">
                          <label htmlFor="kiosk-id-type" className="font-label text-label-sm text-light-on-surface">
                            National ID
                          </label>
                          <select
                            id="kiosk-id-type"
                            value={form.idProofType}
                            onChange={(e) =>
                              updateField(
                                'idProofType',
                                e.target.value as RegistrationFormData['idProofType']
                              )
                            }
                            className="px-3.5 py-2.5 rounded-xl border border-light-outline-variant bg-white text-body-md"
                          >
                            <option value="Aadhaar">Aadhaar</option>
                            <option value="PAN Card">PAN Card</option>
                            <option value="Passport">Passport</option>
                            <option value="Driving License">Driving License</option>
                          </select>
                        </div>

                        <div className="flex flex-col gap-1">
                          <label htmlFor="kiosk-id-no" className="font-label text-label-sm text-light-on-surface">
                            National ID No.
                          </label>
                          <input
                            id="kiosk-id-no"
                            type="text"
                            placeholder="ID number"
                            value={form.idProofNumber}
                            onFocus={() =>
                              activeKeyboardField && setActiveKeyboardField('idProofNumber')
                            }
                            onChange={(e) => updateField('idProofNumber', e.target.value)}
                            className="px-3.5 py-2.5 rounded-xl border border-light-outline-variant bg-white font-mono text-body-md"
                          />
                        </div>

                        <div className="sm:col-span-2 lg:col-span-4 flex flex-col gap-2">
                          <span className="font-label text-label-sm text-light-on-surface">Blood Group</span>
                          <div className="flex flex-wrap gap-2">
                            {BLOOD_GROUPS.map((bg) => (
                              <button
                                key={bg}
                                type="button"
                                onClick={() => updateField('bloodGroup', bg)}
                                className={`px-3.5 py-2 rounded-lg border font-mono text-label-sm cursor-pointer ${
                                  form.bloodGroup === bg
                                    ? 'bg-cat-rose text-white border-transparent'
                                    : 'bg-light-surface-container-low border-light-outline-variant text-light-on-surface'
                                }`}
                              >
                                {bg}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="sm:col-span-2 lg:col-span-4 flex flex-col gap-2">
                          <span className="font-label text-label-sm text-light-on-surface">Payer Category</span>
                          <div className="flex flex-wrap gap-2">
                            {PAYER_TYPES.map((pt) => (
                              <button
                                key={pt.value}
                                type="button"
                                onClick={() => updateField('payerType', pt.value)}
                                className={`px-4 py-2 rounded-lg border font-label text-label-sm cursor-pointer ${
                                  form.payerType === pt.value
                                    ? 'brand-bg text-white border-transparent'
                                    : 'bg-light-surface-container-low border-light-outline-variant text-light-on-surface'
                                }`}
                              >
                                {pt.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        {form.payerType !== 'Self-Pay' && (
                          <>
                            <div className="sm:col-span-2 flex flex-col gap-1">
                              <label htmlFor="kiosk-payer-prov" className="font-label text-label-sm text-light-on-surface">
                                Insurer / Corporate Name *
                              </label>
                              <input
                                id="kiosk-payer-prov"
                                type="text"
                                value={form.payerProvider}
                                onChange={(e) => updateField('payerProvider', e.target.value)}
                                className="px-3.5 py-2.5 rounded-xl border border-light-outline-variant bg-white text-body-md"
                              />
                              {errors.payerProvider && (
                                <span role="alert" className="font-label text-label-sm text-light-error">
                                  {errors.payerProvider}
                                </span>
                              )}
                            </div>
                            <div className="sm:col-span-2 flex flex-col gap-1">
                              <label htmlFor="kiosk-payer-pol" className="font-label text-label-sm text-light-on-surface">
                                Policy / Member ID *
                              </label>
                              <input
                                id="kiosk-payer-pol"
                                type="text"
                                value={form.payerPolicyNumber}
                                onChange={(e) => updateField('payerPolicyNumber', e.target.value)}
                                className="px-3.5 py-2.5 rounded-xl border border-light-outline-variant bg-white font-mono text-body-md"
                              />
                              {errors.payerPolicyNumber && (
                                <span role="alert" className="font-label text-label-sm text-light-error">
                                  {errors.payerPolicyNumber}
                                </span>
                              )}
                            </div>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* On-Screen Kiosk Virtual Keyboard (Sticky bottom dock when activated) */}
                {activeKeyboardField && (
                  <div className="sticky bottom-3 z-30 drop-shadow-xl">
                    <KioskVirtualKeyboard
                      activeFieldLabel={FIELD_LABELS[activeKeyboardField]}
                      onKey={handleVirtualKey}
                      onBackspace={handleVirtualBackspace}
                      onClear={handleVirtualClear}
                      onClose={() => setActiveKeyboardField(null)}
                    />
                  </div>
                )}

                {/* Bottom Action Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setMethod('hub');
                      setActiveKeyboardField(null);
                    }}
                    className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl border border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container font-label text-label-lg text-light-on-surface cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      arrow_back
                    </span>
                    <span>Back to Shortcuts</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleContinueFromManual}
                    className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl brand-bg text-white font-label text-title-md hover:opacity-95 cursor-pointer shadow-sm"
                  >
                    <span>Review &amp; Consent</span>
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      arrow_forward
                    </span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* =====================================================================
            STEP 3: DUPLICATE GUARD + MEDICAL CONSENT -> OFFICIAL UHID CARD
            ===================================================================== */}
        {step === 3 && !confirmedPatient && (
          <div className="flex flex-col gap-5">
            {/* Automatic Duplicate Patient Detection Banner (Upgrading Old Screen 6!) */}
            {potentialDuplicates.length > 0 && (
              <div className="rounded-2xl border-2 border-cat-amber/50 bg-cat-amber-tint/55 p-5 flex flex-col gap-3">
                <div className="flex items-start gap-3">
                  <span className="w-10 h-10 rounded-full bg-cat-amber text-white flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined" aria-hidden="true">
                      person_search
                    </span>
                  </span>
                  <div>
                    <h3 className="font-headline text-title-md text-light-on-surface">
                      Possible Existing Patient Record Found
                    </h3>
                    <p className="font-body text-body-md text-light-on-surface-variant">
                      Avoid creating a duplicate UHID — select your existing profile below if this is you.
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {potentialDuplicates.map((dup) => (
                    <div
                      key={dup.uhid}
                      className="p-3.5 rounded-xl bg-white border border-cat-amber/35 flex items-center justify-between gap-3"
                    >
                      <div>
                        <span className="font-headline text-title-md text-light-on-surface block">
                          {dup.name}
                        </span>
                        <span className="font-mono text-label-sm brand-text block">
                          {dup.uhid} · {dup.gender} · {dup.age} yrs
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSelectExistingPatient(dup)}
                        className="px-4 py-2 rounded-lg brand-bg text-white font-label text-label-sm cursor-pointer whitespace-nowrap"
                      >
                        Use Existing UHID
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Confirm Patient Details Card */}
            <div className="rounded-2xl border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:p-6 shadow-sm flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-light-outline-variant">
                <div>
                  <span className="font-mono text-label-sm brand-text">CONFIRM PATIENT DETAILS</span>
                  <h3 className="font-headline text-title-lg text-light-on-surface">
                    {form.title} {form.firstName} {form.lastName}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setStep(2);
                    setMethod('manual');
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-light-outline-variant bg-light-surface-container-low hover:bg-light-surface-container font-label text-label-sm brand-text cursor-pointer"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    edit
                  </span>
                  <span>Edit Details</span>
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div>
                  <span className="font-label text-label-sm text-light-on-surface-variant block">
                    Gender &amp; Age
                  </span>
                  <span className="font-label text-title-md text-light-on-surface tabular-nums">
                    {form.gender} · {form.age} {form.ageUnit}
                  </span>
                </div>
                <div>
                  <span className="font-label text-label-sm text-light-on-surface-variant block">
                    Verified Mobile
                  </span>
                  <span className="font-mono text-title-md text-light-on-surface tabular-nums">
                    +91 {form.mobile}
                  </span>
                </div>
                <div>
                  <span className="font-label text-label-sm text-light-on-surface-variant block">
                    City / PIN
                  </span>
                  <span className="font-body text-body-md text-light-on-surface">
                    {form.locality ? `${form.locality}, ` : ''}
                    {form.city} {form.pinCode ? `- ${form.pinCode}` : ''}
                  </span>
                </div>
                <div>
                  <span className="font-label text-label-sm text-light-on-surface-variant block">
                    Next of Kin
                  </span>
                  <span className="font-body text-body-md text-light-on-surface">
                    {form.kinName} ({form.kinRelation})
                  </span>
                </div>
              </div>
            </div>

            {/* Medical Consent Card (Modernizing Old Screen 5 with Language Toggle!) */}
            <div className="rounded-2xl border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:p-6 shadow-sm flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="w-9 h-9 rounded-lg brand-logo-badge flex items-center justify-center">
                    <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                      gavel
                    </span>
                  </span>
                  <h3 className="font-headline text-title-md text-light-on-surface">
                    Hospital Terms &amp; Medical Consent
                  </h3>
                </div>

                <select
                  aria-label="Consent Language"
                  value={consentLang}
                  onChange={(e) => setConsentLang(e.target.value as LanguageCode)}
                  className="px-3.5 py-2 rounded-lg border border-light-outline-variant bg-light-surface-container-low font-label text-label-sm cursor-pointer"
                >
                  <option value="en">English</option>
                  <option value="hi">हिन्दी</option>
                  <option value="mr">मराठी</option>
                  <option value="ta">தமிழ்</option>
                </select>
              </div>

              <div className="rounded-xl bg-light-surface-container-low border border-light-outline-variant p-4 flex flex-col gap-2.5 text-body-md text-light-on-surface-variant">
                <p>• {CONSENT_TEXT[consentLang][0]}</p>
                <p>• {CONSENT_TEXT[consentLang][1]}</p>
              </div>

              <label className="flex items-center gap-3.5 p-3.5 rounded-xl border-2 border-light-outline-variant hover:border-[var(--brand-primary)] bg-white cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.consentAccepted}
                  onChange={(e) => updateField('consentAccepted', e.target.checked)}
                  className="w-6 h-6 rounded accent-[var(--brand-primary)] cursor-pointer shrink-0"
                />
                <span className="font-label text-title-md text-light-on-surface">
                  I agree to the Hospital Terms and Medical Consent
                </span>
              </label>

              {errors.consentAccepted && (
                <p role="alert" className="font-label text-label-sm text-light-error flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    error
                  </span>
                  <span>{errors.consentAccepted}</span>
                </p>
              )}
            </div>

            {/* Step 3 Bottom Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  setStep(2);
                  setMethod('manual');
                }}
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl border border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container font-label text-label-lg text-light-on-surface cursor-pointer"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  arrow_back
                </span>
                <span>Edit Details</span>
              </button>

              <button
                type="button"
                onClick={handleFinalizeRegistration}
                className="inline-flex items-center gap-2 px-8 py-4 rounded-xl bg-cat-emerald text-white font-label text-title-md hover:opacity-95 cursor-pointer shadow-sm"
              >
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  how_to_reg
                </span>
                <span>Confirm &amp; Generate UHID</span>
              </button>
            </div>
          </div>
        )}

        {/* =====================================================================
            FINAL STATE: OFFICIAL PRINTABLE DIGITAL UHID CARD
            ===================================================================== */}
        {confirmedPatient && (
          <div className="flex flex-col gap-5">
            <div className="rounded-2xl bg-cat-emerald-tint/85 border border-cat-emerald/35 p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-full bg-cat-emerald text-white flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-3xl" aria-hidden="true">
                    verified
                  </span>
                </div>
                <div>
                  <h3 className="font-headline text-headline-md text-light-on-surface">
                    {confirmedPatient.isExisting
                      ? `Welcome back, ${confirmedPatient.record.name}!`
                      : `UHID Issued for ${confirmedPatient.record.name}!`}
                  </h3>
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    Your hospital UHID is ready for OPD booking, self check-in, labs, and billing.
                  </p>
                </div>
              </div>
              <span className="font-mono text-label-lg px-3.5 py-1.5 rounded-lg bg-white border border-cat-emerald/30 text-cat-emerald shrink-0">
                {confirmedPatient.isExisting ? 'VERIFIED PROFILE' : 'NEW UHID ACTIVE'}
              </span>
            </div>

            {/* Official Printable UHID Card */}
            <div
              id="kiosk-printable-slip"
              className="rounded-2xl border border-light-outline-variant bg-light-surface-container-lowest shadow-sm overflow-hidden"
            >
              <div className="brand-sidebar text-white px-6 py-5 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center">
                    <span className="material-symbols-outlined text-2xl" aria-hidden="true">
                      park
                    </span>
                  </div>
                  <div>
                    <span className="font-mono text-label-sm text-white/80 block">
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
                    {confirmedPatient.record.uhid}
                  </span>
                </div>
              </div>

              <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
                <div className="md:col-span-2 grid grid-cols-2 sm:grid-cols-3 gap-4">
                  <div className="col-span-2 sm:col-span-3 pb-3 border-b border-light-outline-variant">
                    <span className="font-label text-label-sm text-light-on-surface-variant block">
                      Patient Name
                    </span>
                    <span className="font-headline text-headline-md text-light-on-surface">
                      {confirmedPatient.record.name}
                    </span>
                  </div>
                  <div>
                    <span className="font-label text-label-sm text-light-on-surface-variant block">
                      Age &amp; Gender
                    </span>
                    <span className="font-label text-title-md text-light-on-surface tabular-nums">
                      {confirmedPatient.record.age} yrs · {confirmedPatient.record.gender}
                    </span>
                  </div>
                  <div>
                    <span className="font-label text-label-sm text-light-on-surface-variant block">
                      Blood Group
                    </span>
                    <span className="font-mono text-title-md text-cat-rose">
                      {confirmedPatient.record.bloodGroup}
                    </span>
                  </div>
                  <div>
                    <span className="font-label text-label-sm text-light-on-surface-variant block">
                      Mobile
                    </span>
                    <span className="font-mono text-title-md text-light-on-surface tabular-nums">
                      +91 {confirmedPatient.record.phone}
                    </span>
                  </div>
                  <div className="col-span-2 sm:col-span-3">
                    <span className="font-label text-label-sm text-light-on-surface-variant block">
                      Address
                    </span>
                    <span className="font-body text-body-md text-light-on-surface">
                      {confirmedPatient.record.address}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col items-center justify-center p-5 rounded-xl bg-light-surface-container-low border border-light-outline-variant gap-2.5">
                  <div className="w-32 h-32 rounded-lg bg-white border border-light-outline-variant p-2.5 flex items-center justify-center">
                    <UhidQrSvg value={confirmedPatient.record.uhid} />
                  </div>
                  <span className="font-mono text-mono-sm brand-text tabular-nums font-semibold">
                    {confirmedPatient.record.uhid}
                  </span>
                  <span className="font-body text-label-sm text-light-on-surface-variant text-center">
                    Scan at OPD &amp; Lab counters
                  </span>
                </div>
              </div>
            </div>

            {/* Large Kiosk Next Actions */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
              <button
                type="button"
                onClick={() =>
                  onContinueToService('book-appointment', confirmedPatient.record.uhid)
                }
                className="py-4 px-5 rounded-xl brand-bg text-white font-label text-title-md hover:opacity-95 cursor-pointer inline-flex items-center justify-center gap-2 shadow-sm"
              >
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  calendar_month
                </span>
                <span>Book Appointment</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onNotify(`Printing UHID card ${confirmedPatient.record.uhid}...`);
                  window.print();
                }}
                className="py-4 px-5 rounded-xl border-2 border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container font-label text-title-md text-light-on-surface cursor-pointer inline-flex items-center justify-center gap-2"
              >
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  print
                </span>
                <span>Print UHID Card</span>
              </button>

              <button
                type="button"
                onClick={() => onContinueToService('self-check-in')}
                className="py-4 px-5 rounded-xl border-2 border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container font-label text-title-md text-light-on-surface cursor-pointer inline-flex items-center justify-center gap-2"
              >
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  how_to_reg
                </span>
                <span>Self Check-In</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onLoginPatient?.(confirmedPatient.record.uhid);
                  onBackHome();
                }}
                className="py-4 px-5 rounded-xl border-2 border-[var(--brand-primary)]/40 bg-[var(--brand-tint)]/55 hover:bg-[var(--brand-tint)] font-label text-title-md brand-text cursor-pointer inline-flex items-center justify-center gap-2"
              >
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  home
                </span>
                <span>Go to Home</span>
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

function UhidQrSvg({ value }: { value: string }) {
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
