import { useEffect, useState } from 'react';
import {
  AppointmentRecord,
  PatientRecord,
  QueueToken,
} from '../../data/kioskData';
import { KioskInlineLoginGate } from '../KioskInlineLoginGate';
import { KioskServiceShell } from '../KioskServiceShell';

interface VisitAndDeskPageProps {
  mode: 'self-check-in' | 'token-management' | 'payer-tagging';
  patients: PatientRecord[];
  activePatient: PatientRecord | null;
  appointments: AppointmentRecord[];
  queueTokens: QueueToken[];
  onLoginSuccess: (patient: PatientRecord, isNew?: boolean) => void;
  onCheckInAppointment: (aptId: string) => QueueToken | null;
  onGenerateWalkInToken: (department: string, patientName: string, uhid: string) => QueueToken;
  onUpdatePayer: (uhid: string, payer: PatientRecord['payer']) => void;
  onSwitchToBooking: () => void;
  onBack: () => void;
  onHome: () => void;
  onEndSession: () => void;
  onRequestLogin: () => void;
  onNotify: (msg: string) => void;
}

const TOKEN_DEPARTMENTS = [
  { id: 'General Medicine', room: 'OPD-102 · Ground Floor', wait: '~8 min' },
  { id: 'Cardiology', room: 'OPD-204 · 2nd Floor', wait: '~12 min' },
  { id: 'Sample Collection', room: 'Phlebotomy Bay · Ground Floor', wait: '~5 min' },
  { id: 'Pharmacy Pickup', room: 'Express Counter 2', wait: '~4 min' },
  { id: 'Billing & Insurance', room: 'TPA Desk · Lobby', wait: '~6 min' },
] as const;

const PAYER_CATEGORIES: Array<{
  type: PatientRecord['payer']['type'];
  title: string;
  subtitle: string;
  icon: string;
}> = [
  {
    type: 'Insurance',
    title: 'Health Insurance / TPA',
    subtitle: 'Cashless pre-auth & policy tagging',
    icon: 'health_and_safety',
  },
  {
    type: 'Corporate',
    title: 'Corporate Tie-Up',
    subtitle: 'Employer-sponsored medical panel',
    icon: 'business_center',
  },
  {
    type: 'Government Scheme',
    title: 'Government Scheme',
    subtitle: 'CGHS, ECHS, Ayushman Bharat / PM-JAY',
    icon: 'account_balance',
  },
  {
    type: 'Self-Pay',
    title: 'Self-Pay Account',
    subtitle: 'Direct payment without TPA',
    icon: 'payments',
  },
];

