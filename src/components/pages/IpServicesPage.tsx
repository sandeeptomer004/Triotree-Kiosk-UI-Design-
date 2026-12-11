import { useEffect, useState } from 'react';
import { IpAccountRecord, PatientRecord } from '../../data/kioskData';
import { PaymentMethod, PaymentReceipt } from '../../utils/appointment';
import { KioskInlineLoginGate } from '../KioskInlineLoginGate';
import { KioskPaymentStep } from '../KioskPaymentStep';
import { KioskServiceShell } from '../KioskServiceShell';

interface IpServicesPageProps {
  mode: 'ip-deposit' | 'ip-settlement';
  patients: PatientRecord[];
  activePatient: PatientRecord | null;
  ipAccounts: IpAccountRecord[];
  onLoginSuccess: (patient: PatientRecord, isNew?: boolean) => void;
  onIpDeposit: (ipNo: string, amount: number, method: string) => void;
  onIpSettle: (ipNo: string, amount: number) => void;
  onBack: () => void;
  onHome: () => void;
  onEndSession: () => void;
  onRequestLogin: () => void;
  onNotify: (msg: string) => void;
}

export function IpServicesPage({
  mode,
  patients,
  activePatient,
  ipAccounts,
  onLoginSuccess,
  onIpDeposit,
  onIpSettle,
  onBack,
  onHome,
  onEndSession,
  onRequestLogin,
  onNotify,
}: IpServicesPageProps) {
  const isDeposit = mode === 'ip-deposit';
  const patientOwnIp = activePatient
    ? ipAccounts.find((a) => a.uhid === activePatient.uhid)
    : undefined;
  const [selectedIpNo, setSelectedIpNo] = useState(
    patientOwnIp?.ipNo || ipAccounts[0]?.ipNo || ''
  );
  const [depositAmount, setDepositAmount] = useState('10000');
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi');
  const [completedReceipt, setCompletedReceipt] = useState<{
    ipNo: string;
    amount: number;
    refNo: string;
    receipt: PaymentReceipt;
  } | null>(null);

  useEffect(() => {
    if (patientOwnIp) {
      setSelectedIpNo(patientOwnIp.ipNo);
    }
  }, [patientOwnIp?.ipNo]);

  const account =
    ipAccounts.find((a) => a.ipNo === selectedIpNo) || patientOwnIp || ipAccounts[0];
  const balanceDue = account ? Math.max(0, account.totalBilled - account.depositsPaid) : 0;
  const payableAmount = isDeposit
    ? Math.max(500, Number(depositAmount) || 0)
    : balanceDue;

  const visualStep = !activePatient ? 1 : step === 1 ? 2 : step === 2 ? 3 : 4;

  const handleStepBack = () => {
    if (!activePatient) {
      onBack();
      return;
    }
    if (step === 3) {
      setCompletedReceipt(null);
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
    if (!account) return;
    if (isDeposit) {
      onIpDeposit(account.ipNo, payableAmount, receipt.methodLabel);
      const refNo = `DEP-${Math.floor(10000 + Math.random() * 89999)}`;
      setCompletedReceipt({ ipNo: account.ipNo, amount: payableAmount, refNo, receipt });
      setStep(3);
      onNotify(`₹${payableAmount.toLocaleString('en-IN')} deposited to ${account.ipNo}`);
    } else {
      onIpSettle(account.ipNo, payableAmount);
      const refNo = `CLR-${Math.floor(10000 + Math.random() * 89999)}`;
      setCompletedReceipt({ ipNo: account.ipNo, amount: payableAmount, refNo, receipt });
      setStep(3);
      onNotify(`IP Settlement completed for ${account.ipNo}`);
    }
  };

  return (
    <KioskServiceShell
      serviceId={mode}
      eyebrow={isDeposit ? 'INPATIENT ADVANCE' : 'DISCHARGE & SETTLEMENT'}
      sidebarTitle={isDeposit ? 'IP Deposit' : 'IP Settlement'}
      sidebarDescription={
        isDeposit
          ? 'Make an instant advance deposit toward an active inpatient bed account via UPI QR or Card.'
          : 'Review itemized inpatient hospital charges, settle the net balance, and print discharge clearance.'
      }
      pageTitle={
        !activePatient
          ? `Login to Access ${isDeposit ? 'IP Deposit' : 'IP Settlement'}`
          : step === 1
          ? isDeposit
            ? 'Select IP Account & Deposit Amount'
            : 'Review Itemized Inpatient Bill'
          : step === 2
          ? 'Complete Payment (UPI QR or Card)'
          : isDeposit
          ? 'IP Advance Deposit Receipt'
          : 'Discharge Clearance Issued'
      }
      steps={[
        { num: 1, title: 'Patient Login', subtitle: 'Verify mobile or ABHA QR', completed: Boolean(activePatient) },
        {
          num: 2,
          title: isDeposit ? 'Account & Amount' : 'Final Bill Summary',
          subtitle: isDeposit ? 'Select IP bed & deposit' : 'Verify itemized charges',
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
          title: isDeposit ? 'Deposit Receipt' : 'Discharge Gate Pass',
          subtitle: 'Printable hospital slip',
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
          serviceName={isDeposit ? 'IP Deposit' : 'IP Settlement'}
          reasonText="Log in with your mobile OTP or ABHA QR to view active inpatient accounts and process secure kiosk payments."
          patients={patients}
          onLoginSuccess={onLoginSuccess}
          onNotify={onNotify}
        />
      ) : step === 1 && account ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          <div className="xl:col-span-8 flex flex-col gap-5">
            {/* Active Inpatient Account Selector */}
            <div className="rounded-2xl border border-light-outline-variant bg-light-surface-container-lowest p-5 shadow-2xs flex flex-col gap-3">
              <span className="font-mono text-[11px] brand-text uppercase">
                ACTIVE INPATIENT ACCOUNTS
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {ipAccounts.map((acc) => {
                  const selected = acc.ipNo === account.ipNo;
                  const due = Math.max(0, acc.totalBilled - acc.depositsPaid);
                  return (
                    <button
                      key={acc.ipNo}
                      type="button"
                      onClick={() => setSelectedIpNo(acc.ipNo)}
                      className={`p-4 rounded-xl border-2 text-left transition-all cursor-pointer ${
                        selected
                          ? 'border-[var(--brand-primary)] bg-[var(--brand-tint)]/55 shadow-xs'
                          : 'border-light-outline-variant bg-light-surface-container-low hover:border-[var(--brand-primary)]/45'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-label-sm brand-text">{acc.ipNo}</span>
                        <span className="font-mono text-[11px] text-light-on-surface-variant">
                          Bed {acc.bedNo}
                        </span>
                      </div>
                      <span className="font-headline text-title-md text-light-on-surface block mt-1">
                        {acc.patientName}
                      </span>
                      <span className="font-body text-label-sm text-light-on-surface-variant block mt-0.5">
                        {acc.ward} · Due ₹{due.toLocaleString('en-IN')}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Deposit Amount Picker OR Itemized Settlement Breakdown */}
            {isDeposit ? (
              <div className="rounded-2xl border border-light-outline-variant bg-light-surface-container-lowest p-5 shadow-2xs flex flex-col gap-4">
                <div>
                  <h3 className="font-headline text-title-lg text-light-on-surface">
                    Choose Advance Deposit Amount
                  </h3>
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    Tap a quick preset or enter any custom amount (minimum ₹500).
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {['5000', '10000', '25000', String(balanceDue || 15000)].map((amt, idx) => (
                    <button
                      key={`${amt}-${idx}`}
                      type="button"
                      onClick={() => setDepositAmount(amt)}
                      className={`py-3 px-4 rounded-xl border-2 font-mono text-title-md tabular-nums cursor-pointer transition-all ${
                        depositAmount === amt
                          ? 'brand-bg text-white border-transparent shadow-xs'
                          : 'bg-light-surface-container-low border-light-outline-variant text-light-on-surface hover:border-[var(--brand-primary)]/50'
                      }`}
                    >
                      ₹{Number(amt).toLocaleString('en-IN')}
                    </button>
                  ))}
                </div>

                <label className="flex flex-col gap-1.5 max-w-xs">
                  <span className="font-label text-label-sm text-light-on-surface">
                    Custom Deposit Amount (₹)
                  </span>
                  <input
                    type="number"
                    min={500}
                    value={depositAmount}
                    onChange={(e) => setDepositAmount(e.target.value)}
                    className="px-4 py-3 rounded-xl border-2 border-light-outline-variant bg-white font-mono text-title-lg tabular-nums focus:outline-none focus:border-[var(--brand-primary)]"
                  />
                </label>
              </div>
            ) : (
              <div className="rounded-2xl border border-light-outline-variant bg-light-surface-container-lowest p-5 shadow-2xs flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-light-outline-variant">
                  <div>
                    <h3 className="font-headline text-title-lg text-light-on-surface">
                      Itemized Inpatient Bill — {account.patientName}
                    </h3>
                    <p className="font-body text-label-lg text-light-on-surface-variant">
                      {account.ward} · Bed {account.bedNo} · Consultant: {account.attendingDoctor}
                    </p>
                  </div>
                  <span className="font-mono text-label-sm px-3 py-1 rounded-md bg-light-surface-container-low border border-light-outline-variant">
                    {account.ipNo}
                  </span>
                </div>

                <div className="divide-y divide-light-outline-variant rounded-xl border border-light-outline-variant overflow-hidden">
                  {account.breakdown.map((row) => (
                    <div key={row.label} className="px-4 py-3.5 bg-white flex items-center justify-between">
                      <span className="font-body text-body-md text-light-on-surface">{row.label}</span>
                      <span className="font-mono text-body-md text-light-on-surface tabular-nums">
                        ₹{row.amount.toLocaleString('en-IN')}
                      </span>
                    </div>
                  ))}
                  <div className="px-4 py-3.5 bg-light-surface-container-low flex items-center justify-between">
                    <span className="font-label text-label-lg text-light-on-surface">
                      Total Hospital Charges
                    </span>
                    <span className="font-mono text-title-md tabular-nums">
                      ₹{account.totalBilled.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="px-4 py-3.5 bg-white flex items-center justify-between text-cat-emerald">
                    <span className="font-label text-label-lg">Less: Advance Deposits Paid</span>
                    <span className="font-mono text-title-md tabular-nums">
                      - ₹{account.depositsPaid.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="px-4 py-4 bg-[var(--brand-tint)] flex items-center justify-between">
                    <span className="font-headline text-title-md text-light-on-surface">
                      Net Payable Balance
                    </span>
                    <span className="font-mono text-headline-md brand-text tabular-nums">
                      ₹{balanceDue.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right Live Summary Rail */}
          <aside className="xl:col-span-4 rounded-2xl border border-light-outline-variant bg-light-surface-container-lowest p-5 shadow-2xs flex flex-col gap-4">
            <div>
              <span className="font-mono text-[11px] brand-text uppercase">ACCOUNT SUMMARY</span>
              <h3 className="font-headline text-title-lg text-light-on-surface mt-0.5">
                {account.patientName}
              </h3>
              <p className="font-body text-label-sm text-light-on-surface-variant">
                {account.ipNo} · {account.ward} ({account.bedNo})
              </p>
            </div>

            <div className="flex flex-col gap-2.5 pt-3 border-t border-light-outline-variant text-body-md">
              <div className="flex justify-between">
                <span className="text-light-on-surface-variant">Running Bill</span>
                <span className="font-mono tabular-nums">₹{account.totalBilled.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-light-on-surface-variant">Deposits Paid</span>
                <span className="font-mono text-cat-emerald tabular-nums">
                  ₹{account.depositsPaid.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-light-outline-variant">
                <span className="font-headline text-light-on-surface">Current Due</span>
                <span className="font-mono text-title-md text-cat-amber tabular-nums">
                  ₹{balanceDue.toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            {!isDeposit && balanceDue === 0 ? (
              <div className="p-4 rounded-xl bg-cat-emerald-tint border border-cat-emerald/30 flex flex-col gap-2">
                <span className="font-headline text-label-lg text-cat-emerald">
                  Account Already Settled
                </span>
                <p className="font-body text-label-sm text-light-on-surface-variant">
                  Zero balance due. Discharge gate pass is active at Nursing Station.
                </p>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="mt-1 py-2.5 px-4 rounded-xl brand-bg text-white font-label text-label-lg cursor-pointer"
                >
                  Print Clearance Slip
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setStep(2)}
                className="w-full py-3.5 px-5 rounded-xl brand-bg text-white font-label text-title-md hover:opacity-95 cursor-pointer shadow-sm inline-flex items-center justify-center gap-2"
              >
                <span>
                  {isDeposit
                    ? `Proceed to Pay ₹${payableAmount.toLocaleString('en-IN')}`
                    : `Settle ₹${payableAmount.toLocaleString('en-IN')}`}
                </span>
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  arrow_forward
                </span>
              </button>
            )}
          </aside>
        </div>
      ) : step === 2 && account ? (
        <div className="max-w-4xl">
          <KioskPaymentStep
            amount={payableAmount}
            patient={activePatient}
            summaryLabel={`${account.ipNo} · ${account.patientName}`}
            summarySubtitle={
              isDeposit
                ? `IP Advance Deposit for ${account.ward} (Bed ${account.bedNo})`
                : `Final Inpatient Settlement & Instant Discharge Clearance`
            }
            backLabel="Edit Details"
            paymentMethod={paymentMethod}
            onChangePaymentMethod={setPaymentMethod}
            onPaymentSuccess={handlePaymentSuccess}
            onBackToSlots={() => setStep(1)}
            onNotify={onNotify}
          />
        </div>
      ) : step === 3 && completedReceipt && account ? (
        <div id="kiosk-printable-slip" className="max-w-3xl flex flex-col gap-5">
          <div className="rounded-2xl bg-cat-emerald-tint border border-cat-emerald/30 p-5 flex items-center gap-4">
            <span className="w-14 h-14 rounded-2xl bg-cat-emerald text-white flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-3xl" aria-hidden="true">
                {isDeposit ? 'receipt_long' : 'verified'}
              </span>
            </span>
            <div>
              <h3 className="font-headline text-headline-md text-light-on-surface">
                {isDeposit ? 'IP Advance Deposit Received' : 'Discharge Clearance Issued'}
              </h3>
              <p className="font-body text-body-md text-light-on-surface-variant mt-0.5">
                Ref <strong className="font-mono">{completedReceipt.refNo}</strong> · Paid via{' '}
                <strong>{completedReceipt.receipt.methodLabel}</strong>
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-light-outline-variant bg-light-surface-container-lowest p-6 grid grid-cols-2 sm:grid-cols-4 gap-4 shadow-2xs">
            <div>
              <span className="font-label text-label-sm text-light-on-surface-variant block">
                IP Patient
              </span>
              <span className="font-headline text-title-md">{account.patientName}</span>
            </div>
            <div>
              <span className="font-label text-label-sm text-light-on-surface-variant block">
                IP Number
              </span>
              <span className="font-mono text-title-md">{account.ipNo}</span>
            </div>
            <div>
              <span className="font-label text-label-sm text-light-on-surface-variant block">
                Amount Paid
              </span>
              <span className="font-mono text-title-md text-cat-emerald tabular-nums">
                ₹{completedReceipt.amount.toLocaleString('en-IN')}
              </span>
            </div>
            <div>
              <span className="font-label text-label-sm text-light-on-surface-variant block">
                Remaining Due
              </span>
              <span className="font-mono text-title-md text-light-on-surface tabular-nums">
                ₹{balanceDue.toLocaleString('en-IN')}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                setCompletedReceipt(null);
                setStep(1);
              }}
              className="px-5 py-3 rounded-xl border border-light-outline-variant bg-light-surface-container-lowest font-label text-label-lg cursor-pointer"
            >
              {isDeposit ? 'Make Another Deposit' : 'Back to IP Accounts'}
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
                <span>{isDeposit ? 'Print Deposit Receipt' : 'Print Clearance'}</span>
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </KioskServiceShell>
  );
}
