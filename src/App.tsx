import { useCallback, useEffect, useRef, useState } from 'react';
import { AiHealthScanModal } from './components/AiHealthScanModal';
import { BookAppointmentPage } from './components/BookAppointmentPage';
import { HelpModal } from './components/HelpModal';
import { KioskQuickLoginModal } from './components/KioskQuickLoginModal';
import { DoctorsDirectoryPage } from './components/pages/DoctorsDirectoryPage';
import { IpServicesPage } from './components/pages/IpServicesPage';
import { OrderBillingPage } from './components/pages/OrderBillingPage';
import { PackagesAndBrochurePage } from './components/pages/PackagesAndBrochurePage';
import { RecordsAndBillsPage } from './components/pages/RecordsAndBillsPage';
import { VisitAndDeskPage } from './components/pages/VisitAndDeskPage';
import { SelfRegistrationPage } from './components/SelfRegistrationPage';
import {
  AiScannerFaceIcon,
  DirectoryHeaderIcon,
  HeartbeatMonitorIcon,
  KioskMachineVisual,
  ServiceIcon,
} from './components/ServiceIcons';
import {
  AppointmentRecord,
  INITIAL_APPOINTMENTS,
  INITIAL_DOCTORS,
  INITIAL_IP_ACCOUNTS,
  INITIAL_OP_BILLS,
  INITIAL_PATIENTS,
  INITIAL_PENDING_ORDERS,
  INITIAL_QUEUE_TOKENS,
  INITIAL_REPORTS,
  IpAccountRecord,
  LanguageCode,
  OpBillRecord,
  PatientRecord,
  PendingOrderRecord,
  QueueToken,
  SERVICES_LIST,
  ServiceId,
  TRANSLATIONS,
} from './data/kioskData';

function formatKioskTime(date: Date): string {
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function loadStored<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw) as T;
  } catch {
    // ignore storage errors
  }
  return fallback;
}

const THEME_PRESETS = [
  { name: 'TrioTree Teal', color: '#0D6E6E' },
  { name: 'Royal Blue', color: '#1D4ED8' },
  { name: 'Emerald Care', color: '#047857' },
  { name: 'Royal Indigo', color: '#4F46E5' },
  { name: 'Crimson Pulse', color: '#BE123C' },
  { name: 'Deep Slate', color: '#1E293B' },
] as const;

