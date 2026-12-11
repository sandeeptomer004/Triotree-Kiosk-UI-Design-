import { useMemo, useState } from 'react';
import { PatientRecord } from '../data/kioskData';
import {
  DEMO_OTP,
  buildPatientRecordFromForm,
  findPatientsByMobile,
  getAbhaDemoProfile,
  INITIAL_REGISTRATION_FORM,
  isValidIndianMobile,
  maskMobileNumber,
  sanitizeDigits,
} from '../utils/registration';
import { KioskNumpad } from './KioskKeypad';

interface KioskQuickLoginModalProps {
  patients: PatientRecord[];
  contextLabel?: string;
  onLoginSuccess: (patient: PatientRecord, isNew?: boolean) => void;
  onClose: () => void;
  onNotify: (message: string) => void;
}

type LoginStage = 'mobile' | 'otp' | 'pick-profile' | 'quick-register';

export function KioskQuickLoginModal({
  patients,
  contextLabel = 'Log in to confirm & pay for your appointment',
  onLoginSuccess,
  onClose,
  onNotify,
}: KioskQuickLoginModalProps) {
  const [stage, setStage] = useState<LoginStage>('mobile');
  const [mobile, setMobile] = useState('');
  const [otp, setOtp] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [scanningQr, setScanningQr] = useState(false);

  // Quick new-patient fields (only if mobile has no linked patient or user taps New Patient)
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [gender, setGender] = useState<'Male' | 'Female' | 'Other'>('Male');
  const [dob, setDob] = useState('1994-06-15');

  const linkedPatients = useMemo(
    () => findPatientsByMobile(patients, mobile),
    [patients, mobile]
  );

  const handleSendOtp = () => {
    if (!isValidIndianMobile(mobile)) {
      setError('Enter a valid 10-digit mobile number starting with 6–9.');
      return;
    }
    setError(null);
    setOtp('');
    setStage('otp');
    onNotify(`6-digit OTP sent to ${maskMobileNumber(mobile)} (Demo OTP: ${DEMO_OTP})`);
  };

  const handleVerifyOtp = () => {
    if (otp.trim() !== DEMO_OTP) {
      setError(`Enter the 6-digit OTP (Demo kiosk code: ${DEMO_OTP}).`);
      return;
    }
    setError(null);
    if (linkedPatients.length > 0) {
      setStage('pick-profile');
    } else {
      setStage('quick-register');
    }
  };

  const handleAbhaQuickLogin = () => {
    setScanningQr(true);
    setError(null);
    window.setTimeout(() => {
      const abhaProfile = getAbhaDemoProfile(mobile || '9820112233');
      const existing = patients.find((p) => p.phone === abhaProfile.mobile);
      setScanningQr(false);
      if (existing) {
        onLoginSuccess(existing, false);
        return;
      }
      const newRec = buildPatientRecordFromForm(
        {
          ...INITIAL_REGISTRATION_FORM,
          ...abhaProfile,
          consentAccepted: true,
        },
        patients.length
      );
      onLoginSuccess(newRec, true);
    }, 600);
  };

  const handleQuickRegisterSubmit = () => {
    if (firstName.trim().length < 2) {
      setError('Please enter your first name.');
      return;
    }
    setError(null);
    const newRec = buildPatientRecordFromForm(
      {
        ...INITIAL_REGISTRATION_FORM,
        mobile,
        otpVerified: true,
        firstName: firstName.trim(),
        lastName: lastName.trim() || 'Patient',
        gender,
        dob,
        city: 'Bengaluru',
        state: 'Karnataka',
        locality: 'Indiranagar',
        pinCode: '560038',
        consentAccepted: true,
      },
      patients.length
    );
    onLoginSuccess(newRec, true);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="kiosk-quick-login-title"
    >
      <div className="w-full max-w-3xl bg-light-surface-container-lowest border border-light-outline-variant rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Branded Top Modal Header */}
        <div className="brand-sidebar text-white px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-11 h-11 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-2xl" aria-hidden="true">
                person_check
              </span>
            </span>
            <div className="min-w-0">
              <span className="font-mono text-[11px] uppercase tracking-wider text-white/80 block">
                PATIENT LOGIN REQUIRED
              </span>
              <h2 id="kiosk-quick-login-title" className="font-headline text-title-lg leading-tight truncate">
                {contextLabel}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 text-white font-label text-label-sm cursor-pointer shrink-0"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              arrow_back
            </span>
            <span>Back</span>
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-1 flex flex-col gap-5">
          {/* STAGE 1 & 2: MOBILE OR OTP WITH TACTILE NUMPAD */}
          {(stage === 'mobile' || stage === 'otp') && (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
              <div className="md:col-span-7 flex flex-col justify-center gap-5">
                {/* Instant ABHA QR Shortcut */}
                <div className="rounded-xl border border-cat-violet/30 bg-cat-violet-tint/35 p-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-11 h-11 rounded-lg bg-cat-violet text-white flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-xl" aria-hidden="true">
                        qr_code_scanner
                      </span>
                    </span>
                    <div className="min-w-0">
                      <span className="font-headline text-label-lg text-light-on-surface block leading-tight">
                        Instant ABHA / Aadhaar QR
                      </span>
                      <span className="font-body text-label-sm text-light-on-surface-variant block truncate">
                        Skip OTP &amp; log in within 2 seconds
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={scanningQr}
                    onClick={handleAbhaQuickLogin}
                    className="px-4 py-2.5 rounded-lg bg-cat-violet text-white font-label text-label-sm hover:opacity-95 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {scanningQr ? 'Scanning...' : 'Scan QR'}
                  </button>
                </div>

                {/* Clean Divider */}
                <div className="flex items-center gap-3">
                  <span className="h-px flex-1 bg-light-outline-variant" aria-hidden="true" />
                  <span className="font-mono text-[10px] tracking-widest uppercase text-light-on-surface-variant">
                    or continue with mobile otp
                  </span>
                  <span className="h-px flex-1 bg-light-outline-variant" aria-hidden="true" />
                </div>

                {stage === 'mobile' ? (
                  <div className="flex flex-col gap-3">
                    <div>
                      <span className="font-mono text-[11px] brand-text uppercase">
                        STEP 1 OF 2 · MOBILE VERIFICATION
                      </span>
                      <h3 className="font-headline text-title-lg text-light-on-surface">
                        Enter your 10-digit mobile number
                      </h3>
                      <p className="font-body text-label-sm text-light-on-surface-variant mt-0.5">
                        Your selected specialty, doctor &amp; 10-minute slot are saved safely.
                      </p>
                    </div>

                    <div className="flex items-stretch">
                      <span className="inline-flex items-center px-3.5 rounded-l-xl border-2 border-r-0 border-light-outline-variant bg-light-surface-container-low font-mono text-title-md text-light-on-surface">
                        +91
                      </span>
                      <input
                        id="quick-login-mobile"
                        type="tel"
                        inputMode="numeric"
                        placeholder="9876543210"
                        value={mobile}
                        onChange={(e) => {
                          setMobile(sanitizeDigits(e.target.value, 10));
                          setError(null);
                        }}
                        className="flex-1 min-w-0 px-3.5 py-3 rounded-r-xl border-2 border-light-outline-variant bg-white font-mono text-title-lg tracking-wider text-light-on-surface focus:outline-none focus:border-[var(--brand-primary)]"
                      />
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="font-body text-[11px] text-light-on-surface-variant">
                        Use keypad on the right or tap demo:
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setMobile('9876543210');
                          setError(null);
                        }}
                        className="font-mono text-[11px] px-2.5 py-1 rounded-md bg-[var(--brand-tint)] brand-text cursor-pointer"
                      >
                        Demo: 9876543210
                      </button>
                    </div>

                    {error && (
                      <p role="alert" className="font-label text-label-sm text-light-error">
                        {error}
                      </p>
                    )}

                    <button
                      type="button"
                      onClick={handleSendOtp}
                      className="w-full py-3.5 px-5 rounded-xl brand-bg text-white font-label text-title-md hover:opacity-95 cursor-pointer shadow-sm inline-flex items-center justify-center gap-2"
                    >
                      <span>Send 6-Digit OTP</span>
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        arrow_forward
                      </span>
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="font-mono text-[11px] brand-text uppercase">
                          STEP 2 OF 2 · VERIFY OTP
                        </span>
                        <h3 className="font-headline text-title-lg text-light-on-surface">
                          Enter OTP sent to +91 {mobile}
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setStage('mobile');
                          setOtp('');
                          setError(null);
                        }}
                        className="font-label text-label-sm brand-text hover:underline cursor-pointer shrink-0"
                      >
                        Edit Mobile
                      </button>
                    </div>

                    <input
                      id="quick-login-otp"
                      type="tel"
                      inputMode="numeric"
                      placeholder="Enter 6-digit OTP (123456)"
                      value={otp}
                      onChange={(e) => {
                        setOtp(sanitizeDigits(e.target.value, 6));
                        setError(null);
                      }}
                      className="w-full px-4 py-3 rounded-xl border-2 border-light-outline-variant bg-white font-mono text-headline-md tracking-[0.28em] text-center text-light-on-surface focus:outline-none focus:border-[var(--brand-primary)]"
                    />

                    <div className="flex items-center justify-between gap-2">
                      <span className="font-body text-[11px] text-light-on-surface-variant">
                        Kiosk demo OTP: <strong className="font-mono">{DEMO_OTP}</strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setOtp(DEMO_OTP);
                          setError(null);
                        }}
                        className="font-mono text-[11px] px-2.5 py-1 rounded-md bg-[var(--brand-tint)] brand-text cursor-pointer"
                      >
                        Auto-Fill {DEMO_OTP}
                      </button>
                    </div>

                    {error && (
                      <p role="alert" className="font-label text-label-sm text-light-error">
                        {error}
                      </p>
                    )}

                    <button
                      type="button"
                      onClick={handleVerifyOtp}
                      className="w-full py-3.5 px-5 rounded-xl bg-cat-emerald text-white font-label text-title-md hover:opacity-95 cursor-pointer shadow-sm inline-flex items-center justify-center gap-2"
                    >
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        verified
                      </span>
                      <span>Verify &amp; Continue</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Right: Compact Touch Numpad */}
              <div className="md:col-span-5">
                <KioskNumpad
                  title={stage === 'mobile' ? 'Mobile Keypad' : 'OTP Keypad'}
                  subtitle={
                    stage === 'mobile'
                      ? `${mobile.length} / 10 digits`
                      : `${otp.length} / 6 digits`
                  }
                  onDigit={(d) => {
                    setError(null);
                    if (stage === 'mobile') {
                      setMobile((prev) => sanitizeDigits(prev + d, 10));
                    } else {
                      setOtp((prev) => sanitizeDigits(prev + d, 6));
                    }
                  }}
                  onBackspace={() => {
                    if (stage === 'mobile') {
                      setMobile((prev) => prev.slice(0, -1));
                    } else {
                      setOtp((prev) => prev.slice(0, -1));
                    }
                  }}
                  onClear={() => {
                    if (stage === 'mobile') setMobile('');
                    else setOtp('');
                  }}
                />
              </div>
            </div>
          )}

          {/* STAGE 3: PICK EXISTING PATIENT PROFILE (1-TAP LOGIN) */}
          {stage === 'pick-profile' && (
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-mono text-[11px] text-cat-emerald uppercase">
                    MOBILE VERIFIED · +91 {mobile}
                  </span>
                  <h3 className="font-headline text-title-lg text-light-on-surface">
                    Select Patient Profile to Continue
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setStage('quick-register')}
                  className="px-3.5 py-2 rounded-xl border border-light-outline-variant bg-light-surface-container-low hover:bg-light-surface-container font-label text-label-sm brand-text cursor-pointer"
                >
                  + Register New Member
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {linkedPatients.map((patient) => (
                  <button
                    key={patient.uhid}
                    type="button"
                    onClick={() => onLoginSuccess(patient, false)}
                    className="p-4 rounded-xl border-2 border-light-outline-variant hover:border-[var(--brand-primary)] bg-light-surface-container-low hover:bg-[var(--brand-tint)]/55 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-11 h-11 rounded-full brand-logo-badge font-headline text-title-md flex items-center justify-center shrink-0">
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
                        <span className="font-mono text-[11px] brand-text block">
                          {patient.uhid}
                        </span>
                        <span className="font-body text-[11px] text-light-on-surface-variant">
                          {patient.age} yrs · {patient.gender}
                        </span>
                      </div>
                    </div>
                    <span className="px-3 py-1.5 rounded-lg brand-bg text-white font-label text-label-sm shrink-0">
                      Login
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* STAGE 4: QUICK NEW PATIENT REGISTRATION */}
          {stage === 'quick-register' && (
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="font-mono text-[11px] brand-text uppercase">
                    NEW PATIENT QUICK PROFILE · +91 {mobile}
                  </span>
                  <h3 className="font-headline text-title-lg text-light-on-surface">
                    Enter Basic Details for Instant UHID
                  </h3>
                </div>
                {linkedPatients.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setStage('pick-profile')}
                    className="font-label text-label-sm brand-text hover:underline cursor-pointer"
                  >
                    ← Back to Profiles
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="flex flex-col gap-1">
                  <label htmlFor="ql-fname" className="font-label text-label-sm text-light-on-surface">
                    First Name *
                  </label>
                  <input
                    id="ql-fname"
                    type="text"
                    placeholder="e.g. Aarav"
                    value={firstName}
                    onChange={(e) => {
                      setFirstName(e.target.value);
                      setError(null);
                    }}
                    className="px-3.5 py-2.5 rounded-xl border-2 border-light-outline-variant bg-white font-body text-title-md focus:outline-none focus:border-[var(--brand-primary)]"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor="ql-lname" className="font-label text-label-sm text-light-on-surface">
                    Last Name
                  </label>
                  <input
                    id="ql-lname"
                    type="text"
                    placeholder="e.g. Verma"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl border-2 border-light-outline-variant bg-white font-body text-title-md focus:outline-none focus:border-[var(--brand-primary)]"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor="ql-dob" className="font-label text-label-sm text-light-on-surface">
                    Date of Birth
                  </label>
                  <input
                    id="ql-dob"
                    type="date"
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl border-2 border-light-outline-variant bg-white font-mono text-label-lg focus:outline-none focus:border-[var(--brand-primary)]"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-light-on-surface">Gender</span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['Male', 'Female', 'Other'] as const).map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setGender(g)}
                        className={`py-2.5 rounded-xl border-2 font-label text-label-sm cursor-pointer ${
                          gender === g
                            ? 'brand-bg text-white border-transparent'
                            : 'bg-white text-light-on-surface border-light-outline-variant'
                        }`}
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {error && (
                <p role="alert" className="font-label text-label-sm text-light-error">
                  {error}
                </p>
              )}

              <button
                type="button"
                onClick={handleQuickRegisterSubmit}
                className="w-full py-3.5 px-5 rounded-xl bg-cat-emerald text-white font-label text-title-md hover:opacity-95 cursor-pointer shadow-sm inline-flex items-center justify-center gap-2"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  how_to_reg
                </span>
                <span>Create UHID &amp; Continue to Payment</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
