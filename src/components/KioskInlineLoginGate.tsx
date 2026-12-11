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

interface KioskInlineLoginGateProps {
  serviceName: string;
  reasonText: string;
  patients: PatientRecord[];
  onLoginSuccess: (patient: PatientRecord, isNew?: boolean) => void;
  onNotify: (message: string) => void;
}

type GateStage = 'mobile' | 'otp' | 'pick-profile' | 'quick-register';

export function KioskInlineLoginGate({
  serviceName,
  reasonText,
  patients,
  onLoginSuccess,
  onNotify,
}: KioskInlineLoginGateProps) {
  const [stage, setStage] = useState<GateStage>('mobile');
  const [mobile, setMobile] = useState('');
  const [otp, setOtp] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [scanningQr, setScanningQr] = useState(false);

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
    }, 550);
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
    <div className="max-w-5xl flex flex-col gap-5">
      {/* Top Info Banner */}
      <div className="rounded-2xl border border-[var(--brand-primary)]/25 bg-[var(--brand-tint)]/45 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <span className="w-12 h-12 rounded-xl brand-bg text-white flex items-center justify-center shrink-0 shadow-xs">
            <span className="material-symbols-outlined text-2xl" aria-hidden="true">
              verified_user
            </span>
          </span>
          <div>
            <span className="font-mono text-[11px] brand-text uppercase tracking-wider block">
              LOGIN REQUIRED TO START SESSION
            </span>
            <h3 className="font-headline text-title-lg text-light-on-surface mt-0.5">
              Sign in to access {serviceName}
            </h3>
            <p className="font-body text-body-md text-light-on-surface-variant mt-0.5">
              {reasonText}
            </p>
          </div>
        </div>
      </div>

      {/* Main Full-Page Login Card */}
      <div className="rounded-2xl border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:p-6 shadow-xs">
        {(stage === 'mobile' || stage === 'otp') && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-center gap-5">
              {/* Instant ABHA / Aadhaar QR Shortcut */}
              <div className="rounded-xl border border-cat-violet/30 bg-cat-violet-tint/35 p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-11 h-11 rounded-lg bg-cat-violet text-white flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-xl" aria-hidden="true">
                      qr_code_scanner
                    </span>
                  </span>
                  <div className="min-w-0">
                    <span className="font-headline text-label-lg text-light-on-surface block leading-tight">
                      Instant ABHA / Aadhaar QR Login
                    </span>
                    <span className="font-body text-label-sm text-light-on-surface-variant block truncate">
                      Skip OTP &amp; start your session in 2 seconds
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

              <div className="flex items-center gap-3">
                <span className="h-px flex-1 bg-light-outline-variant" aria-hidden="true" />
                <span className="font-mono text-[10px] tracking-widest uppercase text-light-on-surface-variant">
                  or continue with mobile otp
                </span>
                <span className="h-px flex-1 bg-light-outline-variant" aria-hidden="true" />
              </div>

              {stage === 'mobile' ? (
                <div className="flex flex-col gap-3.5">
                  <div>
                    <span className="font-mono text-[11px] brand-text uppercase">
                      STEP 1 OF 2 · MOBILE VERIFICATION
                    </span>
                    <h4 className="font-headline text-title-lg text-light-on-surface mt-0.5">
                      Enter your registered 10-digit mobile number
                    </h4>
                  </div>

                  <div className="flex items-stretch">
                    <span className="inline-flex items-center px-4 rounded-l-xl border-2 border-r-0 border-light-outline-variant bg-light-surface-container-low font-mono text-title-md text-light-on-surface">
                      +91
                    </span>
                    <input
                      id="inline-login-mobile"
                      type="tel"
                      inputMode="numeric"
                      placeholder="9876543210"
                      value={mobile}
                      onChange={(e) => {
                        setMobile(sanitizeDigits(e.target.value, 10));
                        setError(null);
                      }}
                      className="flex-1 min-w-0 px-4 py-3.5 rounded-r-xl border-2 border-light-outline-variant bg-white font-mono text-title-lg tracking-wider text-light-on-surface focus:outline-none focus:border-[var(--brand-primary)]"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-body text-label-sm text-light-on-surface-variant">
                      Tap keypad on the right or test with demo patient:
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setMobile('9876543210');
                        setError(null);
                      }}
                      className="font-mono text-label-sm px-3 py-1 rounded-md bg-[var(--brand-tint)] brand-text cursor-pointer"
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
                <div className="flex flex-col gap-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="font-mono text-[11px] brand-text uppercase">
                        STEP 2 OF 2 · VERIFY OTP
                      </span>
                      <h4 className="font-headline text-title-lg text-light-on-surface mt-0.5">
                        Enter OTP sent to {maskMobileNumber(mobile)}
                      </h4>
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
                      Change Number
                    </button>
                  </div>

                  <input
                    id="inline-login-otp"
                    type="tel"
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="••••••"
                    value={otp}
                    onChange={(e) => {
                      setOtp(sanitizeDigits(e.target.value, 6));
                      setError(null);
                    }}
                    className="w-full px-4 py-3.5 rounded-xl border-2 border-light-outline-variant bg-white font-mono text-headline-md tracking-[0.45em] text-center text-light-on-surface focus:outline-none focus:border-[var(--brand-primary)]"
                  />

                  <div className="flex items-center justify-between gap-2">
                    <span className="font-body text-label-sm text-light-on-surface-variant">
                      Demo Kiosk OTP: <strong className="font-mono">{DEMO_OTP}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setOtp(DEMO_OTP);
                        setError(null);
                      }}
                      className="font-mono text-label-sm px-3 py-1 rounded-md bg-[var(--brand-tint)] brand-text cursor-pointer"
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
                    className="w-full py-3.5 px-5 rounded-xl brand-bg text-white font-label text-title-md hover:opacity-95 cursor-pointer shadow-sm inline-flex items-center justify-center gap-2"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      verified
                    </span>
                    <span>Verify &amp; Start Session</span>
                  </button>
                </div>
              )}
            </div>

            {/* Right Column: Tactile Kiosk Numpad */}
            <div className="lg:col-span-5 flex flex-col justify-center">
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
                  setError(null);
                  if (stage === 'mobile') {
                    setMobile((prev) => prev.slice(0, -1));
                  } else {
                    setOtp((prev) => prev.slice(0, -1));
                  }
                }}
                onClear={() => {
                  setError(null);
                  if (stage === 'mobile') {
                    setMobile('');
                  } else {
                    setOtp('');
                  }
                }}
              />
            </div>
          </div>
        )}

        {stage === 'pick-profile' && (
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <span className="font-mono text-[11px] text-cat-emerald uppercase">
                  OTP VERIFIED · {linkedPatients.length} LINKED PROFILE
                  {linkedPatients.length > 1 ? 'S' : ''} FOUND
                </span>
                <h4 className="font-headline text-title-lg text-light-on-surface mt-0.5">
                  Tap your patient profile to start session
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setStage('quick-register')}
                className="px-4 py-2 rounded-lg border border-[var(--brand-primary)]/40 bg-[var(--brand-tint)]/40 brand-text font-label text-label-sm cursor-pointer whitespace-nowrap"
              >
                + New Family Member
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {linkedPatients.map((pat) => (
                <button
                  key={pat.uhid}
                  type="button"
                  onClick={() => onLoginSuccess(pat, false)}
                  className="p-4 rounded-xl border-2 border-light-outline-variant hover:border-[var(--brand-primary)] bg-light-surface-container-low hover:bg-[var(--brand-tint)]/35 text-left transition-all cursor-pointer flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-11 h-11 rounded-full brand-bg text-white font-headline text-title-md flex items-center justify-center shrink-0">
                      {pat.name
                        .split(' ')
                        .map((n) => n[0])
                        .slice(0, 2)
                        .join('')}
                    </span>
                    <div className="min-w-0">
                      <span className="font-headline text-title-md text-light-on-surface block truncate">
                        {pat.name}
                      </span>
                      <span className="font-mono text-label-sm brand-text block">
                        {pat.uhid} · {pat.age}y {pat.gender}
                      </span>
                    </div>
                  </div>
                  <span className="material-symbols-outlined text-title-lg brand-text shrink-0" aria-hidden="true">
                    arrow_forward
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {stage === 'quick-register' && (
          <div className="flex flex-col gap-4 max-w-2xl">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="font-mono text-[11px] brand-text uppercase">
                  NEW PATIENT EXPRESS LOGIN · +91 {mobile}
                </span>
                <h4 className="font-headline text-title-lg text-light-on-surface mt-0.5">
                  Create your instant UHID to start session
                </h4>
              </div>
              {linkedPatients.length > 0 && (
                <button
                  type="button"
                  onClick={() => setStage('pick-profile')}
                  className="font-label text-label-sm brand-text hover:underline cursor-pointer"
                >
                  Pick Existing
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface">First Name *</span>
                <input
                  type="text"
                  placeholder="e.g. Aarav"
                  value={firstName}
                  onChange={(e) => {
                    setFirstName(e.target.value);
                    setError(null);
                  }}
                  className="px-3.5 py-2.5 rounded-xl border border-light-outline-variant bg-white font-body text-body-md focus:outline-none focus:border-[var(--brand-primary)]"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface">Last Name</span>
                <input
                  type="text"
                  placeholder="e.g. Sharma"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="px-3.5 py-2.5 rounded-xl border border-light-outline-variant bg-white font-body text-body-md focus:outline-none focus:border-[var(--brand-primary)]"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface">Date of Birth</span>
                <input
                  type="date"
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                  className="px-3.5 py-2.5 rounded-xl border border-light-outline-variant bg-white font-mono text-body-md focus:outline-none focus:border-[var(--brand-primary)]"
                />
              </label>
              <div className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface">Gender</span>
                <div className="grid grid-cols-3 gap-2">
                  {(['Male', 'Female', 'Other'] as const).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setGender(g)}
                      className={`py-2.5 rounded-xl border font-label text-label-sm cursor-pointer ${
                        gender === g
                          ? 'brand-bg text-white border-transparent'
                          : 'bg-white border-light-outline-variant text-light-on-surface'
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
              className="w-full py-3.5 px-5 rounded-xl brand-bg text-white font-label text-title-md hover:opacity-95 cursor-pointer shadow-sm"
            >
              Generate UHID &amp; Start Session
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