export default function App() {
  const [language, setLanguage] = useState<LanguageCode>('en');
  const [brandColor, setBrandColor] = useState<string>(() =>
    loadStored('tt_kiosk_brand_color', '#0D6E6E')
  );
  const [showThemeMenu, setShowThemeMenu] = useState(false);
  const themeMenuRef = useRef<HTMLDivElement | null>(null);
  const [liveTime, setLiveTime] = useState<string>(() => formatKioskTime(new Date()));

  const [activePage, setActivePage] = useState<'home' | ServiceId>('home');
  const [pageHistory, setPageHistory] = useState<Array<'home' | ServiceId>>([]);
  const [activePatientUhid, setActivePatientUhid] = useState<string | null>(() =>
    loadStored<string | null>('tt_kiosk_active_patient', null)
  );
  const [preselectedDoctorId, setPreselectedDoctorId] = useState<string | null>(null);
  const [showGlobalLogin, setShowGlobalLogin] = useState(false);
  const [showAiScan, setShowAiScan] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Persistent Kiosk State
  const [patients, setPatients] = useState<PatientRecord[]>(() =>
    loadStored('tt_kiosk_patients', INITIAL_PATIENTS)
  );
  const [appointments, setAppointments] = useState<AppointmentRecord[]>(() =>
    loadStored('tt_kiosk_appointments', INITIAL_APPOINTMENTS)
  );
  const [opBills, setOpBills] = useState<OpBillRecord[]>(() =>
    loadStored('tt_kiosk_op_bills', INITIAL_OP_BILLS)
  );
  const [ipAccounts, setIpAccounts] = useState<IpAccountRecord[]>(() =>
    loadStored('tt_kiosk_ip_accounts', INITIAL_IP_ACCOUNTS)
  );
  const [pendingOrders, setPendingOrders] = useState<PendingOrderRecord[]>(() =>
    loadStored('tt_kiosk_pending_orders', INITIAL_PENDING_ORDERS)
  );
  const [queueTokens, setQueueTokens] = useState<QueueToken[]>(() =>
    loadStored('tt_kiosk_queue_tokens', INITIAL_QUEUE_TOKENS)
  );

  useEffect(() => {
    try {
      localStorage.setItem('tt_kiosk_patients', JSON.stringify(patients));
      localStorage.setItem('tt_kiosk_appointments', JSON.stringify(appointments));
      localStorage.setItem('tt_kiosk_op_bills', JSON.stringify(opBills));
      localStorage.setItem('tt_kiosk_ip_accounts', JSON.stringify(ipAccounts));
      localStorage.setItem('tt_kiosk_pending_orders', JSON.stringify(pendingOrders));
      localStorage.setItem('tt_kiosk_queue_tokens', JSON.stringify(queueTokens));
    } catch {
      // ignore storage quota errors
    }
  }, [patients, appointments, opBills, ipAccounts, pendingOrders, queueTokens]);

  useEffect(() => {
    document.documentElement.style.setProperty('--brand-primary', brandColor);
    document.documentElement.style.setProperty('--color-light-primary', brandColor);
    document.documentElement.style.setProperty('--color-light-primary-container', brandColor);
    try {
      localStorage.setItem('tt_kiosk_brand_color', JSON.stringify(brandColor));
    } catch {
      // ignore storage errors
    }
  }, [brandColor]);

  useEffect(() => {
    try {
      localStorage.setItem('tt_kiosk_active_patient', JSON.stringify(activePatientUhid));
    } catch {
      // ignore storage errors
    }
  }, [activePatientUhid]);

  useEffect(() => {
    if (!showThemeMenu) return;
    const handleOutsideClick = (event: MouseEvent) => {
      if (themeMenuRef.current && !themeMenuRef.current.contains(event.target as Node)) {
        setShowThemeMenu(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [showThemeMenu]);

  useEffect(() => {
    const id = window.setInterval(() => {
      setLiveTime(formatKioskTime(new Date()));
    }, 15000);
    return () => window.clearInterval(id);
  }, []);

  const showToast = useCallback((message: string) => {
    setToastMsg(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg(null);
    }, 3000);
  }, []);

  const t = TRANSLATIONS[language];

  const navigateToPage = (nextPage: 'home' | ServiceId) => {
    setPageHistory((prev) => (activePage !== nextPage ? [...prev, activePage] : prev));
    setActivePage(nextPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateHome = () => {
    setPreselectedDoctorId(null);
    setPageHistory([]);
    setActivePage('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const activeLoggedInPatient = activePatientUhid
    ? patients.find((p) => p.uhid === activePatientUhid) ?? null
    : null;

  const handleEndSession = () => {
    setActivePatientUhid(null);
    setPreselectedDoctorId(null);
    setPageHistory([]);
    setActivePage('home');
    showToast('Session ended — ready for next patient.');
  };

  const handleGoBack = () => {
    setPreselectedDoctorId(null);
    if (pageHistory.length === 0) {
      setActivePage('home');
      return;
    }
    const previousPage = pageHistory[pageHistory.length - 1];
    setPageHistory((prev) => prev.slice(0, -1));
    setActivePage(previousPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectService = (id: ServiceId, doctorId?: string, patientUhid?: string) => {
    if (patientUhid) {
      setActivePatientUhid(patientUhid);
    }
    setPreselectedDoctorId(doctorId || null);
    navigateToPage(id);
  };

  const handleRegisterPatient = (patient: PatientRecord) => {
    setPatients((prev) => [patient, ...prev]);
    setActivePatientUhid(patient.uhid);
  };

  const handlePatientLoginSuccess = (patient: PatientRecord, isNew?: boolean) => {
    if (isNew) {
      setPatients((prev) => [patient, ...prev]);
    }
    setActivePatientUhid(patient.uhid);
    setShowGlobalLogin(false);
    showToast(`Session started for ${patient.name} (${patient.uhid})`);
  };

  const handleBookAppointment = (apt: AppointmentRecord, token: QueueToken) => {
    setAppointments((prev) => [apt, ...prev]);
    setQueueTokens((prev) => [token, ...prev]);
    if (apt.paymentStatus === 'Paid' && apt.paidAmount) {
      const newBill: OpBillRecord = {
        billNo: apt.transactionId || `OPB-2026-${Math.floor(1000 + Math.random() * 8999)}`,
        uhid: apt.uhid,
        patientName: apt.patientName,
        date: apt.date,
        department: apt.specialty,
        doctorName: apt.doctorName,
        items: [
          {
            description: `OPD Consultation (${apt.specialty} · ${apt.timeSlot})`,
            qty: 1,
            rate: apt.paidAmount,
          },
        ],
        discount: 0,
        paidAmount: apt.paidAmount,
        paymentMode: apt.paymentMethod || 'Kiosk Payment',
      };
      setOpBills((prev) => [newBill, ...prev]);
    }
  };

  const handleCheckInAppointment = (aptId: string): QueueToken | null => {
    const target = appointments.find((a) => a.id === aptId);
    if (!target) return null;
    const tokenCode = target.tokenNumber || `${target.specialty.slice(0, 2).toUpperCase()}-${Math.floor(20 + Math.random() * 70)}`;
    const newToken: QueueToken = {
      token: tokenCode,
      department: target.specialty,
      room: target.opdRoom,
      patientName: target.patientName,
      uhid: target.uhid,
      status: 'Next',
      estimatedWaitMin: 3,
    };
    setAppointments((prev) =>
      prev.map((a) => (a.id === aptId ? { ...a, status: 'Checked In', tokenNumber: tokenCode } : a))
    );
    setQueueTokens((prev) => [newToken, ...prev.filter((q) => q.token !== tokenCode)]);
    return newToken;
  };

  const handleGenerateWalkInToken = (
    department: string,
    patientName: string,
    uhid: string
  ): QueueToken => {
    const prefix = department.slice(0, 2).toUpperCase();
    const num = String(Math.floor(20 + Math.random() * 75)).padStart(3, '0');
    const roomMap: Record<string, string> = {
      'General Medicine': 'OPD-102',
      Cardiology: 'OPD-204',
      'Sample Collection': 'Lab Counter 1',
      'Pharmacy Pickup': 'Pharmacy Counter 2',
      'Billing & Insurance': 'Billing Desk 3',
    };
    const tok: QueueToken = {
      token: `${prefix}-${num}`,
      department,
      room: roomMap[department] || 'Main Atrium Desk',
      patientName,
      uhid,
      status: 'Waiting',
      estimatedWaitMin: 6,
    };
    setQueueTokens((prev) => [tok, ...prev]);
    return tok;
  };

  const handleUpdatePayer = (uhid: string, payer: PatientRecord['payer']) => {
    setPatients((prev) => prev.map((p) => (p.uhid === uhid ? { ...p, payer } : p)));
  };

  const handleIpDeposit = (ipNo: string, amount: number) => {
    setIpAccounts((prev) =>
      prev.map((acc) =>
        acc.ipNo === ipNo ? { ...acc, depositsPaid: acc.depositsPaid + amount } : acc
      )
    );
  };

  const handleIpSettle = (ipNo: string, amount: number) => {
    setIpAccounts((prev) =>
      prev.map((acc) =>
        acc.ipNo === ipNo ? { ...acc, depositsPaid: acc.depositsPaid + amount } : acc
      )
    );
  };

  const handlePayOrder = (orderId: string, method: string) => {
    const target = pendingOrders.find((o) => o.orderId === orderId);
    setPendingOrders((prev) => prev.map((o) => (o.orderId === orderId ? { ...o, paid: true } : o)));
    if (target) {
      const total = target.items.reduce((acc, it) => acc + it.qty * it.price, 0);
      const newBill: OpBillRecord = {
        billNo: `OPB-2026-${Math.floor(1000 + Math.random() * 8999)}`,
        uhid: target.uhid,
        patientName: target.patientName,
        date: 'Just now',
        department: target.kind === 'consultation' ? 'Specialist OPD' : 'Diagnostics & Pharmacy',
        doctorName: target.doctorName,
        items: target.items.map((i) => ({ description: i.name, qty: i.qty, rate: i.price })),
        discount: 0,
        paidAmount: total,
        paymentMode: method,
      };
      setOpBills((prev) => [newBill, ...prev]);
    }
  };

  const handleEnrollPlanOrPackage = (
    title: string,
    price: number,
    patient: PatientRecord,
    paymentMethodLabel: string
  ) => {
    const newBill: OpBillRecord = {
      billNo: `PKG-2026-${Math.floor(1000 + Math.random() * 8999)}`,
      uhid: patient.uhid,
      patientName: patient.name,
      date: 'Just now',
      department: 'Preventive Care',
      doctorName: 'Wellness Desk',
      items: [{ description: title, qty: 1, rate: price }],
      discount: 0,
      paidAmount: price,
      paymentMode: paymentMethodLabel || 'Kiosk Payment',
    };
    setOpBills((prev) => [newBill, ...prev]);
  };

  return (
    <div className="bg-light-surface text-light-on-surface font-body antialiased min-h-screen flex flex-col">
      {/* Full-Width Top Header Bar */}
      <header className="w-full bg-light-surface-container-lowest border-b border-light-outline-variant px-gutter-md md:px-gutter-xl py-gutter-sm sticky top-0 z-30">
        <div className="w-full flex flex-wrap items-center justify-between gap-gutter-md">
          {/* Left: Brand Mark + Divider + Tagline */}
          <div className="flex items-center gap-gutter-md">
            <button
              type="button"
              onClick={navigateHome}
              aria-label="Return to TrioTree Kiosk Home"
              className="flex items-center gap-gutter-sm text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded-lg"
            >
              <div className="w-10 h-10 rounded-lg brand-logo-badge flex items-center justify-center">
                <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                  park
                </span>
              </div>
              <div className="flex flex-col">
                <span className="font-body text-label-sm text-light-on-surface-variant leading-none">
                  TrioTree
                </span>
                <span className="font-headline text-headline-md brand-text leading-none">
                  KIOSK
                </span>
              </div>
            </button>
            <div className="hidden sm:block h-6 w-px bg-light-outline-variant" aria-hidden="true" />
            <span className="hidden sm:inline font-body text-title-md text-light-on-surface-variant">
              {t.tagline}
            </span>
          </div>

          {/* Right: Active Logged-in Patient Pill + Global Theme Switcher + Language + Help */}
          <div className="flex flex-wrap items-center gap-gutter-sm md:gap-gutter-md">
            {activeLoggedInPatient ? (
              <div
                aria-label="Logged in patient"
                className="inline-flex items-center gap-2 pl-2.5 pr-1.5 py-1 rounded-full bg-[var(--brand-tint)] border border-[var(--brand-primary)]/35 shadow-2xs"
              >
                <span className="w-6 h-6 rounded-full brand-bg text-white flex items-center justify-center shrink-0 relative">
                  <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                    person
                  </span>
                  <span
                    className="w-2 h-2 rounded-full bg-cat-emerald border border-white absolute -bottom-0.5 -right-0.5"
                    aria-hidden="true"
                  />
                </span>
                <div className="flex items-center gap-1.5 text-label-sm">
                  <span className="font-headline text-light-on-surface max-w-[130px] truncate">
                    {activeLoggedInPatient.name}
                  </span>
                  <span className="hidden md:inline font-mono text-[11px] brand-text">
                    {activeLoggedInPatient.uhid}
                  </span>
                </div>
                <button
                  type="button"
                  title="End patient session"
                  onClick={handleEndSession}
                  className="ml-0.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/85 hover:bg-white text-[11px] font-label text-light-error border border-light-error/20 cursor-pointer"
                  aria-label="End Session"
                >
                  <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                    logout
                  </span>
                  <span className="hidden sm:inline">End</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowGlobalLogin(true)}
                className="inline-flex items-center gap-1.5 px-gutter-md py-gutter-sm rounded-full bg-[var(--brand-tint)] border border-[var(--brand-primary)]/35 brand-text font-label text-label-lg hover:bg-[var(--brand-tint-strong)] cursor-pointer transition-colors"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  login
                </span>
                <span className="hidden sm:inline">Patient Login</span>
              </button>
            )}

            {/* Global Color Theme Switcher */}
            <div className="relative" ref={themeMenuRef}>
              <button
                type="button"
                aria-label="Change Color Theme"
                aria-expanded={showThemeMenu}
                onClick={() => setShowThemeMenu((prev) => !prev)}
                className="inline-flex items-center gap-2 px-gutter-md py-gutter-sm rounded-full bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-label text-label-lg hover:bg-light-surface-container cursor-pointer transition-colors"
              >
                <span
                  className="w-4 h-4 rounded-full border border-black/15 shrink-0 shadow-2xs"
                  style={{ backgroundColor: brandColor }}
                  aria-hidden="true"
                />
                <span className="material-symbols-outlined text-title-md text-light-on-surface-variant" aria-hidden="true">
                  palette
                </span>
                <span className="hidden sm:inline">Theme</span>
              </button>

              {showThemeMenu && (
                <div
                  role="menu"
                  aria-label="Select Kiosk Color Theme"
                  className="absolute right-0 mt-2 w-80 rounded-2xl bg-light-surface-container-lowest border border-light-outline-variant shadow-xl p-4 z-50 flex flex-col gap-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-headline text-label-lg text-light-on-surface">
                      Kiosk Color Theme
                    </span>
                    <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-[var(--brand-tint)] brand-text uppercase">
                      {brandColor}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {THEME_PRESETS.map((preset) => {
                      const isActive = brandColor.toLowerCase() === preset.color.toLowerCase();
                      return (
                        <button
                          key={preset.color}
                          type="button"
                          onClick={() => {
                            setBrandColor(preset.color);
                            setShowThemeMenu(false);
                            showToast(`Theme changed to ${preset.name}`);
                          }}
                          className={`px-2.5 py-2 rounded-xl border-2 text-left flex items-center gap-2 transition-all cursor-pointer ${
                            isActive
                              ? 'border-[var(--brand-primary)] bg-[var(--brand-tint)]/55'
                              : 'border-light-outline-variant/80 bg-light-surface-container-low hover:border-[var(--brand-primary)]/50'
                          }`}
                        >
                          <span
                            className="w-5 h-5 rounded-full shrink-0 border border-black/10 flex items-center justify-center"
                            style={{ backgroundColor: preset.color }}
                          >
                            {isActive && (
                              <span className="material-symbols-outlined text-[12px] text-white" aria-hidden="true">
                                check
                              </span>
                            )}
                          </span>
                          <span className="font-label text-[11px] text-light-on-surface truncate">
                            {preset.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <label className="pt-2 border-t border-light-outline-variant flex items-center justify-between gap-2 cursor-pointer">
                    <span className="font-label text-label-sm text-light-on-surface-variant">
                      Custom Color
                    </span>
                    <input
                      type="color"
                      aria-label="Pick Custom Theme Color"
                      value={brandColor}
                      onChange={(e) => setBrandColor(e.target.value)}
                      className="w-9 h-7 rounded-md border border-light-outline-variant cursor-pointer bg-transparent"
                    />
                  </label>
                </div>
              )}
            </div>

            <div className="relative">
              <select
                aria-label="Select Kiosk Language"
                value={language}
                onChange={(e) => {
                  const next = e.target.value as LanguageCode;
                  setLanguage(next);
                  const names: Record<LanguageCode, string> = {
                    en: 'English',
                    hi: 'हिन्दी',
                    mr: 'मराठी',
                    ta: 'தமிழ்',
                  };
                  showToast(`Language changed to ${names[next]}`);
                }}
                className="appearance-none pl-gutter-xl pr-gutter-xl py-gutter-sm rounded-full bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-label text-label-lg cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
              >
                <option value="en">English</option>
                <option value="hi">हिन्दी</option>
                <option value="mr">मराठी</option>
                <option value="ta">தமிழ்</option>
              </select>
              <span
                className="material-symbols-outlined text-title-md text-light-on-surface-variant pointer-events-none absolute left-gutter-sm top-1/2 -translate-y-1/2"
                aria-hidden="true"
              >
                language
              </span>
            </div>

            <button
              type="button"
              onClick={() => setShowHelp(true)}
              className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-full bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-label text-label-lg transition-transform duration-state-change ease-state-change hover:bg-light-surface-container active:scale-95 cursor-pointer"
            >
              <span
                className="material-symbols-outlined text-title-md text-light-on-surface-variant"
                aria-hidden="true"
              >
                help
              </span>
              <span>{t.help}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Full-Width Split Shell or Dedicated Full-Screen Kiosk Pages (All 15 Services) */}
      {activePage === 'self-registration' ? (
        <SelfRegistrationPage
          language={language}
          patients={patients}
          activePatient={activeLoggedInPatient}
          onBackHome={navigateHome}
          onEndSession={handleEndSession}
          onLoginPatient={(uhid) => setActivePatientUhid(uhid)}
          onRegisterPatient={handleRegisterPatient}
          onContinueToService={(serviceId, patientUhid) =>
            handleSelectService(serviceId, undefined, patientUhid)
          }
          onNotify={showToast}
        />
      ) : activePage === 'book-appointment' ? (
        <BookAppointmentPage
          language={language}
          patients={patients}
          doctors={INITIAL_DOCTORS}
          appointments={appointments}
          initialPatientUhid={activePatientUhid}
          preselectedDoctorId={preselectedDoctorId}
          onBackHome={navigateHome}
          onGoBack={handleGoBack}
          onEndSession={handleEndSession}
          onLoginPatient={(uhid) => setActivePatientUhid(uhid)}
          onRegisterPatient={handleRegisterPatient}
          onBookAppointment={handleBookAppointment}
          onContinueToService={(serviceId) => handleSelectService(serviceId)}
          onNotify={showToast}
        />
      ) : activePage === 'doctors-directory' ? (
        <DoctorsDirectoryPage
          doctors={INITIAL_DOCTORS}
          activePatient={activeLoggedInPatient}
          onBack={handleGoBack}
          onHome={navigateHome}
          onEndSession={handleEndSession}
          onRequestLogin={() => setShowGlobalLogin(true)}
          onBookDoctor={(doctorId) => handleSelectService('book-appointment', doctorId)}
        />
      ) : activePage === 'ip-deposit' || activePage === 'ip-settlement' ? (
        <IpServicesPage
          key={activePage}
          mode={activePage}
          patients={patients}
          activePatient={activeLoggedInPatient}
          ipAccounts={ipAccounts}
          onLoginSuccess={handlePatientLoginSuccess}
          onIpDeposit={handleIpDeposit}
          onIpSettle={handleIpSettle}
          onBack={handleGoBack}
          onHome={navigateHome}
          onEndSession={handleEndSession}
          onRequestLogin={() => setShowGlobalLogin(true)}
          onNotify={showToast}
        />
      ) : activePage === 'print-op-bills' || activePage === 'reports' ? (
        <RecordsAndBillsPage
          key={activePage}
          mode={activePage}
          patients={patients}
          activePatient={activeLoggedInPatient}
          opBills={opBills}
          reports={INITIAL_REPORTS}
          onLoginSuccess={handlePatientLoginSuccess}
          onSwitchToBooking={() => handleSelectService('book-appointment')}
          onBack={handleGoBack}
          onHome={navigateHome}
          onEndSession={handleEndSession}
          onRequestLogin={() => setShowGlobalLogin(true)}
          onNotify={showToast}
        />
      ) : activePage === 'physician-order-billing' ||
        activePage === 'consultation-billing' ||
        activePage === 'consumable-billing' ? (
        <OrderBillingPage
          key={activePage}
          mode={activePage}
          patients={patients}
          activePatient={activeLoggedInPatient}
          pendingOrders={pendingOrders}
          onLoginSuccess={handlePatientLoginSuccess}
          onPayOrder={handlePayOrder}
          onBack={handleGoBack}
          onHome={navigateHome}
          onEndSession={handleEndSession}
          onRequestLogin={() => setShowGlobalLogin(true)}
          onNotify={showToast}
        />
      ) : activePage === 'self-check-in' ||
        activePage === 'token-management' ||
        activePage === 'payer-tagging' ? (
        <VisitAndDeskPage
          key={activePage}
          mode={activePage}
          patients={patients}
          activePatient={activeLoggedInPatient}
          appointments={appointments}
          queueTokens={queueTokens}
          onLoginSuccess={handlePatientLoginSuccess}
          onCheckInAppointment={handleCheckInAppointment}
          onGenerateWalkInToken={handleGenerateWalkInToken}
          onUpdatePayer={handleUpdatePayer}
          onSwitchToBooking={() => handleSelectService('book-appointment')}
          onBack={handleGoBack}
          onHome={navigateHome}
          onEndSession={handleEndSession}
          onRequestLogin={() => setShowGlobalLogin(true)}
          onNotify={showToast}
        />
      ) : activePage === 'health-checkup-brochure' || activePage === 'package-and-plan' ? (
        <PackagesAndBrochurePage
          key={activePage}
          mode={activePage}
          patients={patients}
          activePatient={activeLoggedInPatient}
          onLoginSuccess={handlePatientLoginSuccess}
          onEnrollPlanOrPackage={handleEnrollPlanOrPackage}
          onBack={handleGoBack}
          onHome={navigateHome}
          onEndSession={handleEndSession}
          onRequestLogin={() => setShowGlobalLogin(true)}
          onNotify={showToast}
        />
      ) : (
      <div className="flex-1 w-full flex flex-col lg:flex-row">
        {/* Left Modern Welcome Sidebar + Kiosk Showcase */}
        <aside className="brand-sidebar text-light-on-primary lg:w-80 xl:w-96 shrink-0 flex flex-col justify-between relative overflow-hidden lg:rounded-r-[36px] p-gutter-lg md:p-gutter-xl gap-gutter-md">
          {/* Ambient Decorative Rings */}
          <div
            className="absolute -top-16 -right-16 w-56 h-56 rounded-full border border-light-on-primary/15 pointer-events-none"
            aria-hidden="true"
          />
          <div
            className="absolute top-12 -right-8 w-36 h-36 rounded-full bg-light-surface-container-lowest/10 pointer-events-none"
            aria-hidden="true"
          />
          <div
            className="hidden lg:block absolute bottom-24 left-1/2 -translate-x-1/2 w-64 h-64 rounded-full border border-light-on-primary/10 pointer-events-none"
            aria-hidden="true"
          />

          {/* Top Welcome Copy & Quick Stats */}
          <div className="flex flex-col gap-gutter-md relative z-10">
            <div className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-surface-container-lowest/15 border border-light-on-primary/20 w-fit">
              <span className="w-2 h-2 rounded-full bg-cat-emerald-tint animate-pulse" aria-hidden="true" />
              <span className="font-mono text-mono-sm text-light-on-primary tabular-nums">
                {t.kioskStatus}
              </span>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <span className="font-body text-title-lg text-light-on-primary">{t.welcomeTo}</span>
              <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-light-on-primary leading-tight text-balance">
                {t.selfServices}{' '}
                <span className="brand-kiosk-accent block">{t.kioskWord}</span>
              </h1>
              <div className="w-16 h-1.5 rounded-full bg-light-surface-container-lowest/40 mt-gutter-xs" />
            </div>

            <p className="font-body text-body-md md:text-body-lg text-light-on-primary text-pretty">
              {t.sidebarSubtitle}
            </p>

            {/* Compact Glassmorphic Stat Pills */}
            <div className="hidden lg:grid grid-cols-2 gap-gutter-sm pt-gutter-xs">
              <div className="rounded-md bg-light-surface-container-lowest/10 border border-light-on-primary/15 px-gutter-md py-gutter-sm flex items-center gap-gutter-sm">
                <span className="material-symbols-outlined text-title-lg text-light-on-primary opacity-90" aria-hidden="true">
                  apps
                </span>
                <div>
                  <span className="font-mono text-title-md text-light-on-primary tabular-nums block leading-tight">
                    15
                  </span>
                  <span className="font-body text-label-sm text-light-on-primary">
                    {t.servicesLabel}
                  </span>
                </div>
              </div>
              <div className="rounded-md bg-light-surface-container-lowest/10 border border-light-on-primary/15 px-gutter-md py-gutter-sm flex items-center gap-gutter-sm">
                <span className="material-symbols-outlined text-title-lg text-light-on-primary opacity-90" aria-hidden="true">
                  bolt
                </span>
                <div>
                  <span className="font-mono text-title-md text-light-on-primary tabular-nums block leading-tight">
                    &lt; 45s
                  </span>
                  <span className="font-body text-label-sm text-light-on-primary">
                    {t.checkInLabel}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Modern Kiosk Machine Stage */}
          <div className="relative z-10 flex flex-col items-center justify-end pt-gutter-md">
            <div className="relative flex flex-col items-center justify-center w-full">
              <div
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-56 h-56 rounded-full bg-light-surface-container-lowest/20 blur-2xl pointer-events-none"
                aria-hidden="true"
              />

              {/* Floating Micro-Badge: Instant Token */}
              <button
                type="button"
                onClick={() => handleSelectService('token-management')}
                className="hidden xl:inline-flex items-center gap-1.5 px-gutter-sm py-1 rounded-full bg-light-surface-container-lowest/15 border border-light-on-primary/25 backdrop-blur-sm absolute top-4 left-0 z-20 svg-anim-float cursor-pointer hover:bg-light-surface-container-lowest/25"
              >
                <span className="material-symbols-outlined text-label-lg text-light-on-primary" aria-hidden="true">
                  qr_code_2
                </span>
                <span className="font-label text-label-sm text-light-on-primary">{t.instantToken}</span>
              </button>

              {/* Floating Micro-Badge: 24/7 Active */}
              <div className="hidden xl:inline-flex items-center gap-1.5 px-gutter-sm py-1 rounded-full bg-light-surface-container-lowest/15 border border-light-on-primary/25 backdrop-blur-sm absolute bottom-12 right-0 z-20 svg-anim-slide">
                <span className="w-2 h-2 rounded-full bg-cat-emerald-tint animate-pulse" aria-hidden="true" />
                <span className="font-label text-label-sm text-light-on-primary">{t.active247}</span>
              </div>

              <KioskMachineVisual />

              {/* Grounded Pedestal Shadow */}
              <div
                className="w-36 h-3 rounded-full bg-black/35 blur-sm -mt-2 pointer-events-none"
                aria-hidden="true"
              />
            </div>

            {/* Sleek Bottom Support Strip */}
            <div className="hidden lg:flex w-full items-center justify-between gap-gutter-sm mt-gutter-md pt-gutter-sm border-t border-light-on-primary/15">
              <div className="flex items-center gap-gutter-xs">
                <span className="material-symbols-outlined text-title-md text-light-on-primary" aria-hidden="true">
                  touch_app
                </span>
                <span className="font-body text-label-sm text-light-on-primary">{t.tapToBegin}</span>
              </div>
              <span className="font-mono text-mono-sm text-light-on-primary opacity-90">24/7</span>
            </div>
          </div>
        </aside>

        {/* Right Main Service Directory + Top AI Health Scan Banner */}
        <main className="flex-1 p-gutter-md md:p-gutter-lg flex flex-col gap-gutter-md w-full">
          {/* Top Section Heading + Live Kiosk Telemetry Widget */}
          <div className="relative flex flex-col md:flex-row items-start md:items-center justify-between gap-gutter-md py-gutter-xs">
            <div className="flex items-center gap-gutter-md">
              <div className="w-12 h-12 rounded-md brand-logo-badge border border-light-outline-variant/60 flex items-center justify-center shrink-0">
                <DirectoryHeaderIcon />
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <h2 className="font-headline text-headline-md md:text-headline-lg text-light-on-surface text-balance">
                  {t.mainHeading}
                </h2>
                <div className="flex flex-wrap items-center gap-gutter-sm">
                  <span className="hidden sm:inline-flex items-center gap-1.5 px-gutter-sm py-0.5 rounded-sm bg-cat-emerald-tint text-light-on-surface border border-cat-emerald/30 font-label text-label-sm">
                    <span className="w-1.5 h-1.5 rounded-full bg-cat-emerald animate-pulse" aria-hidden="true" />
                    {t.servicesOnline}
                  </span>
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    {t.mainSubheading}
                  </p>
                </div>
              </div>
            </div>

            {/* Right: Live Kiosk Telemetry & Wait-Time Widget */}
            <div className="hidden md:flex items-center gap-gutter-md bg-light-surface-container-lowest border border-light-outline-variant rounded-md px-gutter-md py-gutter-sm shadow-sm shrink-0">
              <div className="relative w-10 h-10 rounded-md bg-cat-emerald-tint flex items-center justify-center shrink-0">
                <span className="w-2.5 h-2.5 rounded-full bg-cat-emerald animate-ping absolute -top-1 -right-1 opacity-75" aria-hidden="true" />
                <span className="w-2.5 h-2.5 rounded-full bg-cat-emerald absolute -top-1 -right-1" aria-hidden="true" />
                <HeartbeatMonitorIcon />
              </div>

              <div className="flex flex-col">
                <div className="flex items-center gap-gutter-xs">
                  <span className="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wide">
                    {t.queueLabel}
                  </span>
                  <span className="px-1.5 py-0.5 rounded-sm bg-cat-emerald-tint text-light-on-surface font-mono text-mono-sm leading-none">
                    {t.fastLabel}
                  </span>
                </div>
                <span className="font-body text-label-lg text-light-on-surface tabular-nums">
                  {t.avgWait}
                </span>
              </div>

              <div className="h-7 w-px bg-light-outline-variant" aria-hidden="true" />

              <div className="flex flex-col items-end">
                <span className="font-mono text-title-md brand-text tabular-nums leading-tight">
                  {liveTime}
                </span>
                <span className="font-body text-label-sm text-light-on-surface-variant">
                  {t.touchReady}
                </span>
              </div>
            </div>
          </div>

          {/* Top Full-Width AI Health Scan Banner */}
          <section
            aria-label="AI Health Scan"
            className="ai-banner border rounded-md px-gutter-lg py-gutter-md flex flex-col xl:flex-row items-start xl:items-center justify-between gap-gutter-md shadow-sm animate-kiosk-in"
            style={{ animationDelay: '20ms' }}
          >
            <div className="ai-grid-bg absolute inset-0 opacity-60 pointer-events-none" aria-hidden="true" />
            <div
              className="absolute -right-12 -top-12 w-44 h-44 rounded-full bg-cat-violet/10 blur-xl pointer-events-none"
              aria-hidden="true"
            />

            <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center gap-gutter-md">
              <div className="relative w-14 h-14 rounded-md bg-light-surface-container-lowest border border-cat-violet/30 flex items-center justify-center shrink-0 overflow-hidden shadow-sm">
                <span className="absolute w-10 h-10 rounded-full ai-pulse-ring opacity-30" aria-hidden="true" />
                <div className="ai-scan-beam absolute left-gutter-xs right-gutter-xs h-0.5 rounded-full" aria-hidden="true" />
                <AiScannerFaceIcon />
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <div className="flex flex-wrap items-center gap-gutter-sm">
                  <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-0.5 rounded-sm bg-cat-violet text-light-on-primary font-label text-label-sm">
                    <span className="w-1.5 h-1.5 rounded-full bg-cat-emerald-tint animate-pulse" aria-hidden="true" />
                    {t.liveAi}
                  </span>
                  <h2 className="font-headline text-headline-md text-cat-violet shrink-0">
                    {t.aiTitle}
                  </h2>
                  <span className="hidden md:inline-block h-4 w-px bg-cat-violet/25" aria-hidden="true" />
                  <span className="font-body text-title-md text-light-on-surface">
                    {t.aiSubtitle}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-gutter-sm">
                  <span className="font-body text-body-md text-light-on-surface-variant">
                    {t.aiDescription}
                  </span>
                  <div className="hidden sm:flex items-center gap-gutter-xs">
                    <span className="inline-flex items-center gap-1 px-gutter-sm py-0.5 rounded-sm bg-light-surface-container-lowest border border-cat-violet/20 font-mono text-mono-sm text-light-on-surface">
                      <span className="material-symbols-outlined text-label-lg text-cat-rose" aria-hidden="true">
                        favorite
                      </span>
                      {t.heartRate}
                    </span>
                    <span className="inline-flex items-center gap-1 px-gutter-sm py-0.5 rounded-sm bg-light-surface-container-lowest border border-cat-violet/20 font-mono text-mono-sm text-light-on-surface">
                      <span className="material-symbols-outlined text-label-lg text-cat-blue" aria-hidden="true">
                        spo2
                      </span>
                      {t.spo2}
                    </span>
                    <span className="inline-flex items-center gap-1 px-gutter-sm py-0.5 rounded-sm bg-light-surface-container-lowest border border-cat-violet/20 font-mono text-mono-sm text-light-on-surface">
                      <span className="material-symbols-outlined text-label-lg text-cat-emerald" aria-hidden="true">
                        timer
                      </span>
                      {t.scanDuration}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowAiScan(true)}
              className="relative z-10 ai-cta-btn inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md min-h-16 rounded-md font-label text-title-md shrink-0 w-full xl:w-auto cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cat-violet"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                auto_awesome
              </span>
              <span>{t.startHealthScan}</span>
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                arrow_forward
              </span>
            </button>
          </section>

          {/* 5x3 Service Cards Grid */}
          <section
            aria-label="Hospital Services"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-gutter-md items-stretch"
          >
            {SERVICES_LIST.map((service) => {
              const localizedSvc = t.services[service.id];
              return (
                <button
                  key={service.id}
                  type="button"
                  onClick={() => handleSelectService(service.id)}
                  className="kiosk-card animate-kiosk-in group flex flex-col justify-between p-gutter-md rounded-lg bg-light-surface-container-lowest border border-light-outline-variant shadow-sm h-full text-left cursor-pointer min-h-48"
                  style={{ animationDelay: `${service.delayMs}ms` }}
                >
                  <div className="flex items-start justify-between w-full mb-gutter-sm">
                    <div
                      className={`icon-badge w-16 h-16 rounded-lg ${service.tintClass} flex items-center justify-center`}
                    >
                      <ServiceIcon id={service.id} />
                    </div>
                    <span
                      className="card-arrow w-8 h-8 rounded-full border border-light-outline-variant brand-text flex items-center justify-center transition-transform duration-state-change ease-state-change shrink-0"
                      aria-hidden="true"
                    >
                      <span className="material-symbols-outlined text-label-lg">arrow_forward</span>
                    </span>
                  </div>
                  <div>
                    <h3 className="font-headline text-title-md text-light-on-surface mb-gutter-xs">
                      {localizedSvc.title}
                    </h3>
                    <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                      {localizedSvc.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </section>
        </main>
      </div>
      )}

      {/* Bottom Full-Width Trust Footer Bar */}
      <footer className="brand-footer text-light-on-primary w-full px-gutter-md md:px-gutter-xl py-gutter-md">
        <div className="w-full flex flex-col lg:flex-row items-start lg:items-center justify-between gap-gutter-md">
          <div className="flex flex-wrap items-center gap-gutter-lg md:gap-gutter-xl">
            <div className="flex items-center gap-gutter-sm">
              <div className="w-9 h-9 rounded-full bg-light-surface-container-lowest/15 flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  verified_user
                </span>
              </div>
              <div className="flex flex-col">
                <span className="font-label text-label-lg text-light-on-primary">{t.securePrivate}</span>
                <span className="font-body text-label-sm text-light-on-primary">{t.securePrivateSub}</span>
              </div>
            </div>

            <div className="hidden sm:block h-8 w-px bg-light-surface-container-lowest/20" aria-hidden="true" />

            <div className="flex items-center gap-gutter-sm">
              <div className="w-9 h-9 rounded-full bg-light-surface-container-lowest/15 flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  bolt
                </span>
              </div>
              <div className="flex flex-col">
                <span className="font-label text-label-lg text-light-on-primary">{t.quickConvenient}</span>
                <span className="font-body text-label-sm text-light-on-primary">{t.quickConvenientSub}</span>
              </div>
            </div>

            <div className="hidden sm:block h-8 w-px bg-light-surface-container-lowest/20" aria-hidden="true" />

            <button
              type="button"
              onClick={() => setShowHelp(true)}
              className="flex items-center gap-gutter-sm text-left cursor-pointer hover:opacity-90"
            >
              <div className="w-9 h-9 rounded-full bg-light-surface-container-lowest/15 flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  support_agent
                </span>
              </div>
              <div className="flex flex-col">
                <span className="font-label text-label-lg text-light-on-primary">{t.needAssistance}</span>
                <span className="font-body text-label-sm text-light-on-primary">{t.needAssistanceSub}</span>
              </div>
            </button>
          </div>

          <div className="flex items-center gap-gutter-md">
            <span className="font-body text-body-md text-light-on-primary">
              {t.poweredBy} <strong>TrioTree</strong>
            </span>
            <span className="px-gutter-md py-gutter-xs rounded-md bg-light-surface-container-lowest text-light-on-surface font-mono text-mono-sm tabular-nums">
              Version: 1.0.0
            </span>
          </div>
        </div>
      </footer>

      {/* Global Patient Login Modal (when user explicitly taps Patient Login) */}
      {showGlobalLogin && (
        <KioskQuickLoginModal
          patients={patients}
          contextLabel="Sign in to start your kiosk session"
          onLoginSuccess={handlePatientLoginSuccess}
          onClose={() => setShowGlobalLogin(false)}
          onNotify={showToast}
        />
      )}

      {/* AI Health Scan Modal */}
      {showAiScan && (
        <AiHealthScanModal
          onClose={() => setShowAiScan(false)}
          onNavigateService={(id) => handleSelectService(id)}
          onNotify={showToast}
        />
      )}

      {/* Help Desk Modal */}
      {showHelp && (
        <HelpModal
          onClose={() => setShowHelp(false)}
          brandColor={brandColor}
          onChangeBrandColor={setBrandColor}
          onNotify={showToast}
        />
      )}

      {/* Interactive Toast Feedback */}
      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[60] max-w-[92vw] flex items-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded-full bg-light-inverse-surface text-light-inverse-on-surface shadow-lg"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            check_circle
          </span>
          <span className="font-label text-label-lg">{toastMsg}</span>
        </div>
      )}
    </div>
  );
}
