import { useState } from 'react';
import {
  CARE_PLANS,
  CHECKUP_PACKAGES,
  IpAccountRecord,
  LabReportRecord,
  OpBillRecord,
  PatientRecord,
  PendingOrderRecord,
  ServiceId,
} from '../../data/kioskData';
import { PatientSelectorBar } from './PatientSelectorBar';

interface BillingViewsProps {
  serviceId: ServiceId;
  patients: PatientRecord[];
  opBills: OpBillRecord[];
  reports: LabReportRecord[];
  ipAccounts: IpAccountRecord[];
  pendingOrders: PendingOrderRecord[];
  onIpDeposit: (ipNo: string, amount: number, method: string) => void;
  onIpSettle: (ipNo: string, amount: number) => void;
  onPayOrder: (orderId: string, method: string) => void;
  onEnrollPlanOrPackage: (title: string, price: number) => void;
  onNotify: (msg: string) => void;
}

export function BillingAndRecordsViews({
  serviceId,
  patients,
  opBills,
  reports,
  ipAccounts,
  pendingOrders,
  onIpDeposit,
  onIpSettle,
  onPayOrder,
  onEnrollPlanOrPackage,
  onNotify,
}: BillingViewsProps) {
  const [selectedUhid, setSelectedUhid] = useState(patients[0]?.uhid || '');
  const [paymentMethod, setPaymentMethod] = useState<'UPI QR' | 'Debit / Credit Card' | 'NetBanking'>('UPI QR');

  // IP Deposit state
  const [selectedIpNo, setSelectedIpNo] = useState(ipAccounts[0]?.ipNo || '');
  const [depositAmount, setDepositAmount] = useState('10000');
  const [depositReceipt, setDepositReceipt] = useState<{ ipNo: string; amount: number; receiptNo: string } | null>(null);

  // IP Settlement state
  const [settledIpNo, setSettledIpNo] = useState<string | null>(null);

  // OP Bills state
  const [selectedBillNo, setSelectedBillNo] = useState(opBills[0]?.billNo || '');

  // Reports state
  const [selectedReportId, setSelectedReportId] = useState(reports[0]?.reportId || '');

  // Brochure / Packages state
  const [enrolledItem, setEnrolledItem] = useState<{ name: string; price: number; refId: string } | null>(null);

  if (serviceId === 'ip-deposit') {
    const account = ipAccounts.find((a) => a.ipNo === selectedIpNo) || ipAccounts[0];
    const balanceDue = account ? Math.max(0, account.totalBilled - account.depositsPaid) : 0;

    if (depositReceipt && account) {
      return (
        <div id="kiosk-printable-slip" className="flex flex-col gap-5">
          <div className="rounded-lg bg-cat-emerald-tint border border-cat-emerald/30 p-5 flex items-center gap-4">
            <span className="w-12 h-12 rounded-full bg-cat-emerald text-white flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-2xl">receipt_long</span>
            </span>
            <div>
              <h3 className="font-headline text-headline-md text-light-on-surface">
                IP Advance Deposit Received
              </h3>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Receipt <strong className="font-mono">{depositReceipt.receiptNo}</strong> credited to IP Account {depositReceipt.ipNo}
              </p>
            </div>
          </div>

          <div className="p-5 rounded-lg border border-light-outline-variant bg-light-surface-container-low grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <span className="font-label text-label-sm text-light-on-surface-variant block">Patient</span>
              <span className="font-label text-title-md">{account.patientName}</span>
            </div>
            <div>
              <span className="font-label text-label-sm text-light-on-surface-variant block">IP Number</span>
              <span className="font-mono text-title-md">{account.ipNo}</span>
            </div>
            <div>
              <span className="font-label text-label-sm text-light-on-surface-variant block">Deposited Now</span>
              <span className="font-mono text-title-md text-cat-emerald tabular-nums">
                ₹{depositReceipt.amount.toLocaleString('en-IN')}
              </span>
            </div>
            <div>
              <span className="font-label text-label-sm text-light-on-surface-variant block">Remaining Balance</span>
              <span className="font-mono text-title-md text-light-on-surface tabular-nums">
                ₹{balanceDue.toLocaleString('en-IN')}
              </span>
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setDepositReceipt(null)}
              className="px-4 py-2.5 rounded-md border border-light-outline-variant bg-light-surface-container-lowest font-label text-label-lg cursor-pointer"
            >
              Make Another Deposit
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md brand-bg text-white font-label text-label-lg cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-md">print</span>
              Print Deposit Receipt
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="flex flex-col gap-5">
        <div className="flex flex-wrap gap-3">
          {ipAccounts.map((acc) => (
            <button
              key={acc.ipNo}
              type="button"
              onClick={() => setSelectedIpNo(acc.ipNo)}
              className={`px-4 py-3 rounded-lg border text-left cursor-pointer ${
                acc.ipNo === account?.ipNo
                  ? 'border-[var(--brand-primary)] bg-[var(--brand-tint)]'
                  : 'border-light-outline-variant bg-light-surface-container-low'
              }`}
            >
              <span className="font-mono text-label-sm brand-text block">{acc.ipNo} · Bed {acc.bedNo}</span>
              <span className="font-label text-title-md text-light-on-surface">{acc.patientName}</span>
            </button>
          ))}
        </div>

        {account && (
          <div className="p-5 rounded-lg border border-light-outline-variant bg-light-surface-container-low flex flex-col gap-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pb-4 border-b border-light-outline-variant">
              <div>
                <span className="font-label text-label-sm text-light-on-surface-variant block">Ward &amp; Bed</span>
                <span className="font-body text-body-md text-light-on-surface">{account.ward}</span>
              </div>
              <div>
                <span className="font-label text-label-sm text-light-on-surface-variant block">Running Bill</span>
                <span className="font-mono text-title-md tabular-nums">₹{account.totalBilled.toLocaleString('en-IN')}</span>
              </div>
              <div>
                <span className="font-label text-label-sm text-light-on-surface-variant block">Deposits Paid</span>
                <span className="font-mono text-title-md text-cat-emerald tabular-nums">₹{account.depositsPaid.toLocaleString('en-IN')}</span>
              </div>
              <div>
                <span className="font-label text-label-sm text-light-on-surface-variant block">Current Due</span>
                <span className="font-mono text-title-md text-cat-amber tabular-nums">₹{balanceDue.toLocaleString('en-IN')}</span>
              </div>
            </div>

            <div>
              <span className="font-label text-label-sm text-light-on-surface block mb-2">
                Select Deposit Amount
              </span>
              <div className="flex flex-wrap gap-2 mb-3">
                {['5000', '10000', '25000', String(balanceDue || 5000)].map((amt, idx) => (
                  <button
                    key={`${amt}-${idx}`}
                    type="button"
                    onClick={() => setDepositAmount(amt)}
                    className={`px-4 py-2 rounded-md border font-mono text-label-lg cursor-pointer ${
                      depositAmount === amt
                        ? 'brand-bg text-white border-transparent'
                        : 'bg-white border-light-outline-variant text-light-on-surface'
                    }`}
                  >
                    ₹{Number(amt).toLocaleString('en-IN')}
                  </button>
                ))}
              </div>
              <input
                type="number"
                min={500}
                value={depositAmount}
                onChange={(e) => setDepositAmount(e.target.value)}
                className="w-full sm:w-64 px-3.5 py-2.5 rounded-md border border-light-outline-variant bg-white font-mono text-title-md"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-light-outline-variant">
              <div className="flex flex-wrap gap-2">
                {(['UPI QR', 'Debit / Credit Card', 'NetBanking'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setPaymentMethod(m)}
                    className={`px-3.5 py-2 rounded-md border font-label text-label-sm cursor-pointer ${
                      paymentMethod === m
                        ? 'border-[var(--brand-primary)] bg-white brand-text'
                        : 'border-light-outline-variant bg-light-surface-container'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  const num = Math.max(500, Number(depositAmount) || 0);
                  onIpDeposit(account.ipNo, num, paymentMethod);
                  const rNo = `DEP-${Math.floor(10000 + Math.random() * 89999)}`;
                  setDepositReceipt({ ipNo: account.ipNo, amount: num, receiptNo: rNo });
                  onNotify(`₹${num.toLocaleString('en-IN')} deposited to ${account.ipNo}`);
                }}
                className="px-6 py-3 rounded-md brand-bg text-white font-label text-title-md cursor-pointer"
              >
                Pay Deposit ₹{(Number(depositAmount) || 0).toLocaleString('en-IN')}
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (serviceId === 'ip-settlement') {
    const account = ipAccounts.find((a) => a.ipNo === selectedIpNo) || ipAccounts[0];
    const netPayable = account ? Math.max(0, account.totalBilled - account.depositsPaid) : 0;

    return (
      <div className="flex flex-col gap-5">
        <div className="flex flex-wrap gap-3">
          {ipAccounts.map((acc) => (
            <button
              key={acc.ipNo}
              type="button"
              onClick={() => {
                setSelectedIpNo(acc.ipNo);
                setSettledIpNo(null);
              }}
              className={`px-4 py-3 rounded-lg border text-left cursor-pointer ${
                acc.ipNo === account?.ipNo
                  ? 'border-[var(--brand-primary)] bg-[var(--brand-tint)]'
                  : 'border-light-outline-variant bg-light-surface-container-low'
              }`}
            >
              <span className="font-mono text-label-sm brand-text block">{acc.ipNo}</span>
              <span className="font-label text-title-md text-light-on-surface">{acc.patientName}</span>
            </button>
          ))}
        </div>

        {account && (
          <div id="kiosk-printable-slip" className="p-5 rounded-lg border border-light-outline-variant bg-light-surface-container-low flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-light-outline-variant">
              <div>
                <h3 className="font-headline text-title-lg text-light-on-surface">
                  Final Inpatient Settlement Summary — {account.patientName}
                </h3>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  {account.ward} · Bed {account.bedNo} · Consultant: {account.attendingDoctor}
                </p>
              </div>
              <span className="font-mono text-label-sm px-3 py-1 rounded-sm bg-white border border-light-outline-variant">
                {account.ipNo}
              </span>
            </div>

            <div className="divide-y divide-light-outline-variant bg-white rounded-md border border-light-outline-variant">
              {account.breakdown.map((row) => (
                <div key={row.label} className="px-4 py-3 flex items-center justify-between">
                  <span className="font-body text-body-md text-light-on-surface">{row.label}</span>
                  <span className="font-mono text-body-md text-light-on-surface tabular-nums">
                    ₹{row.amount.toLocaleString('en-IN')}
                  </span>
                </div>
              ))}
              <div className="px-4 py-3 flex items-center justify-between bg-light-surface-container-low">
                <span className="font-label text-label-lg text-light-on-surface">Total Hospital Charges</span>
                <span className="font-mono text-title-md tabular-nums">
                  ₹{account.totalBilled.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="px-4 py-3 flex items-center justify-between text-cat-emerald">
                <span className="font-label text-label-lg">Less: Advance Deposits Paid</span>
                <span className="font-mono text-title-md tabular-nums">
                  - ₹{account.depositsPaid.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="px-4 py-3 flex items-center justify-between bg-[var(--brand-tint)]">
                <span className="font-headline text-title-md text-light-on-surface">Net Payable Balance</span>
                <span className="font-mono text-headline-md brand-text tabular-nums">
                  ₹{netPayable.toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            {settledIpNo === account.ipNo || netPayable === 0 ? (
              <div className="p-4 rounded-lg bg-cat-emerald-tint border border-cat-emerald/30 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-cat-emerald text-2xl">verified</span>
                  <div>
                    <span className="font-label text-title-md text-light-on-surface block">
                      Discharge Clearance Issued
                    </span>
                    <span className="font-body text-body-md text-light-on-surface-variant">
                      Account settled in full. Gate pass sent to Nursing Station.
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-md brand-bg text-white font-label text-label-lg cursor-pointer"
                >
                  <span className="material-symbols-outlined text-title-md">print</span>
                  Print Clearance
                </button>
              </div>
            ) : (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    onIpSettle(account.ipNo, netPayable);
                    setSettledIpNo(account.ipNo);
                    onNotify(`IP Settlement completed for ${account.ipNo}`);
                  }}
                  className="px-6 py-3 rounded-md brand-bg text-white font-label text-title-md cursor-pointer"
                >
                  Settle ₹{netPayable.toLocaleString('en-IN')} &amp; Issue Clearance
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  if (serviceId === 'print-op-bills') {
    const patientBills = opBills.filter((b) => !selectedUhid || b.uhid === selectedUhid);
    const activeBill = patientBills.find((b) => b.billNo === selectedBillNo) || patientBills[0] || opBills[0];

    return (
      <div className="flex flex-col gap-5">
        <PatientSelectorBar
          patients={patients}
          selectedUhid={selectedUhid}
          onSelectUhid={(u) => {
            setSelectedUhid(u);
            const first = opBills.find((b) => b.uhid === u);
            if (first) setSelectedBillNo(first.billNo);
          }}
        />

        {patientBills.length === 0 ? (
          <div className="p-6 rounded-lg border border-light-outline-variant bg-light-surface-container-low text-center">
            <p className="font-body text-body-md text-light-on-surface-variant">
              No OP bills found for UHID {selectedUhid}. Select another patient above.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="flex flex-col gap-2">
              {patientBills.map((bill) => (
                <button
                  key={bill.billNo}
                  type="button"
                  onClick={() => setSelectedBillNo(bill.billNo)}
                  className={`p-4 rounded-lg border text-left cursor-pointer ${
                    activeBill?.billNo === bill.billNo
                      ? 'border-[var(--brand-primary)] bg-[var(--brand-tint)]'
                      : 'border-light-outline-variant bg-light-surface-container-low'
                  }`}
                >
                  <span className="font-mono text-label-sm brand-text block">{bill.billNo}</span>
                  <span className="font-label text-title-md text-light-on-surface block">{bill.department}</span>
                  <span className="font-body text-label-sm text-light-on-surface-variant">
                    {bill.date} · ₹{bill.paidAmount.toLocaleString('en-IN')}
                  </span>
                </button>
              ))}
            </div>

            {activeBill && (
              <div id="kiosk-printable-slip" className="lg:col-span-2 p-5 rounded-lg border border-light-outline-variant bg-white flex flex-col gap-4">
                <div className="flex items-start justify-between border-b border-light-outline-variant pb-3">
                  <div>
                    <span className="font-mono text-label-sm brand-text">TRIOTREE HOSPITALS • OP RECEIPT</span>
                    <h4 className="font-headline text-title-lg text-light-on-surface">{activeBill.patientName}</h4>
                    <p className="font-body text-label-sm text-light-on-surface-variant">
                      UHID: {activeBill.uhid} · {activeBill.doctorName}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="font-mono text-title-md text-light-on-surface block">{activeBill.billNo}</span>
                    <span className="font-body text-label-sm text-light-on-surface-variant">{activeBill.date}</span>
                  </div>
                </div>

                <div className="divide-y divide-light-outline-variant">
                  {activeBill.items.map((item) => (
                    <div key={item.description} className="py-2.5 flex items-center justify-between">
                      <div>
                        <span className="font-body text-body-md text-light-on-surface">{item.description}</span>
                        <span className="font-mono text-label-sm text-light-on-surface-variant ml-2">x{item.qty}</span>
                      </div>
                      <span className="font-mono text-body-md tabular-nums">₹{(item.qty * item.rate).toLocaleString('en-IN')}</span>
                    </div>
                  ))}
                </div>

                <div className="pt-3 border-t border-light-outline-variant flex items-center justify-between">
                  <div>
                    <span className="font-label text-label-sm text-cat-emerald block">PAID ({activeBill.paymentMode})</span>
                    {activeBill.discount > 0 && (
                      <span className="font-body text-label-sm text-light-on-surface-variant">
                        Discount applied: ₹{activeBill.discount}
                      </span>
                    )}
                  </div>
                  <span className="font-mono text-headline-md brand-text tabular-nums">
                    ₹{activeBill.paidAmount.toLocaleString('en-IN')}
                  </span>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      onNotify(`Printing receipt ${activeBill.billNo}...`);
                      window.print();
                    }}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md brand-bg text-white font-label text-label-lg cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-title-md">print</span>
                    Print OP Bill
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  if (serviceId === 'reports') {
    const patientReports = reports.filter((r) => !selectedUhid || r.uhid === selectedUhid);
    const activeReport = patientReports.find((r) => r.reportId === selectedReportId) || patientReports[0];

    return (
      <div className="flex flex-col gap-5">
        <PatientSelectorBar
          patients={patients}
          selectedUhid={selectedUhid}
          onSelectUhid={(u) => {
            setSelectedUhid(u);
            const first = reports.find((r) => r.uhid === u);
            if (first) setSelectedReportId(first.reportId);
          }}
        />

        {patientReports.length === 0 ? (
          <div className="p-6 rounded-lg border border-light-outline-variant bg-light-surface-container-low text-center">
            <p className="font-body text-body-md text-light-on-surface-variant">
              No diagnostic reports available yet for UHID {selectedUhid}.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="flex flex-col gap-2">
              {patientReports.map((rep) => (
                <button
                  key={rep.reportId}
                  type="button"
                  onClick={() => setSelectedReportId(rep.reportId)}
                  className={`p-4 rounded-lg border text-left cursor-pointer ${
                    activeReport?.reportId === rep.reportId
                      ? 'border-[var(--brand-primary)] bg-[var(--brand-tint)]'
                      : 'border-light-outline-variant bg-light-surface-container-low'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-label-sm brand-text">{rep.reportId}</span>
                    <span className="px-2 py-0.5 rounded-sm bg-cat-emerald-tint text-cat-emerald font-label text-label-sm">
                      {rep.status}
                    </span>
                  </div>
                  <span className="font-label text-title-md text-light-on-surface block mt-1">{rep.testName}</span>
                  <span className="font-body text-label-sm text-light-on-surface-variant">{rep.reportedAt}</span>
                </button>
              ))}
            </div>

            {activeReport && (
              <div id="kiosk-printable-slip" className="lg:col-span-2 p-5 rounded-lg border border-light-outline-variant bg-white flex flex-col gap-4">
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-light-outline-variant pb-3">
                  <div>
                    <span className="font-mono text-label-sm brand-text">{activeReport.category.toUpperCase()} REPORT</span>
                    <h4 className="font-headline text-title-lg text-light-on-surface">{activeReport.testName}</h4>
                    <p className="font-body text-label-sm text-light-on-surface-variant">
                      {activeReport.patientName} ({activeReport.uhid}) · Ordered by {activeReport.orderedBy}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onNotify(`Downloading & printing ${activeReport.reportId}...`);
                      window.print();
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-md brand-bg text-white font-label text-label-sm cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-title-md">print</span>
                    Print / Save PDF
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-light-outline-variant text-label-sm text-light-on-surface-variant">
                        <th className="py-2 pr-3 font-label">Parameter</th>
                        <th className="py-2 px-3 font-label text-right">Result</th>
                        <th className="py-2 px-3 font-label">Unit</th>
                        <th className="py-2 px-3 font-label">Ref. Interval</th>
                        <th className="py-2 pl-3 font-label text-right">Flag</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-light-outline-variant">
                      {activeReport.parameters.map((param) => (
                        <tr key={param.name} className="text-body-md">
                          <td className="py-2.5 pr-3 font-medium text-light-on-surface">{param.name}</td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold">{param.result}</td>
                          <td className="py-2.5 px-3 text-light-on-surface-variant">{param.unit}</td>
                          <td className="py-2.5 px-3 font-mono text-label-sm text-light-on-surface-variant">{param.referenceRange}</td>
                          <td className="py-2.5 pl-3 text-right">
                            <span
                              className={`px-2 py-0.5 rounded-sm font-label text-label-sm ${
                                param.status === 'Normal'
                                  ? 'bg-cat-emerald-tint text-cat-emerald'
                                  : 'bg-cat-amber-tint text-cat-amber'
                              }`}
                            >
                              {param.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="p-3 rounded-md bg-light-surface-container-low border border-light-outline-variant">
                  <span className="font-label text-label-sm text-light-on-surface block">Clinical Interpretation</span>
                  <p className="font-body text-body-md text-light-on-surface-variant mt-0.5">{activeReport.summary}</p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  if (
    serviceId === 'physician-order-billing' ||
    serviceId === 'consultation-billing' ||
    serviceId === 'consumable-billing'
  ) {
    const kindMap = {
      'physician-order-billing': 'physician-order',
      'consultation-billing': 'consultation',
      'consumable-billing': 'consumable',
    } as const;
    const targetKind = kindMap[serviceId];
    const matchingOrders = pendingOrders.filter((o) => o.kind === targetKind);

    return (
      <div className="flex flex-col gap-5">
        {matchingOrders.map((order) => {
          const total = order.items.reduce((acc, it) => acc + it.qty * it.price, 0);
          return (
            <div
              key={order.orderId}
              id={order.paid ? 'kiosk-printable-slip' : undefined}
              className="p-5 rounded-lg border border-light-outline-variant bg-light-surface-container-low flex flex-col gap-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-light-outline-variant">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-label-sm brand-text">{order.orderId}</span>
                    <span className="text-light-on-surface-variant">·</span>
                    <span className="font-headline text-title-md text-light-on-surface">{order.patientName}</span>
                    <span className="font-mono text-label-sm text-light-on-surface-variant">({order.uhid})</span>
                  </div>
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    Prescribed by {order.doctorName} · {order.date}
                  </p>
                </div>
                <span
                  className={`px-3 py-1 rounded-sm font-label text-label-sm ${
                    order.paid ? 'bg-cat-emerald-tint text-cat-emerald' : 'bg-cat-amber-tint text-cat-amber'
                  }`}
                >
                  {order.paid ? 'Paid & Cleared' : 'Payment Pending'}
                </span>
              </div>

              <div className="bg-white rounded-md border border-light-outline-variant divide-y divide-light-outline-variant">
                {order.items.map((item) => (
                  <div key={item.id} className="px-4 py-3 flex items-center justify-between gap-4">
                    <div>
                      <span className="font-body text-body-md text-light-on-surface block">{item.name}</span>
                      <span className="font-mono text-label-sm text-light-on-surface-variant">
                        Code: {item.code} · Qty: {item.qty}
                      </span>
                    </div>
                    <span className="font-mono text-title-md tabular-nums">
                      ₹{(item.qty * item.price).toLocaleString('en-IN')}
                    </span>
                  </div>
                ))}
                <div className="px-4 py-3 flex items-center justify-between bg-[var(--brand-tint)]">
                  <span className="font-headline text-title-md">Total Amount</span>
                  <span className="font-mono text-headline-md brand-text tabular-nums">
                    ₹{total.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2">
                  {(['UPI QR', 'Debit / Credit Card', 'NetBanking'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setPaymentMethod(m)}
                      className={`px-3 py-1.5 rounded-md border font-label text-label-sm cursor-pointer ${
                        paymentMethod === m
                          ? 'border-[var(--brand-primary)] bg-white brand-text'
                          : 'border-light-outline-variant bg-light-surface-container'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
                {order.paid ? (
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md border border-light-outline-variant bg-white font-label text-label-lg cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-title-md">print</span>
                    Print Paid Slip
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      onPayOrder(order.orderId, paymentMethod);
                      onNotify(`Order ${order.orderId} paid via ${paymentMethod}`);
                    }}
                    className="px-6 py-2.5 rounded-md brand-bg text-white font-label text-title-md cursor-pointer"
                  >
                    Pay ₹{total.toLocaleString('en-IN')} Now
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  if (serviceId === 'health-checkup-brochure') {
    if (enrolledItem) {
      return (
        <div id="kiosk-printable-slip" className="flex flex-col gap-5">
          <div className="rounded-lg bg-cat-emerald-tint border border-cat-emerald/30 p-5 flex items-center gap-4">
            <span className="w-12 h-12 rounded-full bg-cat-emerald text-white flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-2xl">health_and_safety</span>
            </span>
            <div>
              <h3 className="font-headline text-headline-md text-light-on-surface">
                Health Check-up Package Booked
              </h3>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Reference <strong className="font-mono">{enrolledItem.refId}</strong> · Report at Preventive Lounge (1st Floor)
              </p>
            </div>
          </div>
          <div className="p-5 rounded-lg border border-light-outline-variant bg-light-surface-container-low flex items-center justify-between">
            <div>
              <span className="font-headline text-title-lg block">{enrolledItem.name}</span>
              <span className="font-body text-body-md text-light-on-surface-variant">
                10–12 hours overnight fasting recommended prior to sample collection
              </span>
            </div>
            <span className="font-mono text-headline-md brand-text tabular-nums">
              ₹{enrolledItem.price.toLocaleString('en-IN')}
            </span>
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setEnrolledItem(null)}
              className="px-4 py-2.5 rounded-md border border-light-outline-variant bg-white font-label text-label-lg cursor-pointer"
            >
              Browse More Packages
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md brand-bg text-white font-label text-label-lg cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-md">print</span>
              Print Voucher
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {CHECKUP_PACKAGES.map((pkg) => (
          <div
            key={pkg.id}
            className="p-5 rounded-lg border border-light-outline-variant bg-light-surface-container-low flex flex-col justify-between gap-4"
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="font-mono text-label-sm brand-text">
                    {pkg.testsCount} TESTS · {pkg.duration}
                  </span>
                  <h4 className="font-headline text-title-lg text-light-on-surface mt-0.5">{pkg.name}</h4>
                  <p className="font-body text-body-md text-light-on-surface-variant">{pkg.subtitle}</p>
                </div>
                <div className="text-right shrink-0">
                  <span className="font-mono text-headline-md brand-text tabular-nums block">
                    ₹{pkg.price.toLocaleString('en-IN')}
                  </span>
                  <span className="font-mono text-label-sm text-light-on-surface-variant line-through">
                    ₹{pkg.originalPrice.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>
              <ul className="mt-3 grid grid-cols-1 gap-1.5 text-body-md text-light-on-surface-variant">
                {pkg.highlights.map((h) => (
                  <li key={h} className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-cat-emerald text-title-md">check</span>
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-light-outline-variant">
              <span className="font-label text-label-sm text-cat-amber">
                {pkg.fastingRequired ? 'Fasting Required' : 'No Fasting'}
              </span>
              <button
                type="button"
                onClick={() => {
                  const refId = `CHK-${Math.floor(1000 + Math.random() * 8999)}`;
                  onEnrollPlanOrPackage(pkg.name, pkg.price);
                  setEnrolledItem({ name: pkg.name, price: pkg.price, refId });
                  onNotify(`Booked ${pkg.name} (${refId})`);
                }}
                className="px-5 py-2 rounded-md brand-bg text-white font-label text-label-sm cursor-pointer"
              >
                Avail Package
              </button>
            </div>
          </div>
        ))}
      </div>
    );
  }

  // package-and-plan
  if (enrolledItem) {
    return (
      <div id="kiosk-printable-slip" className="flex flex-col gap-5">
        <div className="rounded-lg bg-cat-emerald-tint border border-cat-emerald/30 p-5 flex items-center gap-4">
          <span className="w-12 h-12 rounded-full bg-cat-emerald text-white flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-2xl">workspace_premium</span>
          </span>
          <div>
            <h3 className="font-headline text-headline-md text-light-on-surface">
              Care Plan Enrollment Confirmed
            </h3>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Plan Reference <strong className="font-mono">{enrolledItem.refId}</strong> · Care Coordinator assigned
            </p>
          </div>
        </div>
        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={() => setEnrolledItem(null)}
            className="px-4 py-2.5 rounded-md border border-light-outline-variant bg-white font-label text-label-lg cursor-pointer"
          >
            View All Plans
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md brand-bg text-white font-label text-label-lg cursor-pointer"
          >
            <span className="material-symbols-outlined text-title-md">print</span>
            Print Plan Slip
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {CARE_PLANS.map((plan) => (
        <div
          key={plan.id}
          className="p-5 rounded-lg border border-light-outline-variant bg-light-surface-container-low flex flex-col justify-between gap-4"
        >
          <div>
            <span className="font-mono text-label-sm brand-text">{plan.category}</span>
            <h4 className="font-headline text-title-lg text-light-on-surface mt-1">{plan.name}</h4>
            <p className="font-mono text-headline-md text-light-on-surface tabular-nums mt-2">
              ₹{plan.price.toLocaleString('en-IN')}
            </p>
            <p className="font-body text-label-sm text-light-on-surface-variant mt-1">
              {plan.stayDays} · {plan.coverage}
            </p>
            <ul className="mt-4 flex flex-col gap-2 text-body-md text-light-on-surface-variant">
              {plan.inclusions.map((inc) => (
                <li key={inc} className="flex items-start gap-2">
                  <span className="material-symbols-outlined text-cat-emerald text-title-md shrink-0">check_circle</span>
                  <span>{inc}</span>
                </li>
              ))}
            </ul>
          </div>
          <button
            type="button"
            onClick={() => {
              const refId = `PLN-${Math.floor(1000 + Math.random() * 8999)}`;
              onEnrollPlanOrPackage(plan.name, plan.price);
              setEnrolledItem({ name: plan.name, price: plan.price, refId });
              onNotify(`Enrolled in ${plan.name} (${refId})`);
            }}
            className="w-full py-2.5 rounded-md brand-bg text-white font-label text-label-lg cursor-pointer"
          >
            Select &amp; Enroll
          </button>
        </div>
      ))}
    </div>
  );
}
