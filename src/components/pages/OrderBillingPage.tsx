import { useState } from 'react';
import { PatientRecord, PendingOrderRecord } from '../../data/kioskData';
import { PaymentMethod, PaymentReceipt } from '../../utils/appointment';
import { KioskInlineLoginGate } from '../KioskInlineLoginGate';
import { KioskPaymentStep } from '../KioskPaymentStep';
import { KioskServiceShell } from '../KioskServiceShell';

interface OrderBillingPageProps {
  mode: 'physician-order-billing' | 'consultation-billing' | 'consumable-billing';
  patients: PatientRecord[];
  activePatient: PatientRecord | null;
  pendingOrders: PendingOrderRecord[];
  onLoginSuccess: (patient: PatientRecord, isNew?: boolean) => void;
  onPayOrder: (orderId: string, method: string) => void;
  onBack: () => void;
  onHome: () => void;
  onEndSession: () => void;
  onRequestLogin: () => void;
  onNotify: (msg: string) => void;
}

const MODE_META = {
  'physician-order-billing': {
    kind: 'physician-order' as const,
    eyebrow: 'DIAGNOSTICS & LAB ORDERS',
    title: 'Physician Order Billing',
    description:
      'Review doctor-prescribed lab panels, imaging orders, and diagnostic tests and settle via UPI QR or Card.',
  },
  'consultation-billing': {
    kind: 'consultation' as const,
    eyebrow: 'SPECIALIST OPD BILLING',
    title: 'Consultation Billing',
    description:
      'Settle pending specialist consultation invoices and collect instant verified OP receipts.',
  },
  'consumable-billing': {
    kind: 'consumable' as const,
    eyebrow: 'PHARMACY & CONSUMABLES',
    title: 'Consumable Billing',
    description:
      'Clear hospital consumables, dressing supplies, and procedure kits with zero counter queue.',
  },
};

