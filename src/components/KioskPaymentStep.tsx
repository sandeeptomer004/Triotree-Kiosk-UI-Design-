import { useEffect, useMemo, useState } from 'react';
import { Doctor, PatientRecord } from '../data/kioskData';
import {
  CardEntryMode,
  PaymentMethod,
  PaymentReceipt,
  buildUpiPayload,
  createPaymentReceipt,
  formatCardExpiry,
  formatCardNumberDisplay,
  sanitizeCardNumber,
  validateCardPayment,
} from '../utils/appointment';

interface KioskPaymentStepProps {
  amount: number;
  doctor?: Doctor;
  patient: PatientRecord;
  dateLabel?: string;
  slotTime?: string;
  summaryLabel?: string;
  summarySubtitle?: string;
  backLabel?: string;
  paymentMethod: PaymentMethod;
  onChangePaymentMethod: (method: PaymentMethod) => void;
  onPaymentSuccess: (receipt: PaymentReceipt) => void;
  onBackToSlots: () => void;
  onNotify: (msg: string) => void;
}

const POS_CARDS = [
  { id: 'visa', label: 'HDFC Visa', network: 'Visa', last4: '4242', kind: 'Contactless NFC' },
  { id: 'rupay', label: 'SBI RuPay', network: 'RuPay', last4: '8819', kind: 'EMV Chip Card' },
  { id: 'mc', label: 'ICICI Mastercard', network: 'Mastercard', last4: '6510', kind: 'Contactless NFC' },
] as const;

