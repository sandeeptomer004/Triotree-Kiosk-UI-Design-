import {
  AppointmentRecord,
  Doctor,
  IpAccountRecord,
  LabReportRecord,
  LanguageCode,
  OpBillRecord,
  PatientRecord,
  PendingOrderRecord,
  QueueToken,
  SERVICES_LIST,
  ServiceId,
  TRANSLATIONS,
} from '../data/kioskData';
import { ServiceIcon } from './ServiceIcons';
import { BillingAndRecordsViews } from './services/BillingAndRecordsViews';
import { PatientAndBookingViews } from './services/PatientAndBookingViews';

interface ServiceModalProps {
  serviceId: ServiceId;
  language: LanguageCode;
  preselectedDoctorId: string | null;
  patients: PatientRecord[];
  doctors: Doctor[];
  appointments: AppointmentRecord[];
  opBills: OpBillRecord[];
  reports: LabReportRecord[];
  ipAccounts: IpAccountRecord[];
  pendingOrders: PendingOrderRecord[];
  queueTokens: QueueToken[];
  onClose: () => void;
  onSwitchService: (id: ServiceId, doctorId?: string) => void;
  onRegisterPatient: (patient: PatientRecord) => void;
  onBookAppointment: (apt: AppointmentRecord, token: QueueToken) => void;
  onCheckInAppointment: (aptId: string) => QueueToken | null;
  onGenerateWalkInToken: (department: string, patientName: string, uhid: string) => QueueToken;
  onUpdatePayer: (uhid: string, payer: PatientRecord['payer']) => void;
  onIpDeposit: (ipNo: string, amount: number, method: string) => void;
  onIpSettle: (ipNo: string, amount: number) => void;
  onPayOrder: (orderId: string, method: string) => void;
  onEnrollPlanOrPackage: (title: string, price: number) => void;
  onNotify: (msg: string) => void;
}

const PATIENT_BOOKING_SERVICES: ServiceId[] = [
  'self-registration',
  'book-appointment',
  'doctors-directory',
  'self-check-in',
  'token-management',
  'payer-tagging',
];

export function ServiceModal({
  serviceId,
  language,
  preselectedDoctorId,
  patients,
  doctors,
  appointments,
  opBills,
  reports,
  ipAccounts,
  pendingOrders,
  queueTokens,
  onClose,
  onSwitchService,
  onRegisterPatient,
  onBookAppointment,
  onCheckInAppointment,
  onGenerateWalkInToken,
  onUpdatePayer,
  onIpDeposit,
  onIpSettle,
  onPayOrder,
  onEnrollPlanOrPackage,
  onNotify,
}: ServiceModalProps) {
  const serviceMeta = SERVICES_LIST.find((s) => s.id === serviceId) || SERVICES_LIST[0];
  const localized = TRANSLATIONS[language].services[serviceId];
  const isPatientView = PATIENT_BOOKING_SERVICES.includes(serviceId);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="service-modal-title"
    >
      <div className="w-full max-w-5xl bg-light-surface-container-lowest border border-light-outline-variant rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Modal Top Header */}
        <div className="px-6 py-4 border-b border-light-outline-variant bg-light-surface-container-low flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className={`w-12 h-12 rounded-lg ${serviceMeta.tintClass} flex items-center justify-center shrink-0`}>
              <ServiceIcon id={serviceId} />
            </div>
            <div>
              <h2 id="service-modal-title" className="font-headline text-headline-md text-light-on-surface">
                {localized.title}
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                {localized.description}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container font-label text-label-lg text-light-on-surface cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                arrow_back
              </span>
              <span>Back</span>
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto flex-1">
          {isPatientView ? (
            <PatientAndBookingViews
              serviceId={serviceId}
              state={{ patients, doctors, appointments, queueTokens }}
              preselectedDoctorId={preselectedDoctorId}
              onRegisterPatient={onRegisterPatient}
              onBookAppointment={onBookAppointment}
              onCheckInAppointment={onCheckInAppointment}
              onGenerateWalkInToken={onGenerateWalkInToken}
              onUpdatePayer={onUpdatePayer}
              onSwitchService={onSwitchService}
              onNotify={onNotify}
            />
          ) : (
            <BillingAndRecordsViews
              serviceId={serviceId}
              patients={patients}
              opBills={opBills}
              reports={reports}
              ipAccounts={ipAccounts}
              pendingOrders={pendingOrders}
              onIpDeposit={onIpDeposit}
              onIpSettle={onIpSettle}
              onPayOrder={onPayOrder}
              onEnrollPlanOrPackage={onEnrollPlanOrPackage}
              onNotify={onNotify}
            />
          )}
        </div>
      </div>
    </div>
  );
}