export function VisitAndDeskPage({
  mode,
  patients,
  activePatient,
  appointments,
  queueTokens,
  onLoginSuccess,
  onCheckInAppointment,
  onGenerateWalkInToken,
  onUpdatePayer,
  onSwitchToBooking,
  onBack,
  onHome,
  onEndSession,
  onRequestLogin,
  onNotify,
}: VisitAndDeskPageProps) {
  // Self Check-In state
  const [bookingSearch, setBookingSearch] = useState('');
  const [checkedInToken, setCheckedInToken] = useState<QueueToken | null>(null);

  // Token Management state
  const [tokenDept, setTokenDept] = useState<string>(TOKEN_DEPARTMENTS[0].id);
  const [queueFilter, setQueueFilter] = useState<'All' | 'Serving' | 'Next' | 'Waiting'>('All');
  const [createdToken, setCreatedToken] = useState<QueueToken | null>(null);

  // Payer Tagging state
  const [payerType, setPayerType] = useState<PatientRecord['payer']['type']>(
    activePatient?.payer.type || 'Insurance'
  );
  const [payerProvider, setPayerProvider] = useState(
    activePatient?.payer.provider || 'Star Health & Allied Insurance'
  );
  const [payerPolicy, setPayerPolicy] = useState(
    activePatient?.payer.policyNumber || ''
  );
  const [payerSaved, setPayerSaved] = useState(false);

  useEffect(() => {
    if (activePatient) {
      setPayerType(activePatient.payer.type);
      setPayerProvider(activePatient.payer.provider);
      setPayerPolicy(activePatient.payer.policyNumber);
      setPayerSaved(false);
    }
  }, [activePatient]);

  // 1. SELF CHECK IN
  if (mode === 'self-check-in') {
    const myAppointments = activePatient
      ? appointments.filter((a) => {
          const belongs = a.uhid === activePatient.uhid;
          const q = bookingSearch.trim().toLowerCase();
          if (!q) return belongs;
          return (
            belongs &&
            (a.id.toLowerCase().includes(q) ||
              a.doctorName.toLowerCase().includes(q) ||
              a.specialty.toLowerCase().includes(q))
          );
        })
      : [];

    const currentStep = !activePatient ? 1 : checkedInToken ? 3 : 2;

    return (
      <KioskServiceShell
        serviceId="self-check-in"
        eyebrow="EXPRESS ARRIVAL"
        sidebarTitle="Self Check In"
        sidebarDescription="Check in for your scheduled OPD visit in seconds and activate your live queue token."
        pageTitle={
          !activePatient
            ? 'Login to View & Check In'
            : checkedInToken
            ? 'OPD Check-In Completed'
            : `Today's Scheduled Appointments`
        }
        steps={[
          { num: 1, title: 'Patient Login', subtitle: 'Verify mobile or ABHA QR', completed: Boolean(activePatient) },
          { num: 2, title: 'Select Visit', subtitle: 'Tap Check In Now', completed: Boolean(checkedInToken) },
          { num: 3, title: 'Queue Token', subtitle: 'OPD room & live wait time', completed: Boolean(checkedInToken) },
        ]}
        currentStep={currentStep}
        activePatient={activePatient}
        onBack={() => {
          if (checkedInToken) {
            setCheckedInToken(null);
            return;
          }
          onBack();
        }}
        onHome={onHome}
        onEndSession={onEndSession}
        onRequestLogin={onRequestLogin}
      >
        {!activePatient ? (
          <KioskInlineLoginGate
            serviceName="Self Check In"
            reasonText="Log in with your mobile number or ABHA QR to locate your confirmed appointments and issue your OPD arrival token."
            patients={patients}
            onLoginSuccess={onLoginSuccess}
            onNotify={onNotify}
          />
        ) : checkedInToken ? (
          <div id="kiosk-printable-slip" className="max-w-3xl flex flex-col gap-5">
            <div className="rounded-2xl bg-cat-emerald-tint border border-cat-emerald/30 p-5 flex items-center gap-4">
              <span className="w-14 h-14 rounded-2xl bg-cat-emerald text-white flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-3xl" aria-hidden="true">
                  verified
                </span>
              </span>
              <div>
                <h3 className="font-headline text-headline-md text-light-on-surface">
                  You Are Checked In!
                </h3>
                <p className="font-body text-body-md text-light-on-surface-variant mt-0.5">
                  Proceed to <strong>{checkedInToken.room}</strong>. Your token is live on the OPD display board.
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-light-outline-variant bg-light-surface-container-lowest p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-6 shadow-2xs">
              <div>
                <span className="font-mono text-label-sm text-light-on-surface-variant block">
                  ACTIVE OPD QUEUE TOKEN
                </span>
                <span className="font-mono text-display-lg brand-text tabular-nums block mt-1">
                  {checkedInToken.token}
                </span>
                <p className="font-body text-body-md text-light-on-surface mt-2">
                  {checkedInToken.patientName} · {checkedInToken.department} ({checkedInToken.room})
                </p>
              </div>
              <div className="sm:text-right border-t sm:border-t-0 sm:border-l border-light-outline-variant pt-4 sm:pt-0 sm:pl-6">
                <span className="font-label text-label-sm text-light-on-surface-variant block">
                  Estimated Wait
                </span>
                <span className="font-mono text-headline-lg text-cat-emerald tabular-nums">
                  ~{checkedInToken.estimatedWaitMin || 3} mins
                </span>
              </div>
            </div>

            <div className="flex flex-wrap justify-between gap-3">
              <button
                type="button"
                onClick={() => setCheckedInToken(null)}
                className="px-5 py-3 rounded-xl border border-light-outline-variant bg-light-surface-container-lowest font-label text-label-lg cursor-pointer"
              >
                Back to My Visits
              </button>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={onHome}
                  className="px-5 py-3 rounded-xl border border-light-outline-variant bg-light-surface-container-lowest font-label text-label-lg cursor-pointer"
                >
                  Go to Home
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl brand-bg text-white font-label text-label-lg cursor-pointer shadow-sm"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    print
                  </span>
                  <span>Print OPD Token</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="max-w-4xl flex flex-col gap-5">
            <div className="relative">
              <span
                className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-light-on-surface-variant"
                aria-hidden="true"
              >
                search
              </span>
              <input
                type="text"
                value={bookingSearch}
                onChange={(e) => setBookingSearch(e.target.value)}
                placeholder="Filter by Booking ID, doctor, or department..."
                className="w-full pl-11 pr-4 py-3 rounded-xl border border-light-outline-variant bg-light-surface-container-lowest text-body-md font-body focus:outline-none focus:border-[var(--brand-primary)]"
              />
            </div>

            {myAppointments.length === 0 ? (
              <div className="rounded-2xl border border-light-outline-variant bg-light-surface-container-lowest p-10 text-center flex flex-col items-center gap-3">
                <span className="material-symbols-outlined text-4xl text-light-on-surface-variant" aria-hidden="true">
                  event_busy
                </span>
                <h3 className="font-headline text-title-lg text-light-on-surface">
                  No scheduled appointments found for {activePatient.name}
                </h3>
                <p className="font-body text-body-md text-light-on-surface-variant max-w-md">
                  Book a 10-minute OPD slot right now and receive an instant queue token.
                </p>
                <button
                  type="button"
                  onClick={onSwitchToBooking}
                  className="mt-1 px-6 py-3 rounded-xl brand-bg text-white font-label text-label-lg cursor-pointer shadow-xs"
                >
                  Book Appointment Now
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-3.5">
                {myAppointments.map((apt) => (
                  <div
                    key={apt.id}
                    className="rounded-2xl border border-light-outline-variant bg-light-surface-container-lowest p-5 shadow-2xs flex flex-wrap items-center justify-between gap-4"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-label-sm brand-text">{apt.id}</span>
                        <span className="text-light-on-surface-variant">·</span>
                        <span className="font-headline text-title-md text-light-on-surface">
                          {apt.doctorName}
                        </span>
                        <span className="font-body text-label-sm text-light-on-surface-variant">
                          ({apt.specialty})
                        </span>
                      </div>
                      <p className="font-body text-body-md text-light-on-surface-variant mt-1">
                        {apt.date} at <strong className="font-mono text-light-on-surface">{apt.timeSlot}</strong> · {apt.opdRoom}
                      </p>
                    </div>

                    {apt.status === 'Checked In' ? (
                      <span className="px-4 py-2.5 rounded-xl bg-cat-emerald-tint text-cat-emerald font-label text-label-lg inline-flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                          check_circle
                        </span>
                        <span>Checked In · {apt.tokenNumber}</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          const tok = onCheckInAppointment(apt.id);
                          if (tok) {
                            setCheckedInToken(tok);
                            onNotify(`Checked in! Token ${tok.token} issued for ${tok.room}`);
                          }
                        }}
                        className="px-6 py-3 rounded-xl brand-bg text-white font-label text-label-lg hover:opacity-95 cursor-pointer shadow-xs"
                      >
                        Check In Now
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </KioskServiceShell>
    );
  }

  // 2. TOKEN MANAGEMENT (Live Queue Browseable + Login Required to Generate Token)
  if (mode === 'token-management') {
    const visibleTokens =
      queueFilter === 'All'
        ? queueTokens
        : queueTokens.filter((q) => q.status === queueFilter);

    return (
      <KioskServiceShell
        serviceId="token-management"
        eyebrow="OPD QUEUE & TOKENS"
        sidebarTitle="Token Management"
        sidebarDescription="Track real-time OPD calling status across counters or generate an express walk-in queue token."
        pageTitle="Live Queue Display & Express Token"
        pageSubtitle="View live hospital queues freely · Log in to issue a personal walk-in queue token."
        steps={[
          { num: 1, title: 'Live Queue Board', subtitle: 'Serving, Next & Waiting tokens' },
          { num: 2, title: 'Issue Walk-In Token', subtitle: activePatient ? 'Select counter & print' : 'Login required to issue' },
        ]}
        currentStep={createdToken ? 2 : 1}
        activePatient={activePatient}
        onBack={onBack}
        onHome={onHome}
        onEndSession={onEndSession}
        onRequestLogin={onRequestLogin}
      >
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Left: Walk-In Token Generator (Requires Login) */}
          <div className="xl:col-span-5 rounded-2xl border border-light-outline-variant bg-light-surface-container-lowest p-5 shadow-2xs flex flex-col gap-4">
            <div>
              <span className="font-mono text-[11px] brand-text uppercase">
                WALK-IN TOKEN COUNTER
              </span>
              <h3 className="font-headline text-title-lg text-light-on-surface mt-0.5">
                Generate New Queue Token
              </h3>
            </div>

            {!activePatient ? (
              <div className="rounded-xl border border-cat-amber/35 bg-cat-amber-tint/35 p-4 flex flex-col gap-3">
                <div className="flex items-start gap-2.5">
                  <span className="material-symbols-outlined text-cat-amber text-2xl shrink-0" aria-hidden="true">
                    lock_person
                  </span>
                  <div>
                    <span className="font-headline text-label-lg text-light-on-surface block">
                      Patient Login Required
                    </span>
                    <p className="font-body text-label-sm text-light-on-surface-variant mt-0.5">
                      Log in with your mobile OTP or ABHA QR to link your UHID and issue a personal walk-in token.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onRequestLogin}
                  className="w-full py-3 px-4 rounded-xl brand-bg text-white font-label text-label-lg hover:opacity-95 cursor-pointer inline-flex items-center justify-center gap-2"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    login
                  </span>
                  <span>Login to Issue Token</span>
                </button>
              </div>
            ) : (
              <>
                <div className="rounded-xl bg-[var(--brand-tint)]/45 border border-[var(--brand-primary)]/20 px-4 py-3 flex items-center justify-between gap-2">
                  <div>
                    <span className="font-mono text-[10px] brand-text uppercase block">
                      ISSUING FOR
                    </span>
                    <span className="font-headline text-label-lg text-light-on-surface">
                      {activePatient.name}
                    </span>
                  </div>
                  <span className="font-mono text-label-sm brand-text">{activePatient.uhid}</span>
                </div>

                <div className="flex flex-col gap-2">
                  <span className="font-label text-label-sm text-light-on-surface">
                    Select Department / Counter
                  </span>
                  <div className="flex flex-col gap-2">
                    {TOKEN_DEPARTMENTS.map((dept) => {
                      const active = tokenDept === dept.id;
                      return (
                        <button
                          key={dept.id}
                          type="button"
                          onClick={() => setTokenDept(dept.id)}
                          className={`p-3.5 rounded-xl border-2 text-left transition-all cursor-pointer flex items-center justify-between gap-3 ${
                            active
                              ? 'border-[var(--brand-primary)] bg-[var(--brand-tint)]/50'
                              : 'border-light-outline-variant bg-light-surface-container-low hover:border-[var(--brand-primary)]/40'
                          }`}
                        >
                          <div>
                            <span className="font-headline text-label-lg text-light-on-surface block">
                              {dept.id}
                            </span>
                            <span className="font-body text-label-sm text-light-on-surface-variant">
                              {dept.room}
                            </span>
                          </div>
                          <span className="font-mono text-label-sm brand-text shrink-0">
                            {dept.wait}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const tok = onGenerateWalkInToken(tokenDept, activePatient.name, activePatient.uhid);
                    setCreatedToken(tok);
                    onNotify(`Token ${tok.token} issued for ${tokenDept}`);
                  }}
                  className="w-full py-3.5 px-5 rounded-xl brand-bg text-white font-label text-title-md hover:opacity-95 cursor-pointer shadow-sm"
                >
                  Issue Walk-In Token
                </button>

                {createdToken && (
                  <div
                    id="kiosk-printable-slip"
                    className="p-4 rounded-xl bg-cat-emerald-tint border border-cat-emerald/30 flex items-center justify-between gap-3"
                  >
                    <div>
                      <span className="font-mono text-[10px] text-cat-emerald uppercase block">
                        ISSUED TOKEN
                      </span>
                      <span className="font-mono text-headline-lg brand-text tabular-nums block">
                        {createdToken.token}
                      </span>
                      <span className="font-body text-label-sm text-light-on-surface">
                        {createdToken.department} · {createdToken.room}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-white border border-light-outline-variant font-label text-label-sm cursor-pointer shrink-0"
                    >
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        print
                      </span>
                      <span>Print</span>
                    </button>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Right: Live OPD Queue Display */}
          <div className="xl:col-span-7 rounded-2xl border border-light-outline-variant bg-light-surface-container-lowest p-5 shadow-2xs flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-headline text-title-lg text-light-on-surface">
                  Live Hospital Queue Board
                </h3>
                <span className="font-body text-label-sm text-light-on-surface-variant">
                  {queueTokens.length} active tokens across OPD &amp; diagnostic counters
                </span>
              </div>
              <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-light-surface-container-low border border-light-outline-variant">
                {(['All', 'Serving', 'Next', 'Waiting'] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setQueueFilter(status)}
                    className={`px-3 py-1.5 rounded-lg font-label text-label-sm cursor-pointer ${
                      queueFilter === status
                        ? 'brand-bg text-white'
                        : 'text-light-on-surface-variant hover:text-light-on-surface'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              {visibleTokens.map((qt) => (
                <div
                  key={`${qt.token}-${qt.uhid}`}
                  className="p-4 rounded-xl border border-light-outline-variant bg-light-surface-container-low flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <span className="font-mono text-title-lg brand-text tabular-nums w-24 shrink-0">
                      {qt.token}
                    </span>
                    <div className="min-w-0">
                      <span className="font-headline text-title-md text-light-on-surface block truncate">
                        {qt.department}
                      </span>
                      <span className="font-body text-label-sm text-light-on-surface-variant block truncate">
                        {qt.room} · {qt.patientName}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="hidden sm:inline font-mono text-label-sm text-light-on-surface-variant tabular-nums">
                      ~{qt.estimatedWaitMin}m
                    </span>
                    <span
                      className={`px-3 py-1 rounded-md font-label text-label-sm ${
                        qt.status === 'Serving'
                          ? 'bg-cat-emerald-tint text-cat-emerald'
                          : qt.status === 'Next'
                          ? 'bg-cat-amber-tint text-cat-amber'
                          : 'bg-cat-blue-tint text-cat-blue'
                      }`}
                    >
                      {qt.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </KioskServiceShell>
    );
  }

  // 3. PAYER TAGGING (Private Service — Login Required)
  return (
    <KioskServiceShell
      serviceId="payer-tagging"
      eyebrow="INSURANCE & TPA DESK"
      sidebarTitle="Payer Tagging"
      sidebarDescription="Link your health insurance TPA, corporate panel, or government scheme directly to your UHID."
      pageTitle={!activePatient ? 'Login to Manage Payer Tagging' : 'Insurance & Payer Tagging'}
      steps={[
        { num: 1, title: 'Patient Login', subtitle: 'Verify mobile or ABHA QR', completed: Boolean(activePatient) },
        { num: 2, title: 'Update Payer', subtitle: 'Select TPA / Policy ID', completed: payerSaved },
      ]}
      currentStep={!activePatient ? 1 : 2}
      activePatient={activePatient}
      onBack={onBack}
      onHome={onHome}
      onEndSession={onEndSession}
      onRequestLogin={onRequestLogin}
    >
      {!activePatient ? (
        <KioskInlineLoginGate
          serviceName="Payer Tagging"
          reasonText="Log in to view or update the insurance, corporate, or CGHS/ECHS payer linked to your patient profile."
          patients={patients}
          onLoginSuccess={onLoginSuccess}
          onNotify={onNotify}
        />
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onUpdatePayer(activePatient.uhid, {
              type: payerType,
              provider: payerType === 'Self-Pay' ? 'Direct Patient Account' : payerProvider.trim() || 'Health TPA',
              policyNumber: payerType === 'Self-Pay' ? `SELF-${activePatient.uhid.slice(-4)}` : payerPolicy.trim(),
              preAuthStatus: payerType === 'Self-Pay' ? 'Not Required' : 'Approved',
            });
            setPayerSaved(true);
            onNotify(`Payer tagging updated for ${activePatient.name}`);
          }}
          className="max-w-4xl flex flex-col gap-5"
        >
          {/* Current Status Card */}
          <div className="rounded-2xl border border-light-outline-variant bg-light-surface-container-lowest p-5 flex flex-wrap items-center justify-between gap-4 shadow-2xs">
            <div>
              <span className="font-mono text-[11px] brand-text uppercase">
                ACTIVE PATIENT RECORD
              </span>
              <h3 className="font-headline text-title-lg text-light-on-surface mt-0.5">
                {activePatient.name} · <span className="font-mono">{activePatient.uhid}</span>
              </h3>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Current Payer: <strong>{activePatient.payer.type}</strong> ({activePatient.payer.provider})
              </p>
            </div>
            <span className="px-3.5 py-1.5 rounded-lg bg-cat-blue-tint text-cat-blue font-label text-label-sm">
              Pre-Auth: {activePatient.payer.preAuthStatus}
            </span>
          </div>

          {/* Payer Category Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {PAYER_CATEGORIES.map((cat) => {
              const selected = payerType === cat.type;
              return (
                <button
                  key={cat.type}
                  type="button"
                  onClick={() => {
                    setPayerType(cat.type);
                    setPayerSaved(false);
                  }}
                  className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer flex flex-col gap-2 ${
                    selected
                      ? 'border-[var(--brand-primary)] bg-[var(--brand-tint)]/55 shadow-xs'
                      : 'border-light-outline-variant bg-light-surface-container-lowest hover:border-[var(--brand-primary)]/45'
                  }`}
                >
                  <span
                    className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                      selected ? 'brand-bg text-white' : 'bg-light-surface-container-low brand-text'
                    }`}
                  >
                    <span className="material-symbols-outlined text-xl" aria-hidden="true">
                      {cat.icon}
                    </span>
                  </span>
                  <span className="font-headline text-label-lg text-light-on-surface">
                    {cat.title}
                  </span>
                  <span className="font-body text-label-sm text-light-on-surface-variant">
                    {cat.subtitle}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Policy Details Form */}
          <div className="rounded-2xl border border-light-outline-variant bg-light-surface-container-lowest p-5 shadow-2xs flex flex-col gap-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-sm text-light-on-surface">
                  Insurer / TPA / Organization
                </span>
                <input
                  required={payerType !== 'Self-Pay'}
                  disabled={payerType === 'Self-Pay'}
                  type="text"
                  value={payerType === 'Self-Pay' ? 'Direct Patient Account' : payerProvider}
                  onChange={(e) => {
                    setPayerProvider(e.target.value);
                    setPayerSaved(false);
                  }}
                  placeholder="e.g. Star Health & Allied Insurance"
                  className="px-4 py-3 rounded-xl border border-light-outline-variant bg-white font-body text-body-md disabled:bg-light-surface-container-low focus:outline-none focus:border-[var(--brand-primary)]"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-sm text-light-on-surface">
                  Policy / Employee / Scheme Member ID
                </span>
                <input
                  required={payerType !== 'Self-Pay'}
                  disabled={payerType === 'Self-Pay'}
                  type="text"
                  value={payerType === 'Self-Pay' ? 'Not Required (Self-Pay)' : payerPolicy}
                  onChange={(e) => {
                    setPayerPolicy(e.target.value);
                    setPayerSaved(false);
                  }}
                  placeholder="e.g. SH-9920184"
                  className="px-4 py-3 rounded-xl border border-light-outline-variant bg-white font-mono text-body-md disabled:bg-light-surface-container-low focus:outline-none focus:border-[var(--brand-primary)]"
                />
              </label>
            </div>

            {payerSaved && (
              <div className="p-4 rounded-xl bg-cat-emerald-tint border border-cat-emerald/30 text-cat-emerald font-label text-label-lg flex items-center gap-2.5">
                <span className="material-symbols-outlined" aria-hidden="true">
                  check_circle
                </span>
                <span>Payer tagging saved and linked to your active hospital visits.</span>
              </div>
            )}

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                className="px-6 py-3 rounded-xl brand-bg text-white font-label text-title-md hover:opacity-95 cursor-pointer shadow-sm"
              >
                Save Payer Tagging
              </button>
            </div>
          </div>
        </form>
      )}
    </KioskServiceShell>
  );
}