export function KioskPaymentStep({
  amount,
  doctor,
  patient,
  dateLabel,
  slotTime,
  summaryLabel,
  summarySubtitle,
  backLabel = 'Change Slot',
  paymentMethod,
  onChangePaymentMethod,
  onPaymentSuccess,
  onBackToSlots,
  onNotify,
}: KioskPaymentStepProps) {
  const [upiSecondsLeft, setUpiSecondsLeft] = useState(299);
  const [processingState, setProcessingState] = useState<string | null>(null);

  // Card payment states
  const [cardMode, setCardMode] = useState<CardEntryMode>('pos');
  const [selectedPosCardId, setSelectedPosCardId] = useState<(typeof POS_CARDS)[number]['id']>('visa');
  const [cardPin, setCardPin] = useState('');
  const [posError, setPosError] = useState<string | null>(null);

  // Manual card entry states
  const [cardNumber, setCardNumber] = useState('');
  const [cardHolder, setCardHolder] = useState(patient.name);
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [cardErrors, setCardErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (paymentMethod !== 'upi' || processingState) return;
    const timer = window.setInterval(() => {
      setUpiSecondsLeft((prev) => (prev > 1 ? prev - 1 : 299));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [paymentMethod, processingState]);

  const upiTargetName = doctor?.name || summaryLabel || 'TrioTree Hospital';
  const upiPayload = useMemo(
    () =>
      buildUpiPayload({
        amount,
        doctorName: upiTargetName,
        patientUhid: patient.uhid,
      }),
    [amount, upiTargetName, patient.uhid]
  );

  const selectedPosCard =
    POS_CARDS.find((c) => c.id === selectedPosCardId) ?? POS_CARDS[0];

  const formatTimer = (secs: number) => {
    const m = String(Math.floor(secs / 60)).padStart(2, '0');
    const s = String(secs % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  const handleCompleteUpiPayment = () => {
    if (processingState) return;
    setProcessingState('Verifying UPI payment with NPCI / Bank...');
    window.setTimeout(() => {
      const receipt = createPaymentReceipt({
        method: 'upi',
        amount,
      });
      setProcessingState(null);
      onPaymentSuccess(receipt);
    }, 750);
  };

  const handlePosCardPayment = (skipPinContactless = false) => {
    if (processingState) return;
    if (!skipPinContactless && cardPin.length !== 4) {
      setPosError('Enter your 4-digit Card PIN or tap Contactless Pay (under ₹5,000).');
      return;
    }
    setPosError(null);
    setProcessingState(
      skipPinContactless
        ? `Authorizing contactless tap on ${selectedPosCard.label}...`
        : `Authorizing ${selectedPosCard.label} on Kiosk POS...`
    );
    window.setTimeout(() => {
      const receipt = createPaymentReceipt({
        method: 'card',
        amount,
        cardLast4: selectedPosCard.last4,
        cardNetwork: selectedPosCard.network,
      });
      setProcessingState(null);
      onPaymentSuccess(receipt);
    }, 800);
  };

  const handleManualCardPayment = () => {
    if (processingState) return;
    const check = validateCardPayment({ cardNumber, cardHolder, expiry, cvv });
    if (!check.valid) {
      setCardErrors(check.errors);
      onNotify('Please fix the highlighted card details.');
      return;
    }
    setCardErrors({});
    const cleanDigits = sanitizeCardNumber(cardNumber);
    const network = cleanDigits.startsWith('4')
      ? 'Visa'
      : cleanDigits.startsWith('5')
      ? 'Mastercard'
      : 'RuPay';
    setProcessingState(`Authorizing ${network} •••• ${cleanDigits.slice(-4)}...`);
    window.setTimeout(() => {
      const receipt = createPaymentReceipt({
        method: 'card',
        amount,
        cardLast4: cleanDigits.slice(-4),
        cardNetwork: network,
      });
      setProcessingState(null);
      onPaymentSuccess(receipt);
    }, 800);
  };

  const bannerMetaText =
    summaryLabel ||
    [dateLabel, slotTime].filter(Boolean).join(' · ') ||
    patient.uhid;

  return (
    <div className="flex flex-col gap-5">
      {/* Branded Secure Checkout Banner */}
      <div className="brand-sidebar relative overflow-hidden rounded-2xl p-4 sm:p-5 text-white shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div
          className="absolute -right-6 -bottom-10 opacity-10 pointer-events-none select-none"
          aria-hidden="true"
        >
          <span className="material-symbols-outlined text-[120px]">verified_user</span>
        </div>

        <div className="relative z-10 flex items-center gap-3.5 flex-1 min-w-0">
          <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-2xl text-white" aria-hidden="true">
              payments
            </span>
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[11px] uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-white/15 border border-white/20 text-white/95">
                SECURE KIOSK PAYMENT
              </span>
              <span className="font-mono text-[11px] text-white/80 truncate">
                · {bannerMetaText}
              </span>
            </div>
            <h3 className="font-headline text-headline-md text-white mt-0.5 leading-tight tabular-nums">
              Confirm &amp; Pay ₹{amount.toLocaleString('en-IN')}
            </h3>
            <p className="font-body text-label-lg text-white/85 mt-0.5 truncate">
              {summarySubtitle ||
                'Pay via UPI QR or Credit / Debit Card for instant confirmation & receipt.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={Boolean(processingState)}
          onClick={onBackToSlots}
          className="relative z-10 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white text-light-on-surface hover:bg-white/90 font-label text-label-sm shadow-xs cursor-pointer whitespace-nowrap shrink-0 self-start md:self-center disabled:opacity-60"
        >
          <span className="material-symbols-outlined text-title-md brand-text" aria-hidden="true">
            arrow_back
          </span>
          <span>{backLabel}</span>
        </button>
      </div>

      {/* 2 Large Kiosk Payment Method Selector Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5" role="tablist" aria-label="Payment Methods">
        <button
          type="button"
          role="tab"
          aria-selected={paymentMethod === 'upi'}
          disabled={Boolean(processingState)}
          onClick={() => onChangePaymentMethod('upi')}
          className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-center justify-between gap-3 ${
            paymentMethod === 'upi'
              ? 'border-[var(--brand-primary)] bg-[var(--brand-tint)]/55 shadow-sm ring-2 ring-[var(--brand-primary)]/15'
              : 'border-light-outline-variant bg-light-surface-container-lowest hover:border-[var(--brand-primary)]/50'
          }`}
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <span
              className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                paymentMethod === 'upi'
                  ? 'brand-bg text-white shadow-xs'
                  : 'bg-cat-emerald-tint text-cat-emerald'
              }`}
            >
              <span className="material-symbols-outlined text-2xl" aria-hidden="true">
                qr_code_scanner
              </span>
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-headline text-title-md text-light-on-surface">
                  Scan by UPI
                </span>
                <span className="font-mono text-[10px] px-2 py-0.5 rounded-full bg-cat-emerald-tint text-cat-emerald font-medium">
                  INSTANT
                </span>
              </div>
              <span className="font-body text-label-sm text-light-on-surface-variant block truncate">
                GPay, PhonePe, Paytm, BHIM QR
              </span>
            </div>
          </div>
          <span
            className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 ${
              paymentMethod === 'upi'
                ? 'border-[var(--brand-primary)] brand-bg text-white'
                : 'border-light-outline-variant'
            }`}
          >
            {paymentMethod === 'upi' && (
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                check
              </span>
            )}
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={paymentMethod === 'card'}
          disabled={Boolean(processingState)}
          onClick={() => onChangePaymentMethod('card')}
          className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-center justify-between gap-3 ${
            paymentMethod === 'card'
              ? 'border-[var(--brand-primary)] bg-[var(--brand-tint)]/55 shadow-sm ring-2 ring-[var(--brand-primary)]/15'
              : 'border-light-outline-variant bg-light-surface-container-lowest hover:border-[var(--brand-primary)]/50'
          }`}
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <span
              className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                paymentMethod === 'card'
                  ? 'brand-bg text-white shadow-xs'
                  : 'bg-cat-blue-tint text-cat-blue'
              }`}
            >
              <span className="material-symbols-outlined text-2xl" aria-hidden="true">
                credit_card
              </span>
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-headline text-title-md text-light-on-surface whitespace-nowrap">
                  Credit / Debit Card
                </span>
                <span className="font-mono text-[10px] px-2 py-0.5 rounded-full bg-cat-blue-tint text-cat-blue font-medium whitespace-nowrap shrink-0">
                  POS
                </span>
              </div>
              <span className="font-body text-label-sm text-light-on-surface-variant block truncate">
                Tap NFC, Chip PIN or Card Number
              </span>
            </div>
          </div>
          <span
            className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 ${
              paymentMethod === 'card'
                ? 'border-[var(--brand-primary)] brand-bg text-white'
                : 'border-light-outline-variant'
            }`}
          >
            {paymentMethod === 'card' && (
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                check
              </span>
            )}
          </span>
        </button>
      </div>

      {/* Live Processing Overlay Card */}
      {processingState && (
        <div
          role="status"
          className="rounded-2xl border-2 border-[var(--brand-primary)] bg-[var(--brand-tint)]/55 p-8 flex flex-col items-center justify-center text-center gap-3"
        >
          <div className="w-14 h-14 rounded-full brand-bg text-white flex items-center justify-center animate-pulse shadow-md">
            <span className="material-symbols-outlined text-3xl" aria-hidden="true">
              sync
            </span>
          </div>
          <h4 className="font-headline text-headline-md text-light-on-surface">
            Processing Payment of ₹{amount}...
          </h4>
          <p className="font-body text-body-md text-light-on-surface-variant">{processingState}</p>
        </div>
      )}

      {/* =================================================================
          METHOD 1: SCAN & PAY BY UPI QR
          ================================================================= */}
      {!processingState && paymentMethod === 'upi' && (
        <div className="rounded-2xl border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:p-6 shadow-xs grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          {/* Left: Dynamic Scannable QR Frame */}
          <div className="md:col-span-5 flex flex-col items-center gap-3">
            <div className="relative p-4 rounded-2xl bg-white border-2 border-[var(--brand-primary)]/30 shadow-sm flex flex-col items-center gap-2.5 w-full max-w-[240px]">
              {/* Corner Scan Markers */}
              <span className="absolute top-2 left-2 w-4 h-4 border-t-3 border-l-3 border-[var(--brand-primary)] rounded-tl-md" aria-hidden="true" />
              <span className="absolute top-2 right-2 w-4 h-4 border-t-3 border-r-3 border-[var(--brand-primary)] rounded-tr-md" aria-hidden="true" />
              <span className="absolute bottom-2 left-2 w-4 h-4 border-b-3 border-l-3 border-[var(--brand-primary)] rounded-bl-md" aria-hidden="true" />
              <span className="absolute bottom-2 right-2 w-4 h-4 border-b-3 border-r-3 border-[var(--brand-primary)] rounded-br-md" aria-hidden="true" />

              <span className="font-mono text-[11px] px-2.5 py-0.5 rounded-full bg-[var(--brand-tint)] brand-text font-semibold">
                PAY ₹{amount} VIA UPI
              </span>

              <div className="w-40 h-40 p-2 bg-white rounded-xl border border-light-outline-variant/60">
                <PaymentQrSvg value={upiPayload} />
              </div>

              <div className="text-center">
                <span className="font-headline text-label-lg text-light-on-surface block leading-tight">
                  TrioTree Hospital OPD
                </span>
                <span className="font-mono text-[11px] text-light-on-surface-variant block">
                  triotree.opd@okaxis
                </span>
              </div>
            </div>

            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cat-amber-tint/70 text-cat-amber font-mono text-[11px] tabular-nums">
              <span className="material-symbols-outlined text-label-lg" aria-hidden="true">
                timer
              </span>
              <span>QR valid for {formatTimer(upiSecondsLeft)}</span>
            </div>
          </div>

          {/* Right: Scan Instructions & Confirm Action */}
          <div className="md:col-span-7 flex flex-col gap-4">
            <div>
              <span className="font-mono text-[11px] uppercase tracking-wider text-cat-emerald block">
                ZERO CONVENIENCE FEE · INSTANT RECEIPT
              </span>
              <h4 className="font-headline text-headline-md text-light-on-surface mt-0.5">
                Scan QR Code with Any UPI App
              </h4>
            </div>

            <ol className="flex flex-col gap-2.5 text-body-md text-light-on-surface-variant">
              <li className="flex items-start gap-2.5">
                <span className="w-6 h-6 rounded-full brand-bg text-white font-mono text-label-sm flex items-center justify-center shrink-0 mt-0.5">
                  1
                </span>
                <span>Open Google Pay, PhonePe, Paytm, or BHIM on your smartphone.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-6 h-6 rounded-full brand-bg text-white font-mono text-label-sm flex items-center justify-center shrink-0 mt-0.5">
                  2
                </span>
                <span>Point your phone camera at the QR code shown on the kiosk screen.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-6 h-6 rounded-full brand-bg text-white font-mono text-label-sm flex items-center justify-center shrink-0 mt-0.5">
                  3
                </span>
                <span>
                  Approve <strong className="text-light-on-surface">₹{amount}</strong> and tap below
                  to confirm booking &amp; print your OPD token.
                </span>
              </li>
            </ol>

            {/* Supported UPI Apps Strip */}
            <div className="flex flex-wrap items-center gap-2">
              {['Google Pay', 'PhonePe', 'Paytm', 'BHIM UPI'].map((app) => (
                <span
                  key={app}
                  className="px-2.5 py-1 rounded-lg bg-light-surface-container-low border border-light-outline-variant font-label text-[11px] text-light-on-surface"
                >
                  {app}
                </span>
              ))}
            </div>

            <button
              type="button"
              onClick={handleCompleteUpiPayment}
              className="w-full py-4 px-5 rounded-xl bg-cat-emerald text-white font-label text-title-md hover:opacity-95 cursor-pointer shadow-sm inline-flex items-center justify-center gap-2 active:scale-[0.99]"
            >
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                check_circle
              </span>
              <span>I Have Scanned — Complete UPI Payment (₹{amount})</span>
            </button>
          </div>
        </div>
      )}

      {/* =================================================================
          METHOD 2: CREDIT / DEBIT CARD (KIOSK POS + MANUAL ENTRY)
          ================================================================= */}
      {!processingState && paymentMethod === 'card' && (
        <div className="rounded-2xl border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:p-6 shadow-xs flex flex-col gap-5">
          {/* Card Entry Sub-mode Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-light-outline-variant">
            <div>
              <h4 className="font-headline text-title-lg text-light-on-surface">
                Pay ₹{amount} by Credit / Debit Card
              </h4>
              <p className="font-body text-label-sm text-light-on-surface-variant">
                Use the Kiosk POS Tap/Chip Reader or type your card details below.
              </p>
            </div>
            <div className="inline-flex rounded-xl border border-light-outline-variant bg-light-surface-container-low p-1">
              <button
                type="button"
                onClick={() => {
                  setCardMode('pos');
                  setPosError(null);
                }}
                className={`px-3 py-1.5 rounded-lg font-label text-label-sm cursor-pointer transition-colors ${
                  cardMode === 'pos'
                    ? 'brand-bg text-white shadow-xs'
                    : 'text-light-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                Kiosk POS Tap / Chip
              </button>
              <button
                type="button"
                onClick={() => {
                  setCardMode('manual');
                  setCardErrors({});
                }}
                className={`px-3 py-1.5 rounded-lg font-label text-label-sm cursor-pointer transition-colors ${
                  cardMode === 'manual'
                    ? 'brand-bg text-white shadow-xs'
                    : 'text-light-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                Enter Card Number
              </button>
            </div>
          </div>

          {cardMode === 'pos' ? (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
              {/* Left: POS Card Reader Selector */}
              <div className="md:col-span-7 flex flex-col gap-3.5">
                <div className="rounded-2xl brand-sidebar text-white p-5 relative overflow-hidden shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] uppercase tracking-wider text-white/80">
                      KIOSK CARD READER · READY
                    </span>
                    <span className="material-symbols-outlined text-2xl text-emerald-300" aria-hidden="true">
                      contactless
                    </span>
                  </div>
                  <div className="mt-4 font-mono text-title-lg tracking-widest">
                    •••• •••• •••• {selectedPosCard.last4}
                  </div>
                  <div className="mt-4 flex items-center justify-between text-label-sm text-white/85">
                    <span>{patient.name.toUpperCase()}</span>
                    <span className="font-mono px-2 py-0.5 rounded bg-white/15">
                      {selectedPosCard.network}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    Select Card Detected on POS Terminal:
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {POS_CARDS.map((card) => (
                      <button
                        key={card.id}
                        type="button"
                        onClick={() => {
                          setSelectedPosCardId(card.id);
                          setPosError(null);
                        }}
                        className={`p-2.5 rounded-xl border-2 text-left transition-all cursor-pointer ${
                          selectedPosCardId === card.id
                            ? 'border-[var(--brand-primary)] bg-[var(--brand-tint)]/55'
                            : 'border-light-outline-variant bg-light-surface-container-low hover:border-[var(--brand-primary)]/50'
                        }`}
                      >
                        <span className="font-headline text-label-lg text-light-on-surface block">
                          {card.label}
                        </span>
                        <span className="font-mono text-[11px] text-light-on-surface-variant block">
                          •••• {card.last4}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Fast Contactless Tap Shortcut */}
                <button
                  type="button"
                  onClick={() => handlePosCardPayment(true)}
                  className="w-full py-3.5 px-4 rounded-xl bg-cat-emerald text-white font-label text-title-md hover:opacity-95 cursor-pointer shadow-sm inline-flex items-center justify-center gap-2 active:scale-[0.99]"
                >
                  <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                    contactless
                  </span>
                  <span>Tap &amp; Pay ₹{amount} (No PIN under ₹5,000)</span>
                </button>
              </div>

              {/* Right: Kiosk 4-Digit Touch PIN Pad */}
              <div className="md:col-span-5 rounded-2xl border border-light-outline-variant bg-light-surface-container-low/80 p-4 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="font-label text-label-sm text-light-on-surface">
                    Or Enter 4-Digit Card PIN
                  </span>
                  <span className="font-mono text-[11px] text-light-on-surface-variant">
                    {cardPin.length}/4
                  </span>
                </div>

                {/* Masked PIN Dots */}
                <div className="grid grid-cols-4 gap-2">
                  {[0, 1, 2, 3].map((idx) => (
                    <div
                      key={idx}
                      className={`h-11 rounded-xl border-2 bg-white flex items-center justify-center font-mono text-headline-md ${
                        cardPin.length > idx
                          ? 'border-[var(--brand-primary)] brand-text'
                          : 'border-light-outline-variant text-light-on-surface-variant/30'
                      }`}
                    >
                      {cardPin.length > idx ? '●' : '○'}
                    </div>
                  ))}
                </div>

                {posError && (
                  <p role="alert" className="font-label text-[11px] text-light-error">
                    {posError}
                  </p>
                )}

                {/* Compact Touch PIN Keypad */}
                <div className="grid grid-cols-3 gap-1.5">
                  {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'CLR', '0', '⌫'].map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        setPosError(null);
                        if (key === 'CLR') {
                          setCardPin('');
                        } else if (key === '⌫') {
                          setCardPin((prev) => prev.slice(0, -1));
                        } else {
                          setCardPin((prev) => (prev.length < 4 ? prev + key : prev));
                        }
                      }}
                      className={`h-11 rounded-xl font-mono text-title-md transition-colors cursor-pointer ${
                        key === 'CLR' || key === '⌫'
                          ? 'bg-light-surface-container hover:bg-light-outline-variant/40 text-light-on-surface-variant text-label-sm'
                          : 'bg-white border border-light-outline-variant hover:border-[var(--brand-primary)] hover:bg-[var(--brand-tint)]/40 text-light-on-surface'
                      }`}
                    >
                      {key}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => handlePosCardPayment(false)}
                  className="w-full py-3 px-4 rounded-xl brand-bg text-white font-label text-label-lg hover:opacity-95 cursor-pointer inline-flex items-center justify-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    lock
                  </span>
                  <span>Authorize with PIN · ₹{amount}</span>
                </button>
              </div>
            </div>
          ) : (
            /* Manual Card Number Entry Form */
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  Enter your 16-digit Debit or Credit Card details:
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setCardNumber('4242 4242 4242 4242');
                    setCardHolder(patient.name);
                    setExpiry('09/29');
                    setCvv('456');
                    setCardErrors({});
                  }}
                  className="px-3 py-1 rounded-lg bg-[var(--brand-tint)] brand-text font-label text-label-sm hover:opacity-90 cursor-pointer"
                >
                  Fill Demo Card
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="sm:col-span-2 flex flex-col gap-1">
                  <label htmlFor="kiosk-card-number" className="font-label text-label-sm text-light-on-surface">
                    Card Number *
                  </label>
                  <input
                    id="kiosk-card-number"
                    type="text"
                    inputMode="numeric"
                    placeholder="4242 4242 4242 4242"
                    value={cardNumber}
                    onChange={(e) => {
                      setCardNumber(formatCardNumberDisplay(e.target.value));
                      setCardErrors((prev) => ({ ...prev, cardNumber: '' }));
                    }}
                    className={`px-4 py-3 rounded-xl border-2 bg-white font-mono text-title-md text-light-on-surface focus:outline-none focus:border-[var(--brand-primary)] ${
                      cardErrors.cardNumber ? 'border-light-error' : 'border-light-outline-variant'
                    }`}
                  />
                  {cardErrors.cardNumber && (
                    <span className="font-label text-[11px] text-light-error">
                      {cardErrors.cardNumber}
                    </span>
                  )}
                </div>

                <div className="sm:col-span-2 flex flex-col gap-1">
                  <label htmlFor="kiosk-card-holder" className="font-label text-label-sm text-light-on-surface">
                    Cardholder Name *
                  </label>
                  <input
                    id="kiosk-card-holder"
                    type="text"
                    placeholder="Full name on card"
                    value={cardHolder}
                    onChange={(e) => {
                      setCardHolder(e.target.value);
                      setCardErrors((prev) => ({ ...prev, cardHolder: '' }));
                    }}
                    className={`px-4 py-3 rounded-xl border-2 bg-white font-body text-title-md text-light-on-surface focus:outline-none focus:border-[var(--brand-primary)] ${
                      cardErrors.cardHolder ? 'border-light-error' : 'border-light-outline-variant'
                    }`}
                  />
                  {cardErrors.cardHolder && (
                    <span className="font-label text-[11px] text-light-error">
                      {cardErrors.cardHolder}
                    </span>
                  )}
                </div>

                <div className="flex flex-col gap-1">
                  <label htmlFor="kiosk-card-expiry" className="font-label text-label-sm text-light-on-surface">
                    Expiry (MM/YY) *
                  </label>
                  <input
                    id="kiosk-card-expiry"
                    type="text"
                    inputMode="numeric"
                    placeholder="09/29"
                    value={expiry}
                    onChange={(e) => {
                      setExpiry(formatCardExpiry(e.target.value));
                      setCardErrors((prev) => ({ ...prev, expiry: '' }));
                    }}
                    className={`px-4 py-3 rounded-xl border-2 bg-white font-mono text-title-md text-light-on-surface focus:outline-none focus:border-[var(--brand-primary)] ${
                      cardErrors.expiry ? 'border-light-error' : 'border-light-outline-variant'
                    }`}
                  />
                  {cardErrors.expiry && (
                    <span className="font-label text-[11px] text-light-error">
                      {cardErrors.expiry}
                    </span>
                  )}
                </div>

                <div className="flex flex-col gap-1">
                  <label htmlFor="kiosk-card-cvv" className="font-label text-label-sm text-light-on-surface">
                    CVV *
                  </label>
                  <input
                    id="kiosk-card-cvv"
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    placeholder="•••"
                    value={cvv}
                    onChange={(e) => {
                      setCvv(e.target.value.replace(/\D/g, '').slice(0, 4));
                      setCardErrors((prev) => ({ ...prev, cvv: '' }));
                    }}
                    className={`px-4 py-3 rounded-xl border-2 bg-white font-mono text-title-md text-light-on-surface focus:outline-none focus:border-[var(--brand-primary)] ${
                      cardErrors.cvv ? 'border-light-error' : 'border-light-outline-variant'
                    }`}
                  />
                  {cardErrors.cvv && (
                    <span className="font-label text-[11px] text-light-error">
                      {cardErrors.cvv}
                    </span>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={handleManualCardPayment}
                className="w-full py-4 px-5 rounded-xl bg-cat-emerald text-white font-label text-title-md hover:opacity-95 cursor-pointer shadow-sm inline-flex items-center justify-center gap-2 active:scale-[0.99]"
              >
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  lock
                </span>
                <span>Pay ₹{amount} &amp; Confirm Appointment</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function PaymentQrSvg({ value }: { value: string }) {
  const size = 15;
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const cells: { x: number; y: number }[] = [];
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const inTopLeft = x < 4 && y < 4;
      const inTopRight = x >= size - 4 && y < 4;
      const inBottomLeft = x < 4 && y >= size - 4;
      const inCenterLogo = x >= 6 && x <= 8 && y >= 6 && y <= 8;

      if (inCenterLogo) continue;

      if (inTopLeft || inTopRight || inBottomLeft) {
        const lx = inTopRight ? x - (size - 4) : x;
        const ly = inBottomLeft ? y - (size - 4) : y;
        if (
          lx === 0 ||
          lx === 3 ||
          ly === 0 ||
          ly === 3 ||
          ((lx === 1 || lx === 2) && (ly === 1 || ly === 2))
        ) {
          cells.push({ x, y });
        }
        continue;
      }

      const bitIndex = (y * size + x) % 29;
      const filled = ((hash >>> bitIndex) ^ (x * 13 + y * 7)) % 2 === 0;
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
      aria-label="UPI Payment QR Code"
    >
      {cells.map((cell) => (
        <rect
          key={`${cell.x}-${cell.y}`}
          x={cell.x}
          y={cell.y}
          width="0.92"
          height="0.92"
          fill="currentColor"
          rx="0.14"
        />
      ))}
      <rect x="6" y="6" width="3" height="3" rx="0.5" fill="var(--brand-primary)" />
      <text
        x="7.5"
        y="8.05"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="1.55"
        fontWeight="700"
        fontFamily="monospace"
      >
        ₹
      </text>
    </svg>
  );
}
