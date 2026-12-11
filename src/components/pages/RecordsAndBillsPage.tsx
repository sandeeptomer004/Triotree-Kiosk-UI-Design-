import { useState } from 'react';
import {
  LabReportRecord,
  OpBillRecord,
  PatientRecord,
} from '../../data/kioskData';
import { KioskInlineLoginGate } from '../KioskInlineLoginGate';
import { KioskServiceShell } from '../KioskServiceShell';

interface RecordsAndBillsPageProps {
  mode: 'print-op-bills' | 'reports';
  patients: PatientRecord[];
  activePatient: PatientRecord | null;
  opBills: OpBillRecord[];
  reports: LabReportRecord[];
  onLoginSuccess: (patient: PatientRecord, isNew?: boolean) => void;
  onSwitchToBooking: () => void;
  onBack: () => void;
  onHome: () => void;
  onEndSession: () => void;
  onRequestLogin: () => void;
  onNotify: (msg: string) => void;
}

export function RecordsAndBillsPage({
  mode,
  patients,
  activePatient,
  opBills,
  reports,
  onLoginSuccess,
  onSwitchToBooking,
  onBack,
  onHome,
  onEndSession,
  onRequestLogin,
  onNotify,
}: RecordsAndBillsPageProps) {
  const isBills = mode === 'print-op-bills';
  const [selectedBillNo, setSelectedBillNo] = useState('');
  const [selectedReportId, setSelectedReportId] = useState('');
  const [reportCategory, setReportCategory] = useState<'All' | 'Pathology' | 'Radiology' | 'Cardiology'>('All');

  const patientBills = activePatient
    ? opBills.filter((b) => b.uhid === activePatient.uhid)
    : [];
  const activeBill =
    patientBills.find((b) => b.billNo === selectedBillNo) || patientBills[0] || null;

  const allPatientReports = activePatient
    ? reports.filter((r) => r.uhid === activePatient.uhid)
    : [];
  const filteredReports =
    reportCategory === 'All'
      ? allPatientReports
      : allPatientReports.filter((r) => r.category === reportCategory);
  const activeReport =
    filteredReports.find((r) => r.reportId === selectedReportId) || filteredReports[0] || null;

  return (
    <KioskServiceShell
      serviceId={mode}
      eyebrow={isBills ? 'OUTPATIENT BILLING ARCHIVE' : 'DIAGNOSTIC REPORTS'}
      sidebarTitle={isBills ? 'Print OP Bills' : 'Lab & Diagnostic Reports'}
      sidebarDescription={
        isBills
          ? 'View itemized outpatient receipts linked to your UHID and print verified hospital bills.'
          : 'Inspect your pathology, radiology, and cardiology reports with reference intervals and instant printing.'
      }
      pageTitle={
        !activePatient
          ? isBills
            ? 'Login to View Your OP Bills'
            : 'Login to View Your Lab Reports'
          : isBills
          ? `OP Bills & Receipts (${patientBills.length})`
          : `Diagnostic Reports (${allPatientReports.length})`
      }
      pageSubtitle={
        activePatient
          ? `Showing verified records strictly for ${activePatient.name} (${activePatient.uhid})`
          : undefined
      }
      steps={[
        { num: 1, title: 'Patient Login', subtitle: 'Verify mobile or ABHA QR', completed: Boolean(activePatient) },
        {
          num: 2,
          title: isBills ? 'Select & Print Bill' : 'Review & Print Report',
          subtitle: isBills ? 'Verified thermal / A4 slip' : 'Full lab values & summary',
        },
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
          serviceName={isBills ? 'Print OP Bills' : 'Lab & Diagnostic Reports'}
          reasonText={
            isBills
              ? 'For your privacy, OP bills are shown only after you verify your mobile number or ABHA QR.'
              : 'For patient confidentiality, diagnostic reports are unlocked only after you log in.'
          }
          patients={patients}
          onLoginSuccess={onLoginSuccess}
          onNotify={onNotify}
        />
      ) : isBills ? (
        patientBills.length === 0 ? (
          <div className="max-w-2xl rounded-2xl border border-light-outline-variant bg-light-surface-container-lowest p-10 text-center flex flex-col items-center gap-3">
            <span className="material-symbols-outlined text-4xl text-light-on-surface-variant" aria-hidden="true">
              receipt_long
            </span>
            <h3 className="font-headline text-title-lg text-light-on-surface">
              No OP bills found for {activePatient.name}
            </h3>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Any appointment or outpatient bill paid at this kiosk will appear here immediately.
            </p>
            <button
              type="button"
              onClick={onSwitchToBooking}
              className="mt-1 px-6 py-3 rounded-xl brand-bg text-white font-label text-label-lg cursor-pointer"
            >
              Book an OPD Appointment
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            {/* Left Bill List */}
            <div className="xl:col-span-4 flex flex-col gap-3">
              {patientBills.map((bill) => {
                const selected = activeBill?.billNo === bill.billNo;
                return (
                  <button
                    key={bill.billNo}
                    type="button"
                    onClick={() => setSelectedBillNo(bill.billNo)}
                    className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                      selected
                        ? 'border-[var(--brand-primary)] bg-[var(--brand-tint)]/55 shadow-xs'
                        : 'border-light-outline-variant bg-light-surface-container-lowest hover:border-[var(--brand-primary)]/45'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-label-sm brand-text">{bill.billNo}</span>
                      <span className="font-mono text-title-md text-light-on-surface tabular-nums font-semibold">
                        ₹{bill.paidAmount.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <span className="font-headline text-title-md text-light-on-surface block mt-1">
                      {bill.department}
                    </span>
                    <span className="font-body text-label-sm text-light-on-surface-variant block mt-0.5">
                      {bill.doctorName} · {bill.date}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Right Crisp Printable Receipt */}
            {activeBill && (
              <div
                id="kiosk-printable-slip"
                className="xl:col-span-8 rounded-2xl border border-light-outline-variant bg-white p-6 shadow-2xs flex flex-col gap-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-light-outline-variant">
                  <div>
                    <span className="font-mono text-label-sm brand-text">
                      TRIOTREE HOSPITALS • OFFICIAL OP RECEIPT
                    </span>
                    <h3 className="font-headline text-headline-md text-light-on-surface mt-1">
                      {activeBill.patientName}
                    </h3>
                    <p className="font-body text-body-md text-light-on-surface-variant">
                      UHID: <strong className="font-mono text-light-on-surface">{activeBill.uhid}</strong> · {activeBill.doctorName}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="font-mono text-title-lg text-light-on-surface block">
                      {activeBill.billNo}
                    </span>
                    <span className="font-body text-label-sm text-light-on-surface-variant">
                      {activeBill.date}
                    </span>
                  </div>
                </div>

                <div className="divide-y divide-light-outline-variant rounded-xl border border-light-outline-variant overflow-hidden">
                  {activeBill.items.map((item) => (
                    <div key={item.description} className="px-4 py-3.5 flex items-center justify-between gap-4">
                      <div>
                        <span className="font-body text-body-md text-light-on-surface">
                          {item.description}
                        </span>
                        <span className="font-mono text-label-sm text-light-on-surface-variant ml-2">
                          ×{item.qty}
                        </span>
                      </div>
                      <span className="font-mono text-body-md tabular-nums">
                        ₹{(item.qty * item.rate).toLocaleString('en-IN')}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="pt-4 border-t border-light-outline-variant flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <span className="font-label text-label-lg text-cat-emerald block">
                      PAID VIA {activeBill.paymentMode.toUpperCase()}
                    </span>
                    {activeBill.discount > 0 && (
                      <span className="font-body text-label-sm text-light-on-surface-variant">
                        Discount applied: ₹{activeBill.discount}
                      </span>
                    )}
                  </div>
                  <span className="font-mono text-headline-lg brand-text tabular-nums">
                    ₹{activeBill.paidAmount.toLocaleString('en-IN')}
                  </span>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      onNotify(`Printing OP bill ${activeBill.billNo}...`);
                      window.print();
                    }}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl brand-bg text-white font-label text-label-lg cursor-pointer shadow-sm"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      print
                    </span>
                    <span>Print OP Bill</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )
      ) : (
        /* REPORTS */
        allPatientReports.length === 0 ? (
          <div className="max-w-2xl rounded-2xl border border-light-outline-variant bg-light-surface-container-lowest p-10 text-center flex flex-col items-center gap-3">
            <span className="material-symbols-outlined text-4xl text-light-on-surface-variant" aria-hidden="true">
              lab_profile
            </span>
            <h3 className="font-headline text-title-lg text-light-on-surface">
              No diagnostic reports available yet for {activePatient.name}
            </h3>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Once your pathology or radiology tests are finalized, they will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            {/* Category Filter Bar */}
            <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-light-surface-container-low border border-light-outline-variant self-start">
              {(['All', 'Pathology', 'Radiology', 'Cardiology'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setReportCategory(cat)}
                  className={`px-4 py-2 rounded-lg font-label text-label-sm cursor-pointer ${
                    reportCategory === cat
                      ? 'brand-bg text-white shadow-2xs'
                      : 'text-light-on-surface-variant hover:text-light-on-surface'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {filteredReports.length === 0 ? (
              <div className="rounded-2xl border border-light-outline-variant bg-light-surface-container-lowest p-8 text-center text-body-md text-light-on-surface-variant">
                No {reportCategory} reports found. Tap &ldquo;All&rdquo; to view all available reports.
              </div>
            ) : (
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
                {/* Left Report Selector */}
                <div className="xl:col-span-4 flex flex-col gap-3">
                  {filteredReports.map((rep) => {
                    const selected = activeReport?.reportId === rep.reportId;
                    return (
                      <button
                        key={rep.reportId}
                        type="button"
                        onClick={() => setSelectedReportId(rep.reportId)}
                        className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                          selected
                            ? 'border-[var(--brand-primary)] bg-[var(--brand-tint)]/55 shadow-xs'
                            : 'border-light-outline-variant bg-light-surface-container-lowest hover:border-[var(--brand-primary)]/45'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-label-sm brand-text">{rep.reportId}</span>
                          <span className="px-2.5 py-0.5 rounded-md bg-cat-emerald-tint text-cat-emerald font-label text-[11px]">
                            {rep.status}
                          </span>
                        </div>
                        <span className="font-headline text-title-md text-light-on-surface block mt-1.5">
                          {rep.testName}
                        </span>
                        <span className="font-body text-label-sm text-light-on-surface-variant block mt-0.5">
                          {rep.category} · {rep.reportedAt}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Right Clinical Report Viewer */}
                {activeReport && (
                  <div
                    id="kiosk-printable-slip"
                    className="xl:col-span-8 rounded-2xl border border-light-outline-variant bg-white p-6 shadow-2xs flex flex-col gap-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-light-outline-variant">
                      <div>
                        <span className="font-mono text-label-sm brand-text">
                          {activeReport.category.toUpperCase()} DIAGNOSTIC REPORT
                        </span>
                        <h3 className="font-headline text-headline-md text-light-on-surface mt-0.5">
                          {activeReport.testName}
                        </h3>
                        <p className="font-body text-label-lg text-light-on-surface-variant mt-0.5">
                          {activeReport.patientName} ({activeReport.uhid}) · Ordered by {activeReport.orderedBy}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onNotify(`Printing report ${activeReport.reportId}...`);
                          window.print();
                        }}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl brand-bg text-white font-label text-label-lg cursor-pointer shadow-xs shrink-0"
                      >
                        <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                          print
                        </span>
                        <span>Print / Save PDF</span>
                      </button>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-light-outline-variant text-label-sm text-light-on-surface-variant">
                            <th className="py-2.5 pr-3 font-label">Parameter</th>
                            <th className="py-2.5 px-3 font-label text-right">Result</th>
                            <th className="py-2.5 px-3 font-label">Unit</th>
                            <th className="py-2.5 px-3 font-label">Ref. Interval</th>
                            <th className="py-2.5 pl-3 font-label text-right">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-light-outline-variant">
                          {activeReport.parameters.map((param) => (
                            <tr key={param.name} className="text-body-md">
                              <td className="py-3 pr-3 font-medium text-light-on-surface">
                                {param.name}
                              </td>
                              <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold">
                                {param.result}
                              </td>
                              <td className="py-3 px-3 text-light-on-surface-variant">
                                {param.unit}
                              </td>
                              <td className="py-3 px-3 font-mono text-label-sm text-light-on-surface-variant">
                                {param.referenceRange}
                              </td>
                              <td className="py-3 pl-3 text-right">
                                <span
                                  className={`px-2.5 py-0.5 rounded-md font-label text-label-sm ${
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

                    <div className="p-4 rounded-xl bg-light-surface-container-low border border-light-outline-variant">
                      <span className="font-headline text-label-lg text-light-on-surface block">
                        Clinical Interpretation
                      </span>
                      <p className="font-body text-body-md text-light-on-surface-variant mt-1">
                        {activeReport.summary}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )
      )}
    </KioskServiceShell>
  );
}
