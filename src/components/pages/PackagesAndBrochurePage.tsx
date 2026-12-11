import { useState } from 'react';
import {
  CARE_PLANS,
  CHECKUP_PACKAGES,
  PatientRecord,
} from '../../data/kioskData';
import { PaymentMethod, PaymentReceipt } from '../../utils/appointment';
import { KioskInlineLoginGate } from '../KioskInlineLoginGate';
import { KioskPaymentStep } from '../KioskPaymentStep';
import { KioskServiceShell } from '../KioskServiceShell';

interface PackagesAndBrochurePageProps {
  mode: 'health-checkup-brochure' | 'package-and-plan';
  patients: PatientRecord[];
  activePatient: PatientRecord | null;
  onLoginSuccess: (patient: PatientRecord, isNew?: boolean) => void;
  onEnrollPlanOrPackage: (title: string, price: number, patient: PatientRecord, paymentMethod: string) => void;
  onBack: () => void;
  onHome: () => void;
  onEndSession: () => void;
  onRequestLogin: () => void;
  onNotify: (msg: string) => void;
}

interface SelectedOffering {
  id: string;
  name: string;
  subtitle: string;
  price: number;
  meta: string;
  fastingNote?: string;
}

export function PackagesAndBrochurePage({
  mode,
  patients,
  activePatient,
  onLoginSuccess,
  onEnrollPlanOrPackage,
  onBack,
  onHome,
  onEndSession,
  onRequestLogin,
  onNotify,
}: PackagesAndBrochurePageProps) {
  const isBrochure = mode === 'health-checkup-brochure';
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [fastingFilter, setFastingFilter] = useState<'all' | 'fasting' | 'non-fasting'>('all');
  const [selectedOffering, setSelectedOffering] = useState<SelectedOffering | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi');
  const [confirmation, setConfirmation] = useState<{
    offering: SelectedOffering;
    refId: string;
    receipt: PaymentReceipt;
  } | null>(null);

  const handleStepBack = () => {
    if (step === 3) {
      setConfirmation(null);
      setSelectedOffering(null);
      setStep(1);
      return;
    }
    if (step === 2) {
      setStep(1);
      return;
    }
    onBack();
  };

  const handleChooseOffering = (item: SelectedOffering) => {
    setSelectedOffering(item);
    setStep(2);
    if (!activePatient) {
      onNotify('Log in to start your session and complete checkout.');
    }
  };

  const handlePaymentComplete = (receipt: PaymentReceipt) => {
    if (!selectedOffering || !activePatient) return;
    const prefix = isBrochure ? 'CHK' : 'PLN';
    const refId = `${prefix}-${Math.floor(10000 + Math.random() * 89999)}`;
    onEnrollPlanOrPackage(selectedOffering.name, selectedOffering.price, activePatient, receipt.methodLabel);
    setConfirmation({ offering: selectedOffering, refId, receipt });
    setStep(3);
    onNotify(`${selectedOffering.name} confirmed (${refId})`);
  };

  const filteredPackages = CHECKUP_PACKAGES.filter((pkg) => {
    if (fastingFilter === 'fasting') return pkg.fastingRequired;
    if (fastingFilter === 'non-fasting') return !pkg.fastingRequired;
    return true;
  });

  const pageTitle =
    step === 1
      ? isBrochure
        ? 'Preventive Health Check-up Packages'
        : 'Fixed-Price Hospital Care Plans'
      : step === 2
      ? activePatient
        ? 'Complete Payment (UPI QR or Card)'
        : 'Login to Continue Enrollment'
      : isBrochure
      ? 'Check-up Voucher Confirmed'
      : 'Care Plan Enrollment Confirmed';

  return (
    <KioskServiceShell
      serviceId={mode}
      eyebrow={isBrochure ? 'PREVENTIVE HEALTH' : 'FIXED-PRICE CARE'}
      sidebarTitle={isBrochure ? 'Health Check-up Brochure' : 'Package & Plan'}
      sidebarDescription={
        isBrochure
          ? 'Compare diagnostic wellness packages, test counts, and instant booking discounts.'
          : 'Explore all-inclusive surgical, maternity, and senior wellness plans with transparent pricing.'
      }
      pageTitle={pageTitle}
      pageSubtitle={
        step === 1
          ? activePatient
            ? `Logged in as ${activePatient.name} · Select any option to proceed directly to UPI QR or Card payment.`
            : 'Browse freely without login · Login is requested only when you proceed to enroll & pay.'
          : undefined
      }
      steps={[
        {
          num: 1,
          title: isBrochure ? 'Compare Packages' : 'Compare Care Plans',
          subtitle: 'View tests & transparent pricing',
          completed: step > 1,
          clickable: step === 2,
        },
        {
          num: 2,
          title: 'Confirm & Pay',
          subtitle: activePatient ? 'UPI QR or Card POS' : 'Quick login & payment',
          completed: step > 2,
        },
        {
          num: 3,
          title: isBrochure ? 'Check-up Voucher' : 'Enrollment Slip',
          subtitle: 'Printable kiosk receipt',
          completed: step === 3,
        },
      ]}
      currentStep={step}
      onSelectStep={(s) => {
        if (s === 1 && step === 2) setStep(1);
      }}
      activePatient={activePatient}
      onBack={handleStepBack}
      onHome={onHome}
      onEndSession={onEndSession}
      onRequestLogin={onRequestLogin}
    >
      {/* STEP 1: CATALOG */}
      {step === 1 && isBrochure && (
        <div className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-light-surface-container-low border border-light-outline-variant">
              {(
                [
                  { id: 'all', label: `All Packages (${CHECKUP_PACKAGES.length})` },
                  { id: 'fasting', label: 'Fasting Required' },
                  { id: 'non-fasting', label: 'No Fasting' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFastingFilter(tab.id)}
                  className={`px-4 py-2 rounded-lg font-label text-label-sm cursor-pointer transition-colors ${
                    fastingFilter === tab.id
                      ? 'brand-bg text-white shadow-2xs'
                      : 'text-light-on-surface-variant hover:text-light-on-surface'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <span className="font-body text-label-sm text-light-on-surface-variant">
              Preventive Lounge · 1st Floor · Reports same day
            </span>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {filteredPackages.map((pkg) => {
              const savings = Math.max(0, pkg.originalPrice - pkg.price);
              return (
                <article
                  key={pkg.id}
                  className="rounded-2xl border border-light-outline-variant bg-light-surface-container-lowest p-5 shadow-2xs flex flex-col justify-between gap-4 hover:border-[var(--brand-primary)]/60 transition-colors"
                >
                  <div>
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <span className="font-mono text-label-sm brand-text">
                          {pkg.testsCount} TESTS · {pkg.duration}
                        </span>
                        <h3 className="font-headline text-title-lg text-light-on-surface mt-1">
                          {pkg.name}
                        </h3>
                        <p className="font-body text-body-md text-light-on-surface-variant mt-0.5">
                          {pkg.subtitle}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="font-mono text-headline-md brand-text tabular-nums block">
                          ₹{pkg.price.toLocaleString('en-IN')}
                        </span>
                        <span className="font-mono text-label-sm text-light-on-surface-variant line-through block">
                          ₹{pkg.originalPrice.toLocaleString('en-IN')}
                        </span>
                        {savings > 0 && (
                          <span className="font-mono text-[11px] text-cat-emerald block mt-0.5">
                            Save ₹{savings.toLocaleString('en-IN')}
                          </span>
                        )}
                      </div>
                    </div>

                    <ul className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2 text-body-md text-light-on-surface-variant">
                      {pkg.highlights.map((h) => (
                        <li key={h} className="flex items-start gap-2">
                          <span
                            className="material-symbols-outlined text-cat-emerald text-title-md shrink-0 mt-0.5"
                            aria-hidden="true"
                          >
                            check_circle
                          </span>
                          <span>{h}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-light-outline-variant">
                    <span
                      className={`font-label text-label-sm ${
                        pkg.fastingRequired ? 'text-cat-amber' : 'text-cat-emerald'
                      }`}
                    >
                      {pkg.fastingRequired
                        ? '10–12 hrs fasting required'
                        : 'No fasting required'}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        handleChooseOffering({
                          id: pkg.id,
                          name: pkg.name,
                          subtitle: pkg.subtitle,
                          price: pkg.price,
                          meta: `${pkg.testsCount} Tests · ${pkg.duration}`,
                          fastingNote: pkg.fastingRequired
                            ? '10–12 hours overnight fasting recommended prior to sample collection.'
                            : 'No fasting required — walk in directly to Preventive Lounge.',
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl brand-bg text-white font-label text-label-lg hover:opacity-95 cursor-pointer shadow-xs"
                    >
                      <span>{activePatient ? 'Avail & Pay' : 'Select Package'}</span>
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        arrow_forward
                      </span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {step === 1 && !isBrochure && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {CARE_PLANS.map((plan) => (
            <article
              key={plan.id}
              className="rounded-2xl border border-light-outline-variant bg-light-surface-container-lowest p-5 shadow-2xs flex flex-col justify-between gap-5 hover:border-[var(--brand-primary)]/60 transition-colors"
            >
              <div>
                <span className="font-mono text-label-sm brand-text uppercase">
                  {plan.category}
                </span>
                <h3 className="font-headline text-title-lg text-light-on-surface mt-1">
                  {plan.name}
                </h3>
                <p className="font-mono text-headline-lg text-light-on-surface tabular-nums mt-2">
                  ₹{plan.price.toLocaleString('en-IN')}
                </p>
                <p className="font-body text-label-sm text-light-on-surface-variant mt-1">
                  {plan.stayDays} · {plan.coverage}
                </p>

                <ul className="mt-4 pt-4 border-t border-light-outline-variant flex flex-col gap-2.5 text-body-md text-light-on-surface-variant">
                  {plan.inclusions.map((inc) => (
                    <li key={inc} className="flex items-start gap-2">
                      <span
                        className="material-symbols-outlined text-cat-emerald text-title-md shrink-0 mt-0.5"
                        aria-hidden="true"
                      >
                        check_circle
                      </span>
                      <span>{inc}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() =>
                  handleChooseOffering({
                    id: plan.id,
                    name: plan.name,
                    subtitle: `${plan.category} · ${plan.coverage}`,
                    price: plan.price,
                    meta: plan.stayDays,
                  })
                }
                className="w-full py-3 px-4 rounded-xl brand-bg text-white font-label text-label-lg hover:opacity-95 cursor-pointer shadow-xs inline-flex items-center justify-center gap-1.5"
              >
                <span>{activePatient ? 'Enroll & Pay' : 'Select & Enroll'}</span>
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  arrow_forward
                </span>
              </button>
            </article>
          ))}
        </div>
      )}

      {/* STEP 2: INLINE LOGIN IF GUEST, ELSE PAYMENT */}
      {step === 2 && selectedOffering && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          <div className="xl:col-span-8">
            {!activePatient ? (
              <KioskInlineLoginGate
                serviceName={selectedOffering.name}
                reasonText="Your selected package is saved. Log in to start your session and complete payment."
                patients={patients}
                onLoginSuccess={onLoginSuccess}
                onNotify={onNotify}
              />
            ) : (
              <KioskPaymentStep
                amount={selectedOffering.price}
                patient={activePatient}
                summaryLabel={selectedOffering.name}
                summarySubtitle={`${selectedOffering.meta} · Instant voucher & OP receipt`}
                backLabel="Change Selection"
                paymentMethod={paymentMethod}
                onChangePaymentMethod={setPaymentMethod}
                onPaymentSuccess={handlePaymentComplete}
                onBackToSlots={() => setStep(1)}
                onNotify={onNotify}
              />
            )}
          </div>

          <aside className="xl:col-span-4 rounded-2xl border border-light-outline-variant bg-light-surface-container-lowest p-5 flex flex-col gap-4 shadow-2xs">
            <div>
              <span className="font-mono text-[11px] brand-text uppercase">
                SELECTED {isBrochure ? 'PACKAGE' : 'CARE PLAN'}
              </span>
              <h3 className="font-headline text-title-lg text-light-on-surface mt-0.5">
                {selectedOffering.name}
              </h3>
              <p className="font-body text-label-sm text-light-on-surface-variant mt-1">
                {selectedOffering.subtitle}
              </p>
            </div>
            <div className="pt-3 border-t border-light-outline-variant flex items-center justify-between">
              <span className="font-body text-body-md text-light-on-surface-variant">
                Total Payable
              </span>
              <span className="font-mono text-headline-md brand-text tabular-nums">
                ₹{selectedOffering.price.toLocaleString('en-IN')}
              </span>
            </div>
            {activePatient ? (
              <div className="rounded-xl bg-[var(--brand-tint)]/45 border border-[var(--brand-primary)]/20 p-3.5 text-label-sm">
                <span className="font-mono text-[10px] brand-text uppercase block">
                  LOGGED IN PATIENT
                </span>
                <span className="font-headline text-label-lg text-light-on-surface block mt-0.5">
                  {activePatient.name}
                </span>
                <span className="font-mono text-[11px] text-light-on-surface-variant">
                  {activePatient.uhid}
                </span>
              </div>
            ) : (
              <div className="rounded-xl bg-cat-amber-tint/45 border border-cat-amber/30 p-3.5 text-label-sm text-light-on-surface">
                Log in on the left to unlock UPI QR &amp; Card POS checkout.
              </div>
            )}
          </aside>
        </div>
      )}

      {/* STEP 3: PRINTABLE CONFIRMATION SLIP */}
      {step === 3 && confirmation && activePatient && (
        <div id="kiosk-printable-slip" className="max-w-3xl flex flex-col gap-5">
          <div className="rounded-2xl bg-cat-emerald-tint border border-cat-emerald/30 p-5 flex items-center gap-4">
            <span className="w-14 h-14 rounded-2xl bg-cat-emerald text-white flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-3xl" aria-hidden="true">
                {isBrochure ? 'health_and_safety' : 'workspace_premium'}
              </span>
            </span>
            <div>
              <h3 className="font-headline text-headline-md text-light-on-surface">
                {isBrochure ? 'Health Check-up Package Booked' : 'Care Plan Enrollment Confirmed'}
              </h3>
              <p className="font-body text-body-md text-light-on-surface-variant mt-0.5">
                Reference <strong className="font-mono">{confirmation.refId}</strong> · Paid via{' '}
                <strong>{confirmation.receipt.methodLabel}</strong>
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-light-outline-variant bg-light-surface-container-lowest p-6 grid grid-cols-1 sm:grid-cols-2 gap-4 shadow-2xs">
            <div>
              <span className="font-label text-label-sm text-light-on-surface-variant block">
                Patient &amp; UHID
              </span>
              <span className="font-headline text-title-md text-light-on-surface block">
                {activePatient.name}
              </span>
              <span className="font-mono text-label-sm brand-text">{activePatient.uhid}</span>
            </div>
            <div>
              <span className="font-label text-label-sm text-light-on-surface-variant block">
                Selected Plan
              </span>
              <span className="font-headline text-title-md text-light-on-surface block">
                {confirmation.offering.name}
              </span>
              <span className="font-body text-label-sm text-light-on-surface-variant">
                {confirmation.offering.meta}
              </span>
            </div>
            <div>
              <span className="font-label text-label-sm text-light-on-surface-variant block">
                Transaction ID
              </span>
              <span className="font-mono text-title-md text-light-on-surface">
                {confirmation.receipt.transactionId}
              </span>
            </div>
            <div>
              <span className="font-label text-label-sm text-light-on-surface-variant block">
                Amount Paid
              </span>
              <span className="font-mono text-headline-md text-cat-emerald tabular-nums">
                ₹{confirmation.offering.price.toLocaleString('en-IN')}
              </span>
            </div>
            {confirmation.offering.fastingNote && (
              <div className="sm:col-span-2 pt-3 border-t border-light-outline-variant text-body-md text-light-on-surface-variant">
                {confirmation.offering.fastingNote}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                setConfirmation(null);
                setSelectedOffering(null);
                setStep(1);
              }}
              className="px-5 py-3 rounded-xl border border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container font-label text-label-lg cursor-pointer"
            >
              {isBrochure ? 'Browse More Packages' : 'View All Care Plans'}
            </button>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={onHome}
                className="px-5 py-3 rounded-xl border border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container font-label text-label-lg cursor-pointer"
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
                <span>Print Voucher</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </KioskServiceShell>
  );
}
