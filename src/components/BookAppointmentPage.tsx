import { useEffect, useMemo, useState } from 'react';
import {
  AppointmentRecord,
  Doctor,
  LanguageCode,
  PatientRecord,
  QueueToken,
  ServiceId,
  TRANSLATIONS,
} from '../data/kioskData';
import {
  BookingStep,
  DayOption,
  PaymentMethod,
  PaymentReceipt,
  SlotPeriod,
  SpecialtyViewMode,
  TimeSlotOption,
  buildUpcomingDays,
  createConfirmedBooking,
  filterDoctorsBySpecialty,
  formatIsoDate,
  generateTenMinuteSlots,
  getSpecialtiesWithCounts,
  getSpecialtyMeta,
  groupSlotsByPeriod,
} from '../utils/appointment';
import { KioskPaymentStep } from './KioskPaymentStep';
import { KioskQuickLoginModal } from './KioskQuickLoginModal';
import { ServiceIcon } from './ServiceIcons';

interface BookAppointmentPageProps {
  language: LanguageCode;
  patients: PatientRecord[];
  doctors: Doctor[];
  appointments: AppointmentRecord[];
  initialPatientUhid?: string | null;
  preselectedDoctorId?: string | null;
  onBackHome: () => void;
  onGoBack?: () => void;
  onEndSession?: () => void;
  onLoginPatient?: (uhid: string) => void;
  onRegisterPatient?: (patient: PatientRecord) => void;
  onBookAppointment: (apt: AppointmentRecord, token: QueueToken) => void;
  onContinueToService: (serviceId: ServiceId) => void;
  onNotify: (message: string) => void;
}

const BOOKING_STEPS: { step: BookingStep; title: string; subtitle: string }[] = [
  { step: 1, title: 'Select Specialty', subtitle: 'Choose department' },
  { step: 2, title: 'Select Doctor', subtitle: 'Pick specialist & OPD' },
  { step: 3, title: 'Date & 10-Min Slot', subtitle: 'Today, tomorrow & more' },
  { step: 4, title: 'Confirm & Pay', subtitle: 'UPI QR or Card' },
];