export function OrderBillingPage({
  mode,
  patients,
  activePatient,
  pendingOrders,
  onLoginSuccess,
  onPayOrder,
  onBack,
  onHome,
  onEndSession,
  onRequestLogin,
  onNotify,
}: OrderBillingPageProps) {
  const meta = MODE_META[mode];
  const matchingOrders = pendingOrders.filter((o) => o.kind === meta.kind);

  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi');
  const [paidConfirmation, setPaidConfirmation] = useState<{
    order: PendingOrderRecord;
    total: number;
    receipt: PaymentReceipt;
  } | null>(null);

  const activeOrder =
    matchingOrders.find((o) => o.orderId === selectedOrderId) || matchingOrders[0] || null;
  const activeOrderTotal = activeOrder
    ? activeOrder.items.reduce((acc, it) => acc + it.qty * it.price, 0)
    : 0;

  const visualStep = !activePatient ? 1 : step === 1 ? 2 : step === 2 ? 3 : 4;

  const handleStepBack = () => {
    if (!activePatient) {
      onBack();
      return;
    }
    if (step === 3) {
      setPaidConfirmation(null);
      setStep(1);
      return;
    }
    if (step === 2) {
      setStep(1);
      return;
    }
    onBack();
  };

  const handlePaymentSuccess = (receipt: PaymentReceipt) => {
    if (!activeOrder) return;
    onPayOrder(activeOrder.orderId, receipt.methodLabel);
    setPaidConfirmation({
      order: { ...activeOrder, paid: true },
      total: activeOrderTotal,
      receipt,
    });
    setStep(3);
    onNotify(`Order ${activeOrder.orderId} paid via ${receipt.methodLabel}`);
  };

  return (
    <KioskServiceShell
      serviceId={mode}
      eyebrow={meta.eyebrow}
      sidebarTitle={meta.title}
      sidebarDescription={meta.description}
      pageTitle={
        !activePatient
          ? `Login to View ${meta.title}`
          : step === 1
          ? `Pending & Cleared Orders (${matchingOrders.length})`
          : step === 2
          ? 'Complete Payment (UPI QR or Card)'
          : 'Order Payment Confirmed'
      }
      steps={[
        { num: 1, title: 'Patient Login', subtitle: 'Verify mobile or ABHA QR', completed: Boolean(activePatient) },
        {
          num: 2,
          title: 'Review Orders',
          subtitle: 'Verify itemized billing',
          completed: Boolean(activePatient) && step > 1,
          clickable: Boolean(activePatient) && step === 2,
        },
        {
          num: 3,
          title: 'Confirm & Pay',
          subtitle: 'UPI QR or Card POS',
          completed: Boolean(activePatient) && step > 2,
        },
        {
          num: 4,
          title: 'Paid Receipt',
          subtitle: 'Printable kiosk slip',
          completed: Boolean(activePatient) && step === 3,
        },
      ]}
      currentStep={visualStep}
      onSelectStep={(s) => {
        if (s === 2 && step === 2) setStep(1);
      }}
      activePatient={activePatient}
      onBack={handleStepBack}
      onHome={onHome}
      onEndSession={onEndSession}
      onRequestLogin={onRequestLogin}
    >
      {!activePatient ? (
        <KioskInlineLoginGate
          serviceName={meta.title}
          reasonText="Log in with your mobile number or ABHA QR to inspect pending hospital orders and pay securely."
          patients={patients}
          onLoginSuccess={onLoginSuccess}
          onNotify={onNotify}
        />
      ) : step === 1 ? (
        matchingOrders.length === 0 ? (
          <div className="max-w-2xl rounded-2xl border border-light-outline-variant bg-light-surface-container-lowest p-10 text-center flex flex-col items-center gap-3">
            <span className="material-symbols-outlined text-4xl text-cat-emerald" aria-hidden="true">
              check_circle
            </span>
            <h3 className="font-headline text-title-lg text-light-on-surface">
              No pending orders right now
            </h3>
            <p className="font-body text-body-md text-light-on-surface-variant">
              All orders in this category have been cleared.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            {/* Left Order Selector */}
            <div className="xl:col-span-4 flex flex-col gap-3">
              {matchingOrders.map((order) => {
                const total = order.items.reduce((acc, it) => acc + it.qty * it.price, 0);
                const selected = activeOrder?.orderId === order.orderId;
                return (
                  <button
                    key={order.orderId}
                    type="button"
                    onClick={() => setSelectedOrderId(order.orderId)}
                    className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                      selected
                        ? 'border-[var(--brand-primary)] bg-[var(--brand-tint)]/55 shadow-xs'
                        : 'border-light-outline-variant bg-light-surface-container-lowest hover:border-[var(--brand-primary)]/45'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-label-sm brand-text">{order.orderId}</span>
                      <span
                        className={`px-2 py-0.5 rounded-md font-label text-[11px] ${
                          order.paid
                            ? 'bg-cat-emerald-tint text-cat-emerald'
                            : 'bg-cat-amber-tint text-cat-amber'
                        }`}
                      >
                        {order.paid ? 'Paid' : 'Pending'}
                      </span>
                    </div>
                    <span className="font-headline text-title-md text-light-on-surface block mt-1">
                      {order.patientName}
                    </span>
                    <div className="flex items-center justify-between mt-1 text-label-sm text-light-on-surface-variant">
                      <span>{order.items.length} item{order.items.length > 1 ? 's' : ''}</span>
                      <span className="font-mono text-title-md text-light-on-surface tabular-nums font-semibold">
                        ₹{total.toLocaleString('en-IN')}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Right Itemized Order Breakdown */}
            {activeOrder && (
              <div className="xl:col-span-8 rounded-2xl border border-light-outline-variant bg-light-surface-container-lowest p-6 shadow-2xs flex flex-col gap-5">
                <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-light-outline-variant">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-label-sm brand-text">{activeOrder.orderId}</span>
                      <span className="text-light-on-surface-variant">·</span>
                      <span className="font-headline text-title-lg text-light-on-surface">
                        {activeOrder.patientName}
                      </span>
                      <span className="font-mono text-label-sm text-light-on-surface-variant">
                        ({activeOrder.uhid})
                      </span>
                    </div>
                    <p className="font-body text-body-md text-light-on-surface-variant mt-1">
                      Ordered by {activeOrder.doctorName} · {activeOrder.date}
                    </p>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-md font-label text-label-sm ${
                      activeOrder.paid
                        ? 'bg-cat-emerald-tint text-cat-emerald'
                        : 'bg-cat-amber-tint text-cat-amber'
                    }`}
                  >
                    {activeOrder.paid ? 'Paid & Cleared' : 'Payment Pending'}
                  </span>
                </div>

                <div className="rounded-xl border border-light-outline-variant bg-white divide-y divide-light-outline-variant overflow-hidden">
                  {activeOrder.items.map((item) => (
                    <div key={item.id} className="px-4 py-3.5 flex items-center justify-between gap-4">
                      <div>
                        <span className="font-body text-body-md text-light-on-surface block">
                          {item.name}
                        </span>
                        <span className="font-mono text-label-sm text-light-on-surface-variant">
                          Code: {item.code} · Qty: {item.qty}
                        </span>
                      </div>
                      <span className="font-mono text-title-md tabular-nums">
                        ₹{(item.qty * item.price).toLocaleString('en-IN')}
                      </span>
                    </div>
                  ))}
                  <div className="px-4 py-4 bg-[var(--brand-tint)] flex items-center justify-between">
                    <span className="font-headline text-title-md text-light-on-surface">
                      Total Payable
                    </span>
                    <span className="font-mono text-headline-md brand-text tabular-nums">
                      ₹{activeOrderTotal.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>

                <div className="flex justify-end">
                  {activeOrder.paid ? (
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-light-outline-variant bg-white hover:bg-light-surface-container-low font-label text-label-lg cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        print
                      </span>
                      <span>Print Paid Slip</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl brand-bg text-white font-label text-title-md hover:opacity-95 cursor-pointer shadow-sm"
                    >
                      <span>Confirm &amp; Pay ₹{activeOrderTotal.toLocaleString('en-IN')}</span>
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        arrow_forward
                      </span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )
      ) : step === 2 && activeOrder ? (
        <div className="max-w-4xl">
          <KioskPaymentStep
            amount={activeOrderTotal}
            patient={activePatient}
            summaryLabel={`${activeOrder.orderId} · ${activeOrder.patientName}`}
            summarySubtitle={`${meta.title} (${activeOrder.items.length} items) · Instant OP Receipt`}
            backLabel="Back to Order"
            paymentMethod={paymentMethod}
            onChangePaymentMethod={setPaymentMethod}
            onPaymentSuccess={handlePaymentSuccess}
            onBackToSlots={() => setStep(1)}
            onNotify={onNotify}
          />
        </div>
      ) : step === 3 && paidConfirmation ? (
        <div id="kiosk-printable-slip" className="max-w-3xl flex flex-col gap-5">
          <div className="rounded-2xl bg-cat-emerald-tint border border-cat-emerald/30 p-5 flex items-center gap-4">
            <span className="w-14 h-14 rounded-2xl bg-cat-emerald text-white flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-3xl" aria-hidden="true">
                task_alt
              </span>
            </span>
            <div>
              <h3 className="font-headline text-headline-md text-light-on-surface">
                Order Paid &amp; Cleared
              </h3>
              <p className="font-body text-body-md text-light-on-surface-variant mt-0.5">
                Order <strong className="font-mono">{paidConfirmation.order.orderId}</strong> settled via{' '}
                <strong>{paidConfirmation.receipt.methodLabel}</strong> · Receipt added to OP Bills
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-light-outline-variant bg-light-surface-container-lowest p-6 grid grid-cols-2 sm:grid-cols-4 gap-4 shadow-2xs">
            <div>
              <span className="font-label text-label-sm text-light-on-surface-variant block">
                Order ID
              </span>
              <span className="font-mono text-title-md">{paidConfirmation.order.orderId}</span>
            </div>
            <div>
              <span className="font-label text-label-sm text-light-on-surface-variant block">
                Patient
              </span>
              <span className="font-headline text-title-md">{paidConfirmation.order.patientName}</span>
            </div>
            <div>
              <span className="font-label text-label-sm text-light-on-surface-variant block">
                Transaction ID
              </span>
              <span className="font-mono text-label-lg">{paidConfirmation.receipt.transactionId}</span>
            </div>
            <div>
              <span className="font-label text-label-sm text-light-on-surface-variant block">
                Amount Paid
              </span>
              <span className="font-mono text-title-lg text-cat-emerald tabular-nums">
                ₹{paidConfirmation.total.toLocaleString('en-IN')}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                setPaidConfirmation(null);
                setStep(1);
              }}
              className="px-5 py-3 rounded-xl border border-light-outline-variant bg-light-surface-container-lowest font-label text-label-lg cursor-pointer"
            >
              Back to Orders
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
                <span>Print Paid Slip</span>
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </KioskServiceShell>
  );
}