export function BookAppointmentPage({
  language,
  patients,
  doctors,
  appointments,
  initialPatientUhid,
  preselectedDoctorId,
  onBackHome,
  onGoBack,
  onEndSession,
  onLoginPatient,
  onRegisterPatient,
  onBookAppointment,
  onContinueToService,
  onNotify,
}: BookAppointmentPageProps) {
  const t = TRANSLATIONS[language];
  const serviceCopy = t.services['book-appointment'];

  const upcomingDays = useMemo(() => buildUpcomingDays(new Date(), 7), []);
  const specialties = useMemo(() => getSpecialtiesWithCounts(doctors), [doctors]);

  const preselectedDoctor = useMemo(
    () => (preselectedDoctorId ? doctors.find((d) => d.id === preselectedDoctorId) ?? null : null),
    [doctors, preselectedDoctorId]
  );

  const [selectedPatientUhid, setSelectedPatientUhid] = useState<string>(
    () => initialPatientUhid || ''
  );
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [pendingProceedToPayment, setPendingProceedToPayment] = useState(false);
  const [step, setStep] = useState<BookingStep>(() => (preselectedDoctor ? 3 : 1));
  const [viewMode, setViewMode] = useState<SpecialtyViewMode>('card');
  const [specialtySearch, setSpecialtySearch] = useState('');

  const [selectedSpecialty, setSelectedSpecialty] = useState<string | null>(
    () => preselectedDoctor?.specialty ?? null
  );
  const [selectedDoctorId, setSelectedDoctorId] = useState<string | null>(
    () => preselectedDoctor?.id ?? null
  );
  const [selectedDateIso, setSelectedDateIso] = useState<string>(() => {
    if (preselectedDoctor && !preselectedDoctor.availableToday && upcomingDays[1]) {
      return upcomingDays[1].isoDate;
    }
    return upcomingDays[0]?.isoDate ?? formatIsoDate(new Date());
  });
  const [activePeriod, setActivePeriod] = useState<'All' | SlotPeriod>('All');
  const [selectedSlot, setSelectedSlot] = useState<TimeSlotOption | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi');
  const [confirmedBooking, setConfirmedBooking] = useState<{
    appointment: AppointmentRecord;
    token: QueueToken;
    doctor: Doctor;
    slotEndTime: string;
    payment: PaymentReceipt;
  } | null>(null);

  // Sync with global header login / session end state
  useEffect(() => {
    setSelectedPatientUhid(initialPatientUhid || '');
    if (!initialPatientUhid && step === 4) {
      setStep(3);
    }
  }, [initialPatientUhid, step]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [step, confirmedBooking]);

  const activePatient = useMemo(
    () => (selectedPatientUhid ? patients.find((p) => p.uhid === selectedPatientUhid) ?? null : null),
    [patients, selectedPatientUhid]
  );

  const filteredSpecialties = useMemo(() => {
    const q = specialtySearch.trim().toLowerCase();
    if (!q) return specialties;
    return specialties.filter(
      (s) => s.name.toLowerCase().includes(q) || s.tagline.toLowerCase().includes(q)
    );
  }, [specialties, specialtySearch]);

  const doctorsForSpecialty = useMemo(
    () => filterDoctorsBySpecialty(doctors, selectedSpecialty),
    [doctors, selectedSpecialty]
  );

  const selectedDoctor = useMemo(
    () => doctors.find((d) => d.id === selectedDoctorId) ?? null,
    [doctors, selectedDoctorId]
  );

  const selectedDayMeta: DayOption = useMemo(() => {
    const preset = upcomingDays.find((d) => d.isoDate === selectedDateIso);
    if (preset) return preset;
    const [y, m, d] = selectedDateIso.split('-').map(Number);
    const parsed = new Date(y, (m || 1) - 1, d || 1);
    const label = parsed.toLocaleDateString('en-IN', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    });
    return {
      isoDate: selectedDateIso,
      label,
      shortDay: parsed.toLocaleDateString('en-IN', { weekday: 'short' }),
      dateNum: parsed.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
      isToday: false,
      isTomorrow: false,
    };
  }, [upcomingDays, selectedDateIso]);

  const allSlots = useMemo(() => {
    if (!selectedDoctor) return [];
    return generateTenMinuteSlots({
      doctor: selectedDoctor,
      isoDate: selectedDayMeta.isoDate,
      isToday: selectedDayMeta.isToday,
      existingAppointments: appointments,
      dateDisplayLabel: selectedDayMeta.label,
    });
  }, [selectedDoctor, selectedDayMeta, appointments]);

  const groupedSlots = useMemo(() => groupSlotsByPeriod(allSlots), [allSlots]);

  const availableSlotCounts = useMemo(
    () => ({
      All: allSlots.filter((s) => s.available).length,
      Morning: groupedSlots.Morning.filter((s) => s.available).length,
      Afternoon: groupedSlots.Afternoon.filter((s) => s.available).length,
      Evening: groupedSlots.Evening.filter((s) => s.available).length,
    }),
    [allSlots, groupedSlots]
  );

  const handleSelectSpecialty = (specialtyName: string) => {
    setSelectedSpecialty(specialtyName);
    if (selectedDoctor && selectedDoctor.specialty !== specialtyName) {
      setSelectedDoctorId(null);
      setSelectedSlot(null);
    }
    setStep(2);
  };

  const handleSelectDoctor = (doc: Doctor) => {
    setSelectedDoctorId(doc.id);
    setSelectedSpecialty(doc.specialty);
    setSelectedSlot(null);
    setActivePeriod('All');
    // If doctor is unavailable today, default straight to Tomorrow so patient sees open slots immediately
    if (!doc.availableToday && upcomingDays[1]) {
      setSelectedDateIso(upcomingDays[1].isoDate);
    } else if (upcomingDays[0]) {
      setSelectedDateIso(upcomingDays[0].isoDate);
    }
    setStep(3);
  };

  const handleQuickSelectDoctorSlot = (doc: Doctor, day: DayOption, slot: TimeSlotOption) => {
    setSelectedDoctorId(doc.id);
    setSelectedSpecialty(doc.specialty);
    setSelectedDateIso(day.isoDate);
    setActivePeriod('All');
    setSelectedSlot(slot);
    setStep(3);
    onNotify(`Selected ${doc.name} at ${slot.time} (${day.shortDay})`);
  };

  const handleSelectDate = (isoDate: string) => {
    setSelectedDateIso(isoDate);
    setSelectedSlot(null);
  };

  const handleProceedToPayment = () => {
    if (!selectedDoctor || !selectedSlot) {
      onNotify('Please select specialty, doctor, and a 10-minute time slot.');
      return;
    }
    if (!activePatient) {
      setPendingProceedToPayment(true);
      setShowLoginModal(true);
      onNotify('Please log in with your mobile or ABHA QR to proceed to payment.');
      return;
    }
    setStep(4);
  };

  const handleQuickLoginComplete = (patient: PatientRecord, isNew?: boolean) => {
    if (isNew) {
      onRegisterPatient?.(patient);
    }
    setSelectedPatientUhid(patient.uhid);
    onLoginPatient?.(patient.uhid);
    setShowLoginModal(false);
    if (pendingProceedToPayment && selectedDoctor && selectedSlot) {
      setPendingProceedToPayment(false);
      setStep(4);
      onNotify(`Logged in as ${patient.name} — complete payment to confirm.`);
    } else {
      setPendingProceedToPayment(false);
      onNotify(`Logged in as ${patient.name} (${patient.uhid})`);
    }
  };

  const handlePaymentSuccess = (receipt: PaymentReceipt) => {
    if (!activePatient || !selectedDoctor || !selectedSlot) return;
    const { appointment, token } = createConfirmedBooking({
      patient: activePatient,
      doctor: selectedDoctor,
      dateLabel: selectedDayMeta.label,
      slot: selectedSlot,
      existingAppointmentCount: appointments.length,
      payment: receipt,
    });
    onBookAppointment(appointment, token);
    setConfirmedBooking({
      appointment,
      token,
      doctor: selectedDoctor,
      slotEndTime: selectedSlot.endTime,
      payment: receipt,
    });
    onNotify(
      `Paid ₹${receipt.amount} (${receipt.methodLabel}) — Appointment ${appointment.id} booked!`
    );
  };

  const handleStepBack = () => {
    if (confirmedBooking) {
      (onGoBack || onBackHome)();
    } else if (step === 4) {
      setStep(3);
    } else if (step === 3) {
      setStep(2);
    } else if (step === 2) {
      setStep(1);
    } else {
      (onGoBack || onBackHome)();
    }
  };

  const handleResetBooking = () => {
    setSelectedSpecialty(null);
    setSelectedDoctorId(null);
    setSelectedSlot(null);
    setSpecialtySearch('');
    setActivePeriod('All');
    setPaymentMethod('upi');
    setSelectedDateIso(upcomingDays[0]?.isoDate ?? formatIsoDate(new Date()));
    setConfirmedBooking(null);
    setStep(1);
  };

  const activeSpecialtyMeta = selectedSpecialty ? getSpecialtyMeta(selectedSpecialty) : null;
  const canProceedSlot = Boolean(selectedDoctor && selectedSlot);
  const canJumpToPayment = Boolean(activePatient && selectedDoctor && selectedSlot);
  const periodsToRender: SlotPeriod[] =
    activePeriod === 'All' ? ['Morning', 'Afternoon', 'Evening'] : [activePeriod];

  return (
    <div className="flex-1 w-full flex flex-col lg:flex-row">
      {/* Left Branded Kiosk Rail */}
      <aside className="brand-sidebar text-light-on-primary lg:w-64 xl:w-72 shrink-0 flex flex-col justify-between relative overflow-hidden lg:rounded-r-[32px] p-gutter-lg gap-gutter-lg">
        <div
          className="absolute -top-16 -right-16 w-48 h-48 rounded-full border border-light-on-primary/15 pointer-events-none"
          aria-hidden="true"
        />
        <div
          className="hidden lg:block absolute bottom-20 left-1/2 -translate-x-1/2 w-56 h-56 rounded-full border border-light-on-primary/10 pointer-events-none"
          aria-hidden="true"
        />

        <div className="relative z-10 flex flex-col gap-5">
          {/* Top Kiosk Controls */}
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

          {/* Kiosk Screen Title */}
          <div className="flex flex-col gap-1">
            <span className="font-mono text-mono-sm text-light-on-primary/80">
              EXPRESS OPD BOOKING
            </span>
            <h1 className="font-display text-display-lg-mobile lg:text-[28px] lg:leading-[34px] text-light-on-primary">
              {serviceCopy.title}
            </h1>
            <p className="font-body text-body-md text-light-on-primary/90">
              Pick specialty, specialist &amp; 10-min OPD slot with instant token.
            </p>
          </div>

          {/* 3-Step Vertical Kiosk Stepper */}
          <nav aria-label="Booking Steps" className="hidden lg:flex flex-col gap-2.5 pt-1">
            {BOOKING_STEPS.map((item) => {
              const isCompleted = confirmedBooking !== null || step > item.step;
              const isCurrent = confirmedBooking === null && step === item.step;
              const canJump =
                confirmedBooking === null &&
                (item.step === 1 ||
                  (item.step === 2 && Boolean(selectedSpecialty)) ||
                  (item.step === 3 && Boolean(selectedDoctor)) ||
                  (item.step === 4 && canJumpToPayment));

              return (
                <button
                  key={item.step}
                  type="button"
                  disabled={!canJump}
                  aria-current={isCurrent ? 'step' : undefined}
                  onClick={() => {
                    if (canJump) setStep(item.step);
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

        {/* Bottom Kiosk Info + End Session */}
        <div className="hidden lg:flex flex-col gap-3 relative z-10 pt-4 border-t border-light-on-primary/15">
          <div className="rounded-xl bg-light-surface-container-lowest/10 border border-light-on-primary/15 p-3 flex items-center justify-between">
            <div>
              <span className="font-mono text-label-sm text-light-on-primary block">
                10-Min OPD Slots
              </span>
              <span className="font-body text-[11px] text-light-on-primary/80">
                Instant confirmation &amp; slip
              </span>
            </div>
            <span className="material-symbols-outlined text-2xl text-light-on-primary/90" aria-hidden="true">
              schedule
            </span>
          </div>

          {activePatient ? (
            <button
              type="button"
              onClick={() => {
                handleResetBooking();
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
            <button
              type="button"
              onClick={() => {
                setPendingProceedToPayment(false);
                setShowLoginModal(true);
              }}
              className="w-full py-2.5 px-4 rounded-xl bg-white hover:bg-white/90 text-light-on-surface font-label text-label-lg flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-xs"
            >
              <span className="material-symbols-outlined text-title-md brand-text" aria-hidden="true">
                login
              </span>
              <span>Patient Login</span>
            </button>
          )}
        </div>
      </aside>

      {/* Main Right Kiosk Booking Workspace */}
      <main className="flex-1 p-gutter-md md:p-gutter-lg xl:p-gutter-xl flex flex-col gap-5 w-full max-w-[1440px] mx-auto">
        {/* Top Workspace Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-light-outline-variant">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-cat-blue-tint border border-cat-blue/25 flex items-center justify-center shrink-0">
              <ServiceIcon id="book-appointment" />
            </div>
            <div>
              <div className="flex items-center gap-2 text-label-sm text-light-on-surface-variant font-label">
                <span>Book Appointment</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono brand-text tabular-nums">
                  {confirmedBooking ? 'Booking Confirmed & Paid' : `Step ${step} of 4`}
                </span>
              </div>
              <h2 className="font-headline text-headline-md md:text-headline-lg text-light-on-surface leading-tight">
                {confirmedBooking
                  ? 'Appointment Confirmed — Paid OPD Slip Ready'
                  : step === 1
                  ? 'Choose a Medical Specialty'
                  : step === 2
                  ? `Select ${selectedSpecialty} Specialist`
                  : step === 3
                  ? 'Pick Date & 10-Minute Slot'
                  : 'Complete Payment (UPI QR or Card)'}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Step 1: Card / List View Toggle */}
            {!confirmedBooking && step === 1 && (
              <div
                className="inline-flex rounded-xl border border-light-outline-variant bg-light-surface-container-low p-1"
                role="group"
                aria-label="Specialty View Mode"
              >
                <button
                  type="button"
                  aria-pressed={viewMode === 'card'}
                  onClick={() => setViewMode('card')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg font-label text-label-sm cursor-pointer transition-colors ${
                    viewMode === 'card'
                      ? 'brand-bg text-white shadow-xs'
                      : 'text-light-on-surface-variant hover:text-light-on-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    grid_view
                  </span>
                  <span>Card View</span>
                </button>
                <button
                  type="button"
                  aria-pressed={viewMode === 'list'}
                  onClick={() => setViewMode('list')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg font-label text-label-sm cursor-pointer transition-colors ${
                    viewMode === 'list'
                      ? 'brand-bg text-white shadow-xs'
                      : 'text-light-on-surface-variant hover:text-light-on-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    view_list
                  </span>
                  <span>List View</span>
                </button>
              </div>
            )}

            {!confirmedBooking && (
              <button
                type="button"
                onClick={handleResetBooking}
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
        {!confirmedBooking && (
          <div className="grid grid-cols-3 gap-2 lg:hidden" aria-label="Booking progress">
            {BOOKING_STEPS.map((item) => {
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
            ACTIVE 3-STEP WORKSPACE + ALWAYS-VISIBLE RIGHT BOOKING DETAILS SIDEBAR
            ===================================================================== */}
        {!confirmedBooking ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* LEFT 8 COLS: Interactive Step Canvas */}
            <div className="lg:col-span-8 flex flex-col gap-4">
              {/* STEP 1: SPECIALTIES WITH ICONS (CARD OR LIST VIEW) */}
              {step === 1 && (
                <div className="flex flex-col gap-4">
                  {/* Compact Touch Search Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="relative flex-1 min-w-[220px]">
                      <span
                        className="material-symbols-outlined text-title-lg text-light-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      >
                        search
                      </span>
                      <input
                        type="text"
                        aria-label="Search specialty"
                        placeholder="Search specialty (e.g. Cardiology, Ortho, ENT)..."
                        value={specialtySearch}
                        onChange={(e) => setSpecialtySearch(e.target.value)}
                        className="w-full pl-11 pr-10 py-3 rounded-xl border border-light-outline-variant bg-light-surface-container-lowest text-body-md text-light-on-surface shadow-xs focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]"
                      />
                      {specialtySearch && (
                        <button
                          type="button"
                          onClick={() => setSpecialtySearch('')}
                          aria-label="Clear search"
                          className="absolute right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-light-surface-container hover:bg-light-surface-container-high flex items-center justify-center text-light-on-surface-variant cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-label-lg" aria-hidden="true">
                            close
                          </span>
                        </button>
                      )}
                    </div>
                    <span className="font-mono text-label-sm px-3 py-2 rounded-xl bg-light-surface-container-low border border-light-outline-variant text-light-on-surface-variant">
                      {filteredSpecialties.length} Departments Online
                    </span>
                  </div>

                  {viewMode === 'card' ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {filteredSpecialties.map((spec) => {
                        const isSelected = selectedSpecialty === spec.name;
                        const specDoctors = filterDoctorsBySpecialty(doctors, spec.name);
                        return (
                          <button
                            key={spec.name}
                            type="button"
                            onClick={() => handleSelectSpecialty(spec.name)}
                            className={`kiosk-card group relative overflow-hidden text-left rounded-2xl p-5 border-2 transition-all cursor-pointer flex flex-col justify-between gap-4 ${
                              isSelected
                                ? 'border-[var(--brand-primary)] bg-[var(--brand-tint)]/55 shadow-md'
                                : 'border-light-outline-variant/90 bg-light-surface-container-lowest hover:border-[var(--brand-primary)]/70 hover:shadow-md'
                            }`}
                          >
                            {/* Subtle Ambient Corner Glow */}
                            <div
                              className={`absolute -top-10 -right-10 w-28 h-28 rounded-full ${spec.tintClass} opacity-65 pointer-events-none transition-transform duration-300 group-hover:scale-125`}
                              aria-hidden="true"
                            />

                            <div className="relative z-10 flex items-start gap-4">
                              <div
                                className={`w-14 h-14 rounded-2xl ${spec.tintClass} ${spec.iconColorClass} border border-white shadow-xs flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105`}
                              >
                                <span
                                  className="material-symbols-outlined text-3xl"
                                  aria-hidden="true"
                                >
                                  {spec.icon}
                                </span>
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between gap-2">
                                  <h3 className="font-headline text-title-lg text-light-on-surface truncate">
                                    {spec.name}
                                  </h3>
                                  {spec.availableTodayCount > 0 && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-cat-emerald-tint text-cat-emerald font-label text-[11px] shrink-0">
                                      <span className="w-1.5 h-1.5 rounded-full bg-cat-emerald" />
                                      <span>Today</span>
                                    </span>
                                  )}
                                </div>
                                <p className="font-body text-body-md text-light-on-surface-variant line-clamp-2 mt-1">
                                  {spec.tagline}
                                </p>
                              </div>
                            </div>

                            {/* Bottom Strip: Overlapping Doctor Portraits + Fee + Arrow */}
                            <div className="relative z-10 pt-3 border-t border-light-outline-variant/70 flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div className="flex -space-x-2 shrink-0">
                                  {specDoctors.slice(0, 3).map((d) => (
                                    <img
                                      key={d.id}
                                      src={d.photoUrl}
                                      alt={d.name}
                                      referrerPolicy="no-referrer"
                                      className="w-7 h-7 rounded-full object-cover object-top border-2 border-white shadow-xs"
                                    />
                                  ))}
                                </div>
                                <span className="font-label text-label-sm text-light-on-surface-variant truncate">
                                  {spec.doctorCount} {spec.doctorCount === 1 ? 'Specialist' : 'Specialists'} ·{' '}
                                  <strong className="font-mono text-light-on-surface">₹{spec.minFee}+</strong>
                                </span>
                              </div>

                              <span className="w-8 h-8 rounded-full bg-light-surface-container-low group-hover:bg-[var(--brand-primary)] text-light-on-surface-variant group-hover:text-white flex items-center justify-center transition-colors shrink-0">
                                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                                  arrow_forward
                                </span>
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    /* Modern List View */
                    <div className="rounded-2xl border border-light-outline-variant bg-light-surface-container-lowest divide-y divide-light-outline-variant overflow-hidden shadow-xs">
                      {filteredSpecialties.map((spec) => {
                        const isSelected = selectedSpecialty === spec.name;
                        const specDoctors = filterDoctorsBySpecialty(doctors, spec.name);
                        return (
                          <button
                            key={spec.name}
                            type="button"
                            onClick={() => handleSelectSpecialty(spec.name)}
                            className={`w-full text-left px-4 sm:px-5 py-4 flex items-center justify-between gap-4 cursor-pointer transition-colors ${
                              isSelected
                                ? 'bg-[var(--brand-tint)]/70'
                                : 'hover:bg-light-surface-container-low'
                            }`}
                          >
                            <div className="flex items-center gap-3.5 min-w-0">
                              <div
                                className={`w-12 h-12 rounded-xl ${spec.tintClass} ${spec.iconColorClass} flex items-center justify-center shrink-0`}
                              >
                                <span
                                  className="material-symbols-outlined text-2xl"
                                  aria-hidden="true"
                                >
                                  {spec.icon}
                                </span>
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="font-headline text-title-md text-light-on-surface truncate">
                                    {spec.name}
                                  </span>
                                  {spec.availableTodayCount > 0 && (
                                    <span className="font-label text-[11px] px-2 py-0.5 rounded-full bg-cat-emerald-tint text-cat-emerald">
                                      Today Open
                                    </span>
                                  )}
                                </div>
                                <span className="font-body text-label-sm text-light-on-surface-variant block truncate">
                                  {spec.tagline}
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center gap-3.5 shrink-0">
                              <div className="hidden sm:flex -space-x-2">
                                {specDoctors.slice(0, 2).map((d) => (
                                  <img
                                    key={d.id}
                                    src={d.photoUrl}
                                    alt={d.name}
                                    referrerPolicy="no-referrer"
                                    className="w-7 h-7 rounded-full object-cover object-top border-2 border-white"
                                  />
                                ))}
                              </div>
                              <div className="hidden sm:flex flex-col items-end">
                                <span className="font-mono text-label-sm text-light-on-surface">
                                  {spec.doctorCount} {spec.doctorCount === 1 ? 'Doctor' : 'Doctors'}
                                </span>
                                <span className="font-mono text-label-sm text-cat-emerald">
                                  From ₹{spec.minFee}
                                </span>
                              </div>
                              <span className="px-3.5 py-2 rounded-xl brand-bg text-white font-label text-label-sm inline-flex items-center gap-1">
                                <span>Select</span>
                                <span className="material-symbols-outlined text-label-lg" aria-hidden="true">
                                  chevron_right
                                </span>
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {filteredSpecialties.length === 0 && (
                    <div className="rounded-2xl border border-light-outline-variant bg-light-surface-container-lowest p-8 text-center">
                      <p className="font-headline text-title-md text-light-on-surface">
                        No specialty matched “{specialtySearch}”
                      </p>
                      <button
                        type="button"
                        onClick={() => setSpecialtySearch('')}
                        className="mt-3 px-4 py-2 rounded-lg brand-bg text-white font-label text-label-sm cursor-pointer"
                      >
                        Show All Specialties
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* STEP 2: CREATIVE MODERN SPECIALIST SELECTION */}
              {step === 2 && (
                <div className="flex flex-col gap-5">
                  {/* Department Hero Banner */}
                  <div className="brand-sidebar relative overflow-hidden rounded-2xl p-5 sm:p-6 text-white shadow-sm flex flex-wrap items-center justify-between gap-4">
                    <div
                      className="absolute -right-6 -bottom-10 opacity-10 pointer-events-none select-none"
                      aria-hidden="true"
                    >
                      <span className="material-symbols-outlined text-[140px]">
                        {activeSpecialtyMeta?.icon || 'medical_services'}
                      </span>
                    </div>
                    <div
                      className="absolute top-0 right-36 w-40 h-40 rounded-full bg-white/5 blur-xl pointer-events-none"
                      aria-hidden="true"
                    />

                    <div className="relative z-10 flex items-center gap-4 min-w-0">
                      {activeSpecialtyMeta && (
                        <div className="w-14 h-14 rounded-2xl bg-white/15 border border-white/25 backdrop-blur-xs flex items-center justify-center shrink-0">
                          <span className="material-symbols-outlined text-3xl text-white" aria-hidden="true">
                            {activeSpecialtyMeta.icon}
                          </span>
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[11px] uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-white/15 border border-white/20 text-white/95">
                            {doctorsForSpecialty.length}{' '}
                            {doctorsForSpecialty.length === 1 ? 'Specialist Online' : 'Specialists Online'}
                          </span>
                          <span className="font-mono text-[11px] text-white/80">
                            · 10-Min OPD Slots
                          </span>
                        </div>
                        <h3 className="font-headline text-headline-md text-white mt-1 leading-tight">
                          {selectedSpecialty} Department
                        </h3>
                        <p className="font-body text-body-md text-white/85 mt-0.5">
                          {activeSpecialtyMeta?.tagline || 'Choose your specialist or tap an instant 10-minute slot below.'}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="relative z-10 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white text-light-on-surface hover:bg-white/90 font-label text-label-sm shadow-xs cursor-pointer whitespace-nowrap"
                    >
                      <span className="material-symbols-outlined text-title-md brand-text" aria-hidden="true">
                        swap_horiz
                      </span>
                      <span>Change Specialty</span>
                    </button>
                  </div>

                  {/* Modern Elevated Specialist Cards */}
                  <div className="flex flex-col gap-4">
                    {doctorsForSpecialty.map((doc) => {
                      const isSelected = selectedDoctorId === doc.id;
                      const previewDay =
                        !doc.availableToday && upcomingDays[1] ? upcomingDays[1] : upcomingDays[0];
                      const quickSlots = previewDay
                        ? generateTenMinuteSlots({
                            doctor: doc,
                            isoDate: previewDay.isoDate,
                            isToday: previewDay.isToday,
                            existingAppointments: appointments,
                            dateDisplayLabel: previewDay.label,
                          })
                            .filter((s) => s.available)
                            .slice(0, 3)
                        : [];

                      return (
                        <div
                          key={doc.id}
                          className={`group relative overflow-hidden rounded-2xl border-2 transition-all bg-light-surface-container-lowest shadow-xs hover:shadow-md ${
                            isSelected
                              ? 'border-[var(--brand-primary)] ring-2 ring-[var(--brand-primary)]/15'
                              : 'border-light-outline-variant/90 hover:border-[var(--brand-primary)]/60'
                          }`}
                        >
                          {/* Subtle Left Brand Accent Rail */}
                          <div
                            className={`absolute left-0 top-0 bottom-0 w-1.5 transition-colors ${
                              isSelected
                                ? 'brand-bg'
                                : 'bg-light-outline-variant/50 group-hover:bg-[var(--brand-primary)]'
                            }`}
                            aria-hidden="true"
                          />

                          <div className="p-5 pl-6 flex flex-col xl:flex-row xl:items-stretch justify-between gap-4">
                            {/* Left: Portrait + Credentials + Quick Slots */}
                            <div className="flex flex-col sm:flex-row items-start gap-4 flex-1 min-w-0">
                              <div className="relative w-24 h-28 rounded-2xl overflow-hidden border-2 border-white ring-1 ring-light-outline-variant shadow-sm bg-light-surface-container-low shrink-0">
                                <img
                                  src={doc.photoUrl}
                                  alt={doc.name}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
                                />
                                <span
                                  className={`absolute bottom-1.5 left-1.5 right-1.5 text-center font-mono text-[10px] py-0.5 rounded-md backdrop-blur-xs text-white ${
                                    doc.availableToday ? 'bg-cat-emerald/90' : 'bg-cat-amber/95'
                                  }`}
                                >
                                  {doc.availableToday ? '● Today' : 'Next: Tmrw'}
                                </span>
                              </div>

                              <div className="flex-1 min-w-0 flex flex-col gap-2">
                                <div>
                                  <div className="flex flex-wrap items-center gap-2">
                                    <h3 className="font-headline text-headline-md text-light-on-surface leading-tight">
                                      {doc.name}
                                    </h3>
                                    <span className="font-mono text-[11px] px-2.5 py-0.5 rounded-full bg-[var(--brand-tint)] brand-text font-medium">
                                      {doc.experienceYears} Yrs Exp
                                    </span>
                                  </div>
                                  <p className="font-body text-body-md text-light-on-surface-variant mt-0.5">
                                    {doc.qualification}
                                  </p>
                                </div>

                                {/* Scannable Info Chips */}
                                <div className="flex flex-wrap items-center gap-2 text-label-sm">
                                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-light-surface-container-low border border-light-outline-variant/80 text-light-on-surface">
                                    <span className="material-symbols-outlined text-title-md brand-text" aria-hidden="true">
                                      meeting_room
                                    </span>
                                    <span>
                                      <strong>{doc.opdRoom}</strong> · {doc.floor}
                                    </span>
                                  </span>
                                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-light-surface-container-low border border-light-outline-variant/80 text-light-on-surface-variant">
                                    <span className="material-symbols-outlined text-title-md text-cat-blue" aria-hidden="true">
                                      translate
                                    </span>
                                    <span>{doc.languages.join(', ')}</span>
                                  </span>
                                </div>

                                {/* Instant 1-Tap Quick 10-Min Slots Preview */}
                                {quickSlots.length > 0 && previewDay && (
                                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                                    <span className="font-label text-[11px] text-light-on-surface-variant mr-0.5 inline-flex items-center gap-0.5 whitespace-nowrap">
                                      <span className="material-symbols-outlined text-label-lg text-cat-emerald" aria-hidden="true">
                                        bolt
                                      </span>
                                      <span>{previewDay.shortDay}:</span>
                                    </span>
                                    {quickSlots.map((slot) => (
                                      <button
                                        key={slot.time}
                                        type="button"
                                        onClick={() =>
                                          handleQuickSelectDoctorSlot(doc, previewDay, slot)
                                        }
                                        className="px-2 py-1 rounded-lg border border-[var(--brand-primary)]/35 bg-[var(--brand-tint)]/45 hover:bg-[var(--brand-primary)] hover:text-white font-mono text-[11px] brand-text transition-colors cursor-pointer whitespace-nowrap"
                                      >
                                        {slot.time}
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* Right: Elevated Fee + Primary Action Box */}
                            <div className="xl:w-44 shrink-0 rounded-xl bg-light-surface-container-low/80 border border-light-outline-variant/70 p-3.5 flex sm:flex-row xl:flex-col items-center xl:items-stretch justify-between gap-3">
                              <div className="text-left xl:text-center">
                                <span className="font-label text-[11px] uppercase tracking-wider text-light-on-surface-variant block">
                                  OPD Consultation
                                </span>
                                <span className="font-mono text-headline-lg text-light-on-surface tabular-nums block leading-tight mt-0.5">
                                  ₹{doc.fee}
                                </span>
                                <span className="font-body text-[11px] text-cat-emerald block mt-0.5">
                                  10-Min Slot
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleSelectDoctor(doc)}
                                className="px-3.5 py-2.5 rounded-xl brand-bg text-white font-label text-label-lg hover:opacity-95 cursor-pointer inline-flex items-center justify-center gap-1.5 whitespace-nowrap shadow-sm active:scale-[0.98]"
                              >
                                <span>Book Slot</span>
                                <span className="material-symbols-outlined text-title-md shrink-0" aria-hidden="true">
                                  arrow_forward
                                </span>
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Quick Switch Other Popular Specialties Footer */}
                  <div className="rounded-2xl border border-dashed border-light-outline-variant bg-light-surface-container-low/65 p-4 flex flex-col gap-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-label text-label-sm text-light-on-surface-variant">
                        Looking for a different department? Quick switch:
                      </span>
                      <button
                        type="button"
                        onClick={() => setStep(1)}
                        className="font-label text-label-sm brand-text hover:underline cursor-pointer"
                      >
                        View All {specialties.length}
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {specialties
                        .filter((s) => s.name !== selectedSpecialty)
                        .slice(0, 5)
                        .map((other) => (
                          <button
                            key={other.name}
                            type="button"
                            onClick={() => handleSelectSpecialty(other.name)}
                            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-light-outline-variant hover:border-[var(--brand-primary)] hover:bg-[var(--brand-tint)]/40 font-label text-label-sm text-light-on-surface transition-colors cursor-pointer"
                          >
                            <span
                              className={`material-symbols-outlined text-title-md ${other.iconColorClass}`}
                              aria-hidden="true"
                            >
                              {other.icon}
                            </span>
                            <span>{other.name}</span>
                          </button>
                        ))}
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 3: MODERN DATE & 10-MINUTE SLOT STAGE */}
              {step === 3 && selectedDoctor && (
                <div className="flex flex-col gap-4">
                  {/* Elevated Doctor Mini-Hero Strip */}
                  <div className="rounded-2xl bg-gradient-to-r from-[var(--brand-tint)]/80 via-light-surface-container-lowest to-light-surface-container-lowest border border-[var(--brand-primary)]/25 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-14 h-14 rounded-2xl overflow-hidden border-2 border-white ring-1 ring-[var(--brand-primary)]/30 bg-white shadow-xs shrink-0">
                        <img
                          src={selectedDoctor.photoUrl}
                          alt={selectedDoctor.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover object-top"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-headline text-title-lg text-light-on-surface truncate">
                            {selectedDoctor.name}
                          </span>
                          <span className="font-mono text-[11px] px-2 py-0.5 rounded-md bg-white border border-light-outline-variant brand-text">
                            {selectedDoctor.opdRoom}
                          </span>
                        </div>
                        <span className="font-body text-label-sm text-light-on-surface-variant block truncate mt-0.5">
                          {selectedDoctor.specialty} · {selectedDoctor.qualification} · ₹{selectedDoctor.fee}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-light-outline-variant bg-white hover:bg-light-surface-container font-label text-label-sm brand-text cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        swap_horiz
                      </span>
                      <span>Change Doctor</span>
                    </button>
                  </div>

                  {/* Date Selector: Today, Tomorrow, Next 5 Days + Custom Date */}
                  <div className="rounded-2xl border border-light-outline-variant bg-light-surface-container-lowest p-5 shadow-xs flex flex-col gap-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="font-headline text-title-md text-light-on-surface">
                          1. Select Consultation Day
                        </h3>
                        <p className="font-body text-label-sm text-light-on-surface-variant">
                          Book for Today, Tomorrow, or any upcoming day
                        </p>
                      </div>
                      <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-light-outline-variant bg-light-surface-container-low hover:border-[var(--brand-primary)] font-label text-label-sm text-light-on-surface cursor-pointer">
                        <span className="material-symbols-outlined text-title-md brand-text" aria-hidden="true">
                          calendar_month
                        </span>
                        <span>Other Date:</span>
                        <input
                          type="date"
                          aria-label="Pick custom appointment date"
                          min={upcomingDays[0]?.isoDate}
                          value={selectedDateIso}
                          onChange={(e) => {
                            if (e.target.value) handleSelectDate(e.target.value);
                          }}
                          className="bg-transparent font-mono text-label-sm focus:outline-none cursor-pointer"
                        />
                      </label>
                    </div>

                    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-7 gap-2.5">
                      {upcomingDays.map((day) => {
                        const isSelected = selectedDateIso === day.isoDate;
                        const docOffToday = day.isToday && !selectedDoctor.availableToday;
                        const [dayNumber, monthShort] = day.dateNum.split(' ');
                        return (
                          <button
                            key={day.isoDate}
                            type="button"
                            onClick={() => handleSelectDate(day.isoDate)}
                            className={`rounded-2xl py-3 px-2 border-2 text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5 ${
                              isSelected
                                ? 'brand-bg text-white border-transparent shadow-md -translate-y-0.5'
                                : 'bg-light-surface-container-low/70 text-light-on-surface border-light-outline-variant hover:border-[var(--brand-primary)] hover:bg-[var(--brand-tint)]/35'
                            }`}
                          >
                            <span
                              className={`font-label text-[11px] uppercase tracking-wide ${
                                isSelected ? 'text-white/90' : 'text-light-on-surface-variant'
                              }`}
                            >
                              {day.shortDay === 'Tomorrow' ? 'Tmrw' : day.shortDay}
                            </span>
                            <span className="font-mono text-title-lg font-semibold leading-tight">
                              {dayNumber}
                            </span>
                            <span
                              className={`font-mono text-[11px] ${
                                isSelected ? 'text-white/80' : 'text-light-on-surface-variant'
                              }`}
                            >
                              {monthShort}
                            </span>
                            {docOffToday && (
                              <span
                                className={`text-[10px] font-label mt-0.5 ${
                                  isSelected ? 'text-amber-200' : 'text-cat-amber'
                                }`}
                              >
                                Full
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 10-Minute Interval Slot Picker */}
                  <div className="rounded-2xl border border-light-outline-variant bg-light-surface-container-lowest p-5 shadow-xs flex flex-col gap-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-headline text-title-md text-light-on-surface">
                            2. Select 10-Minute Time Slot
                          </h3>
                          <span className="font-mono text-[11px] px-2.5 py-0.5 rounded-full bg-cat-blue-tint text-cat-blue font-medium">
                            10 MIN SLOTS
                          </span>
                        </div>
                        <p className="font-body text-label-sm text-light-on-surface-variant">
                          Showing slots for <strong>{selectedDayMeta.label}</strong> ({availableSlotCounts.All}{' '}
                          open)
                        </p>
                      </div>

                      {/* Period Filter Tabs */}
                      <div className="flex flex-wrap gap-1.5">
                        {(['All', 'Morning', 'Afternoon', 'Evening'] as const).map((period) => (
                          <button
                            key={period}
                            type="button"
                            onClick={() => setActivePeriod(period)}
                            className={`px-3 py-1.5 rounded-xl border font-label text-label-sm cursor-pointer transition-colors ${
                              activePeriod === period
                                ? 'brand-bg text-white border-transparent shadow-xs'
                                : 'bg-light-surface-container-low text-light-on-surface border-light-outline-variant hover:border-[var(--brand-primary)]'
                            }`}
                          >
                            {period} ({availableSlotCounts[period]})
                          </button>
                        ))}
                      </div>
                    </div>

                    {availableSlotCounts.All === 0 ? (
                      <div className="rounded-xl bg-cat-amber-tint/60 border border-cat-amber/35 p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                        <div>
                          <p className="font-headline text-title-md text-light-on-surface">
                            No OPD slots available for {selectedDoctor.name} on {selectedDayMeta.label}
                          </p>
                          <p className="font-body text-body-md text-light-on-surface-variant">
                            Tap below to switch directly to Tomorrow’s open 10-minute slots.
                          </p>
                        </div>
                        {upcomingDays[1] && (
                          <button
                            type="button"
                            onClick={() => handleSelectDate(upcomingDays[1].isoDate)}
                            className="px-5 py-2.5 rounded-xl brand-bg text-white font-label text-label-lg cursor-pointer whitespace-nowrap"
                          >
                            View Tomorrow’s Slots
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="flex flex-col gap-4">
                        {periodsToRender.map((period) => {
                          const periodSlots = groupedSlots[period];
                          const periodStyle =
                            period === 'Morning'
                              ? { icon: 'wb_sunny', badge: 'bg-cat-amber-tint text-cat-amber' }
                              : period === 'Afternoon'
                              ? { icon: 'light_mode', badge: 'bg-cat-blue-tint text-cat-blue' }
                              : { icon: 'nights_stay', badge: 'bg-cat-violet-tint text-cat-violet' };
                          return (
                            <div key={period} className="flex flex-col gap-2.5">
                              <div className="flex items-center justify-between">
                                <span className="inline-flex items-center gap-2 font-label text-label-sm text-light-on-surface">
                                  <span
                                    className={`w-7 h-7 rounded-lg ${periodStyle.badge} flex items-center justify-center`}
                                  >
                                    <span
                                      className="material-symbols-outlined text-title-md"
                                      aria-hidden="true"
                                    >
                                      {periodStyle.icon}
                                    </span>
                                  </span>
                                  <span>{period} OPD</span>
                                </span>
                                <span className="font-mono text-[11px] px-2 py-0.5 rounded-md bg-light-surface-container-low text-light-on-surface-variant">
                                  {availableSlotCounts[period]} open
                                </span>
                              </div>

                              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
                                {periodSlots.map((slot) => {
                                  const isPicked =
                                    selectedSlot?.time === slot.time &&
                                    selectedSlot?.minutesFromMidnight === slot.minutesFromMidnight;
                                  return (
                                    <button
                                      key={slot.time}
                                      type="button"
                                      disabled={!slot.available}
                                      aria-pressed={isPicked}
                                      onClick={() => setSelectedSlot(slot)}
                                      className={`py-2.5 px-2 rounded-xl border-2 font-mono text-label-sm tabular-nums transition-all text-center ${
                                        !slot.available
                                          ? 'bg-light-surface-container text-light-on-surface-variant/45 border-light-outline-variant/50 line-through cursor-not-allowed'
                                          : isPicked
                                          ? 'brand-bg text-white border-transparent shadow-md ring-2 ring-[var(--brand-primary)]/30 scale-[1.03] cursor-pointer'
                                          : 'bg-white text-light-on-surface border-light-outline-variant hover:border-[var(--brand-primary)] hover:bg-[var(--brand-tint)]/50 hover:-translate-y-0.5 cursor-pointer'
                                      }`}
                                    >
                                      {slot.time}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}

                        {/* Slot Legend */}
                        <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-light-outline-variant text-label-sm text-light-on-surface-variant">
                          <span className="inline-flex items-center gap-1.5">
                            <span className="w-3 h-3 rounded bg-white border border-light-outline-variant inline-block" />
                            <span>Available (10 min)</span>
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <span className="w-3 h-3 rounded brand-bg inline-block" />
                            <span>Selected Slot</span>
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <span className="w-3 h-3 rounded bg-light-surface-container border border-light-outline-variant/50 inline-block" />
                            <span>Booked</span>
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* STEP 4: KIOSK PAYMENT CHECKOUT (SCAN BY UPI OR CARD) */}
              {step === 4 && selectedDoctor && activePatient && selectedSlot && (
                <KioskPaymentStep
                  amount={selectedDoctor.fee}
                  doctor={selectedDoctor}
                  patient={activePatient}
                  dateLabel={selectedDayMeta.label}
                  slotTime={selectedSlot.time}
                  paymentMethod={paymentMethod}
                  onChangePaymentMethod={setPaymentMethod}
                  onPaymentSuccess={handlePaymentSuccess}
                  onBackToSlots={() => setStep(3)}
                  onNotify={onNotify}
                />
              )}
            </div>

            {/* RIGHT 4 COLS: LIVE BOOKING DETAILS SUMMARY SIDEBAR */}
            <aside
              aria-label="Live Booking Summary"
              className="lg:col-span-4 lg:sticky lg:top-20 rounded-2xl border-2 border-light-outline-variant bg-light-surface-container-lowest p-5 shadow-sm flex flex-col gap-4"
            >
              <div className="flex items-center justify-between pb-3 border-b border-light-outline-variant">
                <div>
                  <span className="font-mono text-label-sm brand-text block">LIVE SUMMARY</span>
                  <h3 className="font-headline text-title-lg text-light-on-surface">
                    Booking Details
                  </h3>
                </div>
                <span className="w-10 h-10 rounded-xl brand-logo-badge flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                    event_note
                  </span>
                </span>
              </div>

              {/* Patient Profile / Guest Status Card */}
              <div
                className={`rounded-xl border p-3.5 flex flex-col gap-1.5 ${
                  activePatient
                    ? 'bg-light-surface-container-low border-light-outline-variant'
                    : 'bg-cat-amber-tint/40 border-cat-amber/35'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    Patient Profile
                  </span>
                  {activePatient ? (
                    <span className="inline-flex items-center gap-1 font-mono text-[10px] px-2 py-0.5 rounded-full bg-cat-emerald-tint text-cat-emerald">
                      <span className="w-1.5 h-1.5 rounded-full bg-cat-emerald" aria-hidden="true" />
                      LOGGED IN
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 font-mono text-[10px] px-2 py-0.5 rounded-full bg-white border border-cat-amber/35 text-cat-amber">
                      GUEST MODE
                    </span>
                  )}
                </div>

                {activePatient ? (
                  <>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-headline text-title-md text-light-on-surface truncate">
                        {activePatient.name}
                      </span>
                      <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-white border border-light-outline-variant brand-text shrink-0">
                        {activePatient.uhid}
                      </span>
                    </div>
                    {patients.length > 1 && (
                      <select
                        aria-label="Switch Patient"
                        value={activePatient.uhid}
                        onChange={(e) => {
                          setSelectedPatientUhid(e.target.value);
                          onLoginPatient?.(e.target.value);
                        }}
                        className="mt-1 px-2.5 py-1.5 rounded-lg border border-light-outline-variant bg-white font-label text-label-sm text-light-on-surface cursor-pointer"
                      >
                        {patients.map((p) => (
                          <option key={p.uhid} value={p.uhid}>
                            {p.name} ({p.uhid})
                          </option>
                        ))}
                      </select>
                    )}
                  </>
                ) : (
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-headline text-title-md text-light-on-surface">
                        Browsing as Guest
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setPendingProceedToPayment(false);
                          setShowLoginModal(true);
                        }}
                        className="px-3 py-1 rounded-lg brand-bg text-white font-label text-[11px] hover:opacity-95 cursor-pointer shrink-0 inline-flex items-center gap-1"
                      >
                        <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                          login
                        </span>
                        <span>Login Now</span>
                      </button>
                    </div>
                    <span className="font-body text-[11px] text-light-on-surface-variant leading-snug">
                      Explore doctors &amp; pick any 10-min slot freely — login is only needed before payment.
                    </span>
                  </div>
                )}
              </div>

              {/* Live Progressive Selection Breakdown */}
              <div className="flex flex-col gap-3">
                {/* 1. Specialty */}
                <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-light-outline-variant/70">
                  <div className="min-w-0">
                    <span className="font-label text-label-sm text-light-on-surface-variant block">
                      1. Specialty
                    </span>
                    {selectedSpecialty ? (
                      <span className="font-headline text-title-md text-light-on-surface flex items-center gap-1.5 mt-0.5">
                        {activeSpecialtyMeta && (
                          <span
                            className={`material-symbols-outlined text-title-md ${activeSpecialtyMeta.iconColorClass}`}
                            aria-hidden="true"
                          >
                            {activeSpecialtyMeta.icon}
                          </span>
                        )}
                        <span className="truncate">{selectedSpecialty}</span>
                      </span>
                    ) : (
                      <span className="font-body text-body-md text-light-on-surface-variant/70 italic">
                        Not selected yet
                      </span>
                    )}
                  </div>
                  {selectedSpecialty && step !== 1 && (
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="font-label text-label-sm brand-text hover:underline cursor-pointer shrink-0"
                    >
                      Edit
                    </button>
                  )}
                </div>

                {/* 2. Doctor */}
                <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-light-outline-variant/70">
                  <div className="min-w-0">
                    <span className="font-label text-label-sm text-light-on-surface-variant block">
                      2. Specialist Doctor
                    </span>
                    {selectedDoctor ? (
                      <div className="mt-1 flex items-center gap-2.5">
                        <img
                          src={selectedDoctor.photoUrl}
                          alt={selectedDoctor.name}
                          referrerPolicy="no-referrer"
                          className="w-10 h-10 rounded-xl object-cover object-top border border-light-outline-variant shrink-0"
                        />
                        <div className="min-w-0">
                          <span className="font-headline text-title-md text-light-on-surface block truncate">
                            {selectedDoctor.name}
                          </span>
                          <span className="font-body text-label-sm text-light-on-surface-variant block">
                            {selectedDoctor.opdRoom} · {selectedDoctor.floor}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <span className="font-body text-body-md text-light-on-surface-variant/70 italic">
                        {selectedSpecialty ? 'Choose a doctor' : 'Waiting for specialty'}
                      </span>
                    )}
                  </div>
                  {selectedDoctor && step !== 2 && (
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="font-label text-label-sm brand-text hover:underline cursor-pointer shrink-0"
                    >
                      Edit
                    </button>
                  )}
                </div>

                {/* 3. Date & 10-Min Slot */}
                <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-light-outline-variant/70">
                  <div className="min-w-0">
                    <span className="font-label text-label-sm text-light-on-surface-variant block">
                      3. Date &amp; 10-Min Slot
                    </span>
                    {selectedSlot ? (
                      <div className="mt-0.5">
                        <span className="font-headline text-title-md brand-text block">
                          {selectedDayMeta.label}
                        </span>
                        <span className="font-mono text-label-lg text-light-on-surface tabular-nums block">
                          {selectedSlot.time} – {selectedSlot.endTime} (10 min)
                        </span>
                      </div>
                    ) : (
                      <span className="font-body text-body-md text-light-on-surface-variant/70 italic">
                        {selectedDoctor
                          ? `Select a 10-min slot (${selectedDayMeta.shortDay})`
                          : 'Waiting for doctor'}
                      </span>
                    )}
                  </div>
                  {selectedSlot && step !== 3 && (
                    <button
                      type="button"
                      onClick={() => setStep(3)}
                      className="font-label text-label-sm brand-text hover:underline cursor-pointer shrink-0"
                    >
                      Edit
                    </button>
                  )}
                </div>

                {/* Fee Summary */}
                <div className="rounded-xl bg-[var(--brand-tint)]/55 border border-[var(--brand-primary)]/20 p-3.5 flex items-center justify-between">
                  <div>
                    <span className="font-label text-label-sm text-light-on-surface-variant block">
                      Consultation Fee
                    </span>
                    <span className="font-body text-[11px] text-light-on-surface-variant">
                      {step === 4
                        ? paymentMethod === 'upi'
                          ? 'Selected: Scan by UPI QR'
                          : 'Selected: Credit / Debit Card'
                        : 'Pay via UPI QR or Card'}
                    </span>
                  </div>
                  <span className="font-mono text-headline-md brand-text tabular-nums">
                    {selectedDoctor ? `₹${selectedDoctor.fee}` : '—'}
                  </span>
                </div>
              </div>

              {/* Confirm & Pay CTA (Steps 1–3) or Active Payment Notice (Step 4) */}
              {step < 4 ? (
                <>
                  <button
                    type="button"
                    disabled={!canProceedSlot}
                    onClick={handleProceedToPayment}
                    className={`w-full py-4 px-5 rounded-xl font-label text-title-md transition-all flex items-center justify-center gap-2 ${
                      canProceedSlot
                        ? activePatient
                          ? 'bg-cat-emerald text-white hover:opacity-95 shadow-sm cursor-pointer active:scale-[0.99]'
                          : 'brand-bg text-white hover:opacity-95 shadow-sm cursor-pointer active:scale-[0.99]'
                        : 'bg-light-surface-container text-light-on-surface-variant cursor-not-allowed'
                    }`}
                  >
                    <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                      {activePatient ? 'payments' : 'login'}
                    </span>
                    <span>
                      {!activePatient && selectedDoctor
                        ? `Login to Confirm & Pay ₹${selectedDoctor.fee}`
                        : !activePatient
                        ? 'Login to Confirm & Pay'
                        : selectedDoctor
                        ? `Confirm & Pay ₹${selectedDoctor.fee}`
                        : 'Confirm & Pay'}
                    </span>
                  </button>

                  {!canProceedSlot ? (
                    <p className="font-body text-label-sm text-center text-light-on-surface-variant -mt-2">
                      {step === 1
                        ? 'Tap a specialty card to continue'
                        : step === 2
                        ? 'Select a doctor to see 10-min slots'
                        : 'Tap any open 10-minute slot to continue'}
                    </p>
                  ) : !activePatient ? (
                    <p className="font-body text-[11px] text-center text-light-on-surface-variant -mt-1.5">
                      Quick OTP or ABHA QR login — your selected slot stays saved.
                    </p>
                  ) : (
                    <div className="flex items-center justify-center gap-2 text-[11px] font-label text-light-on-surface-variant -mt-1.5">
                      <span className="inline-flex items-center gap-1">
                        <span className="material-symbols-outlined text-label-lg brand-text" aria-hidden="true">
                          qr_code_2
                        </span>
                        UPI QR
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <span className="material-symbols-outlined text-label-lg brand-text" aria-hidden="true">
                          credit_card
                        </span>
                        Debit / Credit Card
                      </span>
                    </div>
                  )}
                </>
              ) : (
                <div className="flex flex-col gap-2.5">
                  <div className="rounded-xl bg-cat-emerald-tint/65 border border-cat-emerald/30 px-3.5 py-2.5 flex items-center gap-2.5">
                    <span className="material-symbols-outlined text-title-md text-cat-emerald shrink-0" aria-hidden="true">
                      verified_user
                    </span>
                    <span className="font-label text-label-sm text-light-on-surface leading-snug">
                      Complete {paymentMethod === 'upi' ? 'UPI QR' : 'Card'} payment to book your appointment.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="w-full py-2.5 px-4 rounded-xl border border-light-outline-variant bg-light-surface-container-low hover:bg-light-surface-container font-label text-label-sm text-light-on-surface cursor-pointer inline-flex items-center justify-center gap-1.5"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      arrow_back
                    </span>
                    <span>Back to Date &amp; Slots</span>
                  </button>
                </div>
              )}
            </aside>
          </div>
        ) : (
          /* =====================================================================
             BOOKING CONFIRMED: OFFICIAL PRINTABLE APPOINTMENT & OPD TOKEN SLIP
             ===================================================================== */
          <div className="flex flex-col gap-5">
            <div className="rounded-2xl bg-cat-emerald-tint/85 border border-cat-emerald/35 p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-full bg-cat-emerald text-white flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-3xl" aria-hidden="true">
                    event_available
                  </span>
                </div>
                <div>
                  <h3 className="font-headline text-headline-md text-light-on-surface">
                    Appointment Confirmed for {confirmedBooking.appointment.patientName}!
                  </h3>
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    Please proceed to <strong>{confirmedBooking.doctor.opdRoom}</strong> ({confirmedBooking.doctor.floor}) 10 minutes before your slot.
                  </p>
                </div>
              </div>
              <span className="font-mono text-label-lg px-3.5 py-1.5 rounded-lg bg-white border border-cat-emerald/30 text-cat-emerald shrink-0">
                TOKEN {confirmedBooking.token.token}
              </span>
            </div>

            {/* Printable Appointment Slip */}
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
                      OPD APPOINTMENT CONFIRMATION SLIP
                    </span>
                  </div>
                </div>
                <div className="text-left sm:text-right">
                  <span className="font-label text-label-sm text-white/80 block">
                    BOOKING ID / TOKEN
                  </span>
                  <span className="font-mono text-headline-md tabular-nums tracking-wider">
                    {confirmedBooking.appointment.id} · {confirmedBooking.token.token}
                  </span>
                </div>
              </div>

              <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
                <div className="md:col-span-2 grid grid-cols-2 sm:grid-cols-3 gap-4">
                  <div className="col-span-2 sm:col-span-3 pb-3 border-b border-light-outline-variant flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-3.5">
                      <img
                        src={confirmedBooking.doctor.photoUrl}
                        alt={confirmedBooking.doctor.name}
                        referrerPolicy="no-referrer"
                        className="w-14 h-14 rounded-xl object-cover object-top border border-light-outline-variant shrink-0"
                      />
                      <div>
                        <span className="font-label text-label-sm text-light-on-surface-variant block">
                          Specialist Doctor
                        </span>
                        <span className="font-headline text-headline-md text-light-on-surface">
                          {confirmedBooking.doctor.name}
                        </span>
                        <span className="font-body text-body-md text-light-on-surface-variant block">
                          {confirmedBooking.doctor.specialty} · {confirmedBooking.doctor.qualification}
                        </span>
                      </div>
                    </div>
                    <span className="font-mono text-title-lg text-cat-emerald px-3 py-1 rounded-lg bg-cat-emerald-tint inline-flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        check_circle
                      </span>
                      <span>PAID ₹{confirmedBooking.payment.amount}</span>
                    </span>
                  </div>

                  <div>
                    <span className="font-label text-label-sm text-light-on-surface-variant block">
                      Patient Name
                    </span>
                    <span className="font-label text-title-md text-light-on-surface">
                      {confirmedBooking.appointment.patientName}
                    </span>
                  </div>
                  <div>
                    <span className="font-label text-label-sm text-light-on-surface-variant block">
                      Patient UHID
                    </span>
                    <span className="font-mono text-title-md brand-text">
                      {confirmedBooking.appointment.uhid}
                    </span>
                  </div>
                  <div>
                    <span className="font-label text-label-sm text-light-on-surface-variant block">
                      OPD Room
                    </span>
                    <span className="font-label text-title-md text-light-on-surface">
                      {confirmedBooking.doctor.opdRoom}
                    </span>
                  </div>
                  <div>
                    <span className="font-label text-label-sm text-light-on-surface-variant block">
                      Consultation Date
                    </span>
                    <span className="font-label text-title-md text-light-on-surface">
                      {confirmedBooking.appointment.date}
                    </span>
                  </div>
                  <div className="col-span-2">
                    <span className="font-label text-label-sm text-light-on-surface-variant block">
                      10-Minute Time Window
                    </span>
                    <span className="font-mono text-title-md text-cat-emerald tabular-nums">
                      {confirmedBooking.appointment.timeSlot} – {confirmedBooking.slotEndTime} (10 min)
                    </span>
                  </div>
                  <div>
                    <span className="font-label text-label-sm text-light-on-surface-variant block">
                      Payment Mode
                    </span>
                    <span className="font-label text-title-md text-light-on-surface">
                      {confirmedBooking.payment.methodLabel}
                    </span>
                  </div>
                  <div className="col-span-2">
                    <span className="font-label text-label-sm text-light-on-surface-variant block">
                      Transaction ID
                    </span>
                    <span className="font-mono text-title-md text-light-on-surface tabular-nums">
                      {confirmedBooking.payment.transactionId}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col items-center justify-center p-5 rounded-xl bg-light-surface-container-low border border-light-outline-variant gap-2.5">
                  <div className="w-32 h-32 rounded-lg bg-white border border-light-outline-variant p-2.5 flex items-center justify-center">
                    <BookingQrSvg value={confirmedBooking.appointment.id} />
                  </div>
                  <span className="font-mono text-mono-sm brand-text tabular-nums font-semibold">
                    {confirmedBooking.appointment.id}
                  </span>
                  <span className="font-body text-label-sm text-light-on-surface-variant text-center">
                    Show QR at {confirmedBooking.doctor.opdRoom} desk
                  </span>
                </div>
              </div>
            </div>

            {/* Large Kiosk Next Actions */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  onNotify(`Printing appointment slip ${confirmedBooking.appointment.id}...`);
                  window.print();
                }}
                className="py-4 px-5 rounded-xl brand-bg text-white font-label text-title-md hover:opacity-95 cursor-pointer inline-flex items-center justify-center gap-2 shadow-sm"
              >
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  print
                </span>
                <span>Print Slip</span>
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
                onClick={handleResetBooking}
                className="py-4 px-5 rounded-xl border-2 border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container font-label text-title-md text-light-on-surface cursor-pointer inline-flex items-center justify-center gap-2"
              >
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  add_circle
                </span>
                <span>Book Another</span>
              </button>

              <button
                type="button"
                onClick={onBackHome}
                className="py-4 px-5 rounded-xl border-2 border-light-outline-variant bg-light-surface-container-low hover:bg-light-surface-container font-label text-title-md text-light-on-surface cursor-pointer inline-flex items-center justify-center gap-2"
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

      {/* Inline Kiosk Quick Login Modal (when guest proceeds to Confirm & Pay or taps Login Now) */}
      {showLoginModal && (
        <KioskQuickLoginModal
          patients={patients}
          contextLabel={
            selectedDoctor && selectedSlot
              ? `Login to confirm ${selectedDoctor.name} (${selectedSlot.time})`
              : 'Login with Mobile OTP or ABHA QR'
          }
          onLoginSuccess={handleQuickLoginComplete}
          onClose={() => {
            setShowLoginModal(false);
            setPendingProceedToPayment(false);
          }}
          onNotify={onNotify}
        />
      )}
    </div>
  );
}

function BookingQrSvg({ value }: { value: string }) {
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
      const filled = ((hash >>> bitIndex) ^ (x * 11 + y * 5)) % 2 === 0;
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
      aria-label={`Appointment QR code for ${value}`}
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
