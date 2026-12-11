import { useState } from 'react';
import {
  AppointmentRecord,
  Doctor,
  PatientRecord,
  QueueToken,
  ServiceId,
} from '../../data/kioskData';
import { PatientSelectorBar } from './PatientSelectorBar';

export interface KioskSharedState {
  patients: PatientRecord[];
  doctors: Doctor[];
  appointments: AppointmentRecord[];
  queueTokens: QueueToken[];
}

interface PatientViewsProps {
  serviceId: ServiceId;
  state: KioskSharedState;
  preselectedDoctorId: string | null;
  onRegisterPatient: (patient: PatientRecord) => void;
  onBookAppointment: (apt: AppointmentRecord, token: QueueToken) => void;
  onCheckInAppointment: (aptId: string) => QueueToken | null;
  onGenerateWalkInToken: (department: string, patientName: string, uhid: string) => QueueToken;
  onUpdatePayer: (uhid: string, payer: PatientRecord['payer']) => void;
  onSwitchService: (serviceId: ServiceId, doctorId?: string) => void;
  onNotify: (msg: string) => void;
}

export function PatientAndBookingViews({
  serviceId,
  state,
  preselectedDoctorId,
  onRegisterPatient,
  onBookAppointment,
  onCheckInAppointment,
  onGenerateWalkInToken,
  onUpdatePayer,
  onSwitchService,
  onNotify,
}: PatientViewsProps) {
  // 1. Self Registration State
  const [regName, setRegName] = useState('');
  const [regAge, setRegAge] = useState('32');
  const [regGender, setRegGender] = useState<'Male' | 'Female' | 'Other'>('Female');
  const [regPhone, setRegPhone] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regBlood, setRegBlood] = useState('O+');
  const [regAddress, setRegAddress] = useState('');
  const [registeredPatient, setRegisteredPatient] = useState<PatientRecord | null>(null);

  // 2. Book Appointment State
  const [aptUhid, setAptUhid] = useState(state.patients[0]?.uhid || '');
  const [aptSpecialty, setAptSpecialty] = useState('All');
  const [aptDoctorId, setAptDoctorId] = useState(preselectedDoctorId || state.doctors[0]?.id || '');
  const [aptDate, setAptDate] = useState('Today');
  const [aptSlot, setAptSlot] = useState('11:00 AM');
  const [bookedApt, setBookedApt] = useState<AppointmentRecord | null>(null);

  // 3. Doctors Directory State
  const [docSearch, setDocSearch] = useState('');
  const [docFilterSpec, setDocFilterSpec] = useState('All');

  // 4. Self Check In State
  const [checkInQuery, setCheckInQuery] = useState(state.patients[0]?.uhid || '');
  const [checkedInToken, setCheckedInToken] = useState<QueueToken | null>(null);

  // 5. Token Management State
  const [tokenDept, setTokenDept] = useState('General Medicine');
  const [tokenUhid, setTokenUhid] = useState(state.patients[0]?.uhid || '');
  const [createdToken, setCreatedToken] = useState<QueueToken | null>(null);

  // 6. Payer Tagging State
  const [payerUhid, setPayerUhid] = useState(state.patients[0]?.uhid || '');
  const selectedPayerPatient = state.patients.find((p) => p.uhid === payerUhid) || state.patients[0];
  const [payerType, setPayerType] = useState<PatientRecord['payer']['type']>(
    selectedPayerPatient?.payer.type || 'Insurance'
  );
  const [payerProvider, setPayerProvider] = useState(
    selectedPayerPatient?.payer.provider || 'Star Health & Allied Insurance'
  );
  const [payerPolicy, setPayerPolicy] = useState(
    selectedPayerPatient?.payer.policyNumber || ''
  );
  const [payerSaved, setPayerSaved] = useState(false);

  if (serviceId === 'self-registration') {
    if (registeredPatient) {
      return (
        <div id="kiosk-printable-slip" className="flex flex-col gap-5">
          <div className="rounded-lg bg-cat-emerald-tint border border-cat-emerald/30 p-5 flex items-center gap-4">
            <span className="w-12 h-12 rounded-full bg-cat-emerald text-white flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-2xl">how_to_reg</span>
            </span>
            <div>
              <h3 className="font-headline text-headline-md text-light-on-surface">
                Registration Successful
              </h3>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Digital Patient UHID Card generated and ready for immediate hospital use.
              </p>
            </div>
          </div>

          <div className="border border-light-outline-variant rounded-xl p-6 bg-light-surface-container-low flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div className="flex flex-col gap-1.5">
              <span className="font-mono text-mono-sm text-light-on-surface-variant">
                TRIOTREE HOSPITAL • PATIENT ID CARD
              </span>
              <h4 className="font-headline text-headline-md text-light-on-surface">
                {registeredPatient.name}
              </h4>
              <p className="font-mono text-title-lg brand-text tabular-nums">
                UHID: {registeredPatient.uhid}
              </p>
              <div className="flex flex-wrap gap-3 text-body-md text-light-on-surface-variant mt-1">
                <span>{registeredPatient.age} yrs · {registeredPatient.gender}</span>
                <span>Blood: {registeredPatient.bloodGroup}</span>
                <span>+91 {registeredPatient.phone}</span>
              </div>
            </div>
            <div className="w-24 h-24 rounded-lg bg-white border border-light-outline-variant flex flex-col items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-5xl text-light-on-surface">qr_code_2</span>
              <span className="font-mono text-[10px] text-light-on-surface-variant">SCAN ID</span>
            </div>
          </div>

          <div className="flex flex-wrap justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                setRegisteredPatient(null);
                setRegName('');
                setRegPhone('');
              }}
              className="px-4 py-2.5 rounded-md border border-light-outline-variant bg-light-surface-container-lowest font-label text-label-lg cursor-pointer"
            >
              Register Another Patient
            </button>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md border border-light-outline-variant bg-light-surface-container-lowest font-label text-label-lg cursor-pointer"
              >
                <span className="material-symbols-outlined text-title-md">print</span>
                Print UHID Card
              </button>
              <button
                type="button"
                onClick={() => onSwitchService('book-appointment')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md brand-bg text-white font-label text-label-lg cursor-pointer"
              >
                Book Appointment Now
                <span className="material-symbols-outlined text-title-md">arrow_forward</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const num = Math.floor(4000 + Math.random() * 5000);
          const newPatient: PatientRecord = {
            uhid: `TT-2026-${num}`,
            name: regName.trim() || 'Guest Patient',
            age: Number(regAge) || 30,
            gender: regGender,
            phone: regPhone.trim() || '9800012345',
            email: regEmail.trim() || 'patient@triotree.health',
            bloodGroup: regBlood,
            address: regAddress.trim() || 'Bengaluru Urban',
            payer: {
              type: 'Self-Pay',
              provider: 'Direct Patient Account',
              policyNumber: `SELF-${num}`,
              preAuthStatus: 'Not Required',
            },
          };
          onRegisterPatient(newPatient);
          setRegisteredPatient(newPatient);
          onNotify(`Patient registered with UHID ${newPatient.uhid}`);
        }}
        className="flex flex-col gap-5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-sm text-light-on-surface">Full Name *</span>
            <input
              required
              type="text"
              placeholder="e.g. Aarav Kulkarni"
              value={regName}
              onChange={(e) => setRegName(e.target.value)}
              className="px-3.5 py-2.5 rounded-md border border-light-outline-variant bg-light-surface-container-lowest text-body-lg focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-sm text-light-on-surface">Mobile Number *</span>
            <input
              required
              type="tel"
              placeholder="10-digit mobile number"
              value={regPhone}
              onChange={(e) => setRegPhone(e.target.value)}
              className="px-3.5 py-2.5 rounded-md border border-light-outline-variant bg-light-surface-container-lowest text-body-lg font-mono focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]"
            />
          </label>
          <div className="grid grid-cols-3 gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-sm text-light-on-surface">Age *</span>
              <input
                required
                type="number"
                min={0}
                max={120}
                value={regAge}
                onChange={(e) => setRegAge(e.target.value)}
                className="px-3 py-2.5 rounded-md border border-light-outline-variant bg-light-surface-container-lowest text-body-lg font-mono focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-sm text-light-on-surface">Gender</span>
              <select
                value={regGender}
                onChange={(e) => setRegGender(e.target.value as 'Male' | 'Female' | 'Other')}
                className="px-3 py-2.5 rounded-md border border-light-outline-variant bg-light-surface-container-lowest text-body-md focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]"
              >
                <option value="Female">Female</option>
                <option value="Male">Male</option>
                <option value="Other">Other</option>
              </select>
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-sm text-light-on-surface">Blood</span>
              <select
                value={regBlood}
                onChange={(e) => setRegBlood(e.target.value)}
                className="px-3 py-2.5 rounded-md border border-light-outline-variant bg-light-surface-container-lowest text-body-md focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]"
              >
                {['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map((bg) => (
                  <option key={bg} value={bg}>{bg}</option>
                ))}
              </select>
            </label>
          </div>
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-sm text-light-on-surface">Email Address</span>
            <input
              type="email"
              placeholder="Optional for e-reports"
              value={regEmail}
              onChange={(e) => setRegEmail(e.target.value)}
              className="px-3.5 py-2.5 rounded-md border border-light-outline-variant bg-light-surface-container-lowest text-body-lg focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]"
            />
          </label>
        </div>

        <label className="flex flex-col gap-1.5">
          <span className="font-label text-label-sm text-light-on-surface">Residential Address</span>
          <input
            type="text"
            placeholder="Street, Locality, City"
            value={regAddress}
            onChange={(e) => setRegAddress(e.target.value)}
            className="px-3.5 py-2.5 rounded-md border border-light-outline-variant bg-light-surface-container-lowest text-body-lg focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]"
          />
        </label>

        <div className="flex items-center justify-between pt-3 border-t border-light-outline-variant">
          <span className="font-body text-label-sm text-light-on-surface-variant">
            ABHA / Digital Health ID compatible
          </span>
          <button
            type="submit"
            className="px-6 py-3 rounded-md brand-bg text-white font-label text-title-md cursor-pointer hover:opacity-95"
          >
            Generate UHID &amp; Register
          </button>
        </div>
      </form>
    );
  }

  if (serviceId === 'book-appointment') {
    const specialties = ['All', ...Array.from(new Set(state.doctors.map((d) => d.specialty)))];
    const filteredDocs =
      aptSpecialty === 'All'
        ? state.doctors
        : state.doctors.filter((d) => d.specialty === aptSpecialty);
    const activeDoc =
      filteredDocs.find((d) => d.id === aptDoctorId) || filteredDocs[0] || state.doctors[0];
    const selectedPatient =
      state.patients.find((p) => p.uhid === aptUhid) || state.patients[0];

    if (bookedApt) {
      return (
        <div id="kiosk-printable-slip" className="flex flex-col gap-5">
          <div className="rounded-lg bg-cat-emerald-tint border border-cat-emerald/30 p-5 flex items-center gap-4">
            <span className="w-12 h-12 rounded-full bg-cat-emerald text-white flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-2xl">event_available</span>
            </span>
            <div>
              <h3 className="font-headline text-headline-md text-light-on-surface">
                Appointment Confirmed
              </h3>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Token <strong className="font-mono">{bookedApt.tokenNumber}</strong> assigned for {bookedApt.opdRoom}
              </p>
            </div>
          </div>

          <div className="rounded-lg border border-light-outline-variant bg-light-surface-container-low p-5 grid grid-cols-2 sm:grid-cols-3 gap-4">
            <div>
              <span className="font-label text-label-sm text-light-on-surface-variant block">Booking ID</span>
              <span className="font-mono text-title-md text-light-on-surface">{bookedApt.id}</span>
            </div>
            <div>
              <span className="font-label text-label-sm text-light-on-surface-variant block">Patient</span>
              <span className="font-label text-title-md text-light-on-surface">{bookedApt.patientName}</span>
            </div>
            <div>
              <span className="font-label text-label-sm text-light-on-surface-variant block">Doctor</span>
              <span className="font-label text-title-md text-light-on-surface">{bookedApt.doctorName}</span>
            </div>
            <div>
              <span className="font-label text-label-sm text-light-on-surface-variant block">Department</span>
              <span className="font-body text-body-md text-light-on-surface">{bookedApt.specialty}</span>
            </div>
            <div>
              <span className="font-label text-label-sm text-light-on-surface-variant block">Schedule</span>
              <span className="font-mono text-body-md text-light-on-surface">{bookedApt.date} · {bookedApt.timeSlot}</span>
            </div>
            <div>
              <span className="font-label text-label-sm text-light-on-surface-variant block">Location</span>
              <span className="font-mono text-title-md brand-text">{bookedApt.opdRoom}</span>
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setBookedApt(null)}
              className="px-4 py-2.5 rounded-md border border-light-outline-variant bg-light-surface-container-lowest font-label text-label-lg cursor-pointer"
            >
              Book Another
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md brand-bg text-white font-label text-label-lg cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-md">print</span>
              Print Appointment Slip
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="flex flex-col gap-5">
        <PatientSelectorBar
          patients={state.patients}
          selectedUhid={aptUhid}
          onSelectUhid={setAptUhid}
          label="1. Select Patient"
        />

        <div>
          <span className="font-label text-label-sm text-light-on-surface block mb-2">
            2. Filter by Specialty
          </span>
          <div className="flex flex-wrap gap-2">
            {specialties.map((spec) => (
              <button
                key={spec}
                type="button"
                onClick={() => setAptSpecialty(spec)}
                className={`px-3.5 py-2 rounded-md border font-label text-label-sm cursor-pointer ${
                  aptSpecialty === spec
                    ? 'brand-bg text-white border-transparent'
                    : 'bg-light-surface-container-lowest text-light-on-surface border-light-outline-variant'
                }`}
              >
                {spec}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredDocs.map((doc) => {
            const isSelected = activeDoc?.id === doc.id;
            return (
              <button
                key={doc.id}
                type="button"
                onClick={() => {
                  setAptDoctorId(doc.id);
                  setAptSlot(doc.slots[0]);
                }}
                className={`p-4 rounded-lg border text-left cursor-pointer transition-colors ${
                  isSelected
                    ? 'border-[var(--brand-primary)] bg-[var(--brand-tint)]'
                    : 'border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container-low'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-headline text-title-md text-light-on-surface">{doc.name}</h4>
                    <p className="font-body text-body-md text-light-on-surface-variant">
                      {doc.specialty} · {doc.qualification}
                    </p>
                  </div>
                  <span className="font-mono text-title-md brand-text tabular-nums">₹{doc.fee}</span>
                </div>
                <div className="flex items-center justify-between mt-3 text-label-sm text-light-on-surface-variant">
                  <span>{doc.opdRoom} · {doc.floor}</span>
                  <span className="text-cat-emerald font-label">Next: {doc.nextSlot}</span>
                </div>
              </button>
            );
          })}
        </div>

        {activeDoc && (
          <div className="bg-light-surface-container-low border border-light-outline-variant rounded-lg p-4 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="font-label text-label-sm text-light-on-surface">
                3. Choose Day &amp; Time Slot for {activeDoc.name}
              </span>
              <div className="flex gap-2">
                {['Today', 'Tomorrow'].map((day) => (
                  <button
                    key={day}
                    type="button"
                    onClick={() => setAptDate(day)}
                    className={`px-3 py-1.5 rounded-md border font-label text-label-sm cursor-pointer ${
                      aptDate === day
                        ? 'brand-bg text-white border-transparent'
                        : 'bg-white text-light-on-surface border-light-outline-variant'
                    }`}
                  >
                    {day}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {activeDoc.slots.map((slot) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => setAptSlot(slot)}
                  className={`px-4 py-2 rounded-md border font-mono text-label-sm cursor-pointer ${
                    aptSlot === slot
                      ? 'brand-bg text-white border-transparent'
                      : 'bg-white text-light-on-surface border-light-outline-variant hover:border-[var(--brand-primary)]'
                  }`}
                >
                  {slot}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center justify-between pt-3 border-t border-light-outline-variant">
          <span className="font-body text-body-md text-light-on-surface-variant">
            Booking for <strong>{selectedPatient?.name}</strong> ({selectedPatient?.uhid})
          </span>
          <button
            type="button"
            onClick={() => {
              if (!activeDoc || !selectedPatient) return;
              const prefix = activeDoc.specialty.slice(0, 2).toUpperCase();
              const num = String(Math.floor(15 + Math.random() * 80)).padStart(3, '0');
              const tokenStr = `${prefix}-${num}`;
              const newApt: AppointmentRecord = {
                id: `APT-${Math.floor(5000 + Math.random() * 4000)}`,
                uhid: selectedPatient.uhid,
                patientName: selectedPatient.name,
                doctorId: activeDoc.id,
                doctorName: activeDoc.name,
                specialty: activeDoc.specialty,
                opdRoom: activeDoc.opdRoom,
                date: aptDate,
                timeSlot: aptSlot,
                status: 'Confirmed',
                tokenNumber: tokenStr,
              };
              const newToken: QueueToken = {
                token: tokenStr,
                department: activeDoc.specialty,
                room: activeDoc.opdRoom,
                patientName: selectedPatient.name,
                uhid: selectedPatient.uhid,
                status: 'Waiting',
                estimatedWaitMin: 10,
              };
              onBookAppointment(newApt, newToken);
              setBookedApt(newApt);
              onNotify(`Appointment ${newApt.id} confirmed! Token ${tokenStr}`);
            }}
            className="px-6 py-3 rounded-md brand-bg text-white font-label text-title-md cursor-pointer"
          >
            Confirm Appointment (₹{activeDoc?.fee})
          </button>
        </div>
      </div>
    );
  }

  if (serviceId === 'doctors-directory') {
    const specialties = ['All', ...Array.from(new Set(state.doctors.map((d) => d.specialty)))];
    const matches = state.doctors.filter((doc) => {
      const specOk = docFilterSpec === 'All' || doc.specialty === docFilterSpec;
      const query = docSearch.trim().toLowerCase();
      const textOk =
        !query ||
        doc.name.toLowerCase().includes(query) ||
        doc.specialty.toLowerCase().includes(query) ||
        doc.opdRoom.toLowerCase().includes(query);
      return specOk && textOk;
    });

    return (
      <div className="flex flex-col gap-5">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-light-on-surface-variant">
              search
            </span>
            <input
              type="text"
              placeholder="Search doctor name, specialty, or OPD room..."
              value={docSearch}
              onChange={(e) => setDocSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-md border border-light-outline-variant bg-light-surface-container-lowest text-body-md focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]"
            />
          </div>
          <select
            value={docFilterSpec}
            onChange={(e) => setDocFilterSpec(e.target.value)}
            aria-label="Filter specialty"
            className="px-4 py-2.5 rounded-md border border-light-outline-variant bg-light-surface-container-lowest font-label text-label-lg"
          >
            {specialties.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {matches.map((doc) => (
            <div
              key={doc.id}
              className="p-4 rounded-lg border border-light-outline-variant bg-light-surface-container-low flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-headline text-title-md text-light-on-surface">{doc.name}</h4>
                    <p className="font-label text-label-sm brand-text">
                      {doc.specialty} · {doc.experienceYears} yrs exp
                    </p>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-sm font-label text-label-sm ${
                      doc.availableToday
                        ? 'bg-cat-emerald-tint text-cat-emerald'
                        : 'bg-cat-amber-tint text-cat-amber'
                    }`}
                  >
                    {doc.availableToday ? 'Available Today' : 'Next Day'}
                  </span>
                </div>
                <p className="font-body text-body-md text-light-on-surface-variant mt-2">
                  {doc.qualification}
                </p>
                <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-label-sm text-light-on-surface-variant">
                  <span>Room: <strong className="font-mono text-light-on-surface">{doc.opdRoom}</strong> ({doc.floor})</span>
                  <span>Languages: {doc.languages.join(', ')}</span>
                </div>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-light-outline-variant">
                <span className="font-mono text-title-md text-light-on-surface tabular-nums">
                  Consult Fee: ₹{doc.fee}
                </span>
                <button
                  type="button"
                  onClick={() => onSwitchService('book-appointment', doc.id)}
                  className="px-4 py-2 rounded-md brand-bg text-white font-label text-label-sm cursor-pointer"
                >
                  Book Slot ({doc.nextSlot})
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (serviceId === 'self-check-in') {
    const matchingApts = state.appointments.filter(
      (a) =>
        a.uhid.toLowerCase().includes(checkInQuery.trim().toLowerCase()) ||
        a.id.toLowerCase().includes(checkInQuery.trim().toLowerCase()) ||
        a.patientName.toLowerCase().includes(checkInQuery.trim().toLowerCase())
    );

    if (checkedInToken) {
      return (
        <div id="kiosk-printable-slip" className="flex flex-col gap-5">
          <div className="rounded-lg bg-cat-emerald-tint border border-cat-emerald/30 p-5 flex items-center gap-4">
            <span className="w-12 h-12 rounded-full bg-cat-emerald text-white flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-2xl">verified</span>
            </span>
            <div>
              <h3 className="font-headline text-headline-md text-light-on-surface">
                Check-In Completed
              </h3>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Please proceed to {checkedInToken.room}. Your token is now active on the OPD display board.
              </p>
            </div>
          </div>

          <div className="p-6 rounded-xl border border-light-outline-variant bg-light-surface-container-low flex items-center justify-between">
            <div>
              <span className="font-label text-label-sm text-light-on-surface-variant block">ACTIVE QUEUE TOKEN</span>
              <span className="font-mono text-display-lg brand-text tabular-nums">{checkedInToken.token}</span>
              <p className="font-body text-body-md text-light-on-surface mt-1">
                {checkedInToken.patientName} · {checkedInToken.department} ({checkedInToken.room})
              </p>
            </div>
            <div className="text-right">
              <span className="font-label text-label-sm text-light-on-surface-variant block">Est. Wait</span>
              <span className="font-mono text-headline-md text-cat-emerald tabular-nums">
                ~{checkedInToken.estimatedWaitMin || 3} mins
              </span>
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setCheckedInToken(null)}
              className="px-4 py-2.5 rounded-md border border-light-outline-variant bg-light-surface-container-lowest font-label text-label-lg cursor-pointer"
            >
              Back
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md brand-bg text-white font-label text-label-lg cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-md">print</span>
              Print OPD Token
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="flex flex-col gap-5">
        <PatientSelectorBar
          patients={state.patients}
          selectedUhid={checkInQuery}
          onSelectUhid={setCheckInQuery}
          label="Lookup Today's Appointment by UHID, Booking ID, or Name"
        />

        <input
          type="text"
          value={checkInQuery}
          onChange={(e) => setCheckInQuery(e.target.value)}
          placeholder="Search UHID (e.g. TT-2026-1042) or APT ID..."
          className="px-4 py-3 rounded-md border border-light-outline-variant bg-light-surface-container-lowest text-body-lg font-mono focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]"
        />

        <div className="flex flex-col gap-3">
          {matchingApts.length === 0 ? (
            <div className="p-6 rounded-lg border border-light-outline-variant bg-light-surface-container-low text-center">
              <p className="font-body text-body-md text-light-on-surface-variant mb-3">
                No scheduled appointment found for &ldquo;{checkInQuery}&rdquo;.
              </p>
              <button
                type="button"
                onClick={() => onSwitchService('book-appointment')}
                className="px-4 py-2 rounded-md brand-bg text-white font-label text-label-sm cursor-pointer"
              >
                Book Walk-In Appointment
              </button>
            </div>
          ) : (
            matchingApts.map((apt) => (
              <div
                key={apt.id}
                className="p-4 rounded-lg border border-light-outline-variant bg-light-surface-container-low flex flex-wrap items-center justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-label-sm brand-text">{apt.id}</span>
                    <span className="text-light-on-surface-variant">·</span>
                    <span className="font-label text-title-md text-light-on-surface">{apt.patientName}</span>
                  </div>
                  <p className="font-body text-body-md text-light-on-surface-variant mt-1">
                    {apt.doctorName} ({apt.specialty}) · {apt.date} at {apt.timeSlot} · {apt.opdRoom}
                  </p>
                </div>
                {apt.status === 'Checked In' ? (
                  <span className="px-4 py-2 rounded-md bg-cat-emerald-tint text-cat-emerald font-label text-label-sm">
                    Checked In · Token {apt.tokenNumber}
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
                    className="px-5 py-2.5 rounded-md brand-bg text-white font-label text-label-lg cursor-pointer"
                  >
                    Check In Now
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  if (serviceId === 'token-management') {
    const selectedPat = state.patients.find((p) => p.uhid === tokenUhid) || state.patients[0];
    return (
      <div className="flex flex-col gap-5">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="p-4 rounded-lg border border-light-outline-variant bg-light-surface-container-low flex flex-col gap-4">
            <h3 className="font-headline text-title-md text-light-on-surface">
              Generate New Walk-In Token
            </h3>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface-variant">Patient</span>
              <select
                value={tokenUhid}
                onChange={(e) => setTokenUhid(e.target.value)}
                className="px-3 py-2.5 rounded-md border border-light-outline-variant bg-white font-body text-body-md"
              >
                {state.patients.map((p) => (
                  <option key={p.uhid} value={p.uhid}>
                    {p.name} ({p.uhid})
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface-variant">Department / Counter</span>
              <select
                value={tokenDept}
                onChange={(e) => setTokenDept(e.target.value)}
                className="px-3 py-2.5 rounded-md border border-light-outline-variant bg-white font-body text-body-md"
              >
                <option value="General Medicine">General Medicine (OPD-102)</option>
                <option value="Cardiology">Cardiology (OPD-204)</option>
                <option value="Sample Collection">Phlebotomy / Lab Sample (Ground Floor)</option>
                <option value="Pharmacy Pickup">Pharmacy Express Pickup (Counter 2)</option>
                <option value="Billing & Insurance">Billing &amp; Insurance Desk</option>
              </select>
            </label>
            <button
              type="button"
              onClick={() => {
                if (!selectedPat) return;
                const tok = onGenerateWalkInToken(tokenDept, selectedPat.name, selectedPat.uhid);
                setCreatedToken(tok);
                onNotify(`Token ${tok.token} issued for ${tokenDept}`);
              }}
              className="px-5 py-3 rounded-md brand-bg text-white font-label text-title-md cursor-pointer"
            >
              Issue Queue Token
            </button>

            {createdToken && (
              <div id="kiosk-printable-slip" className="p-4 rounded-lg bg-cat-emerald-tint border border-cat-emerald/30 flex items-center justify-between">
                <div>
                  <span className="font-label text-label-sm text-light-on-surface-variant block">ISSUED TOKEN</span>
                  <span className="font-mono text-headline-lg brand-text tabular-nums">{createdToken.token}</span>
                  <span className="block font-body text-label-sm text-light-on-surface">
                    {createdToken.department} · {createdToken.room}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3 py-2 rounded-md bg-white border border-light-outline-variant font-label text-label-sm cursor-pointer"
                >
                  Print Slip
                </button>
              </div>
            )}
          </div>

          <div className="p-4 rounded-lg border border-light-outline-variant bg-light-surface-container-low flex flex-col gap-3">
            <h3 className="font-headline text-title-md text-light-on-surface">
              Live OPD Queue Display
            </h3>
            <div className="flex flex-col gap-2 max-h-72 overflow-y-auto">
              {state.queueTokens.map((qt) => (
                <div
                  key={qt.token}
                  className="p-3 rounded-md bg-white border border-light-outline-variant flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-title-md brand-text tabular-nums w-20">
                      {qt.token}
                    </span>
                    <div>
                      <span className="font-label text-label-lg text-light-on-surface block">
                        {qt.department}
                      </span>
                      <span className="font-body text-label-sm text-light-on-surface-variant">
                        {qt.room} · {qt.patientName}
                      </span>
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-sm font-label text-label-sm ${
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
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // payer-tagging
  return (
    <div className="flex flex-col gap-5">
      <PatientSelectorBar
        patients={state.patients}
        selectedUhid={payerUhid}
        onSelectUhid={(uhid) => {
          setPayerUhid(uhid);
          setPayerSaved(false);
          const p = state.patients.find((x) => x.uhid === uhid);
          if (p) {
            setPayerType(p.payer.type);
            setPayerProvider(p.payer.provider);
            setPayerPolicy(p.payer.policyNumber);
          }
        }}
      />

      {selectedPayerPatient && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onUpdatePayer(selectedPayerPatient.uhid, {
              type: payerType,
              provider: payerProvider,
              policyNumber: payerPolicy,
              preAuthStatus: payerType === 'Self-Pay' ? 'Not Required' : 'Approved',
            });
            setPayerSaved(true);
            onNotify(`Payer updated for ${selectedPayerPatient.name}`);
          }}
          className="p-5 rounded-lg border border-light-outline-variant bg-light-surface-container-low flex flex-col gap-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-light-outline-variant">
            <div>
              <h4 className="font-headline text-title-md text-light-on-surface">
                {selectedPayerPatient.name}
              </h4>
              <span className="font-mono text-label-sm text-light-on-surface-variant">
                UHID: {selectedPayerPatient.uhid}
              </span>
            </div>
            <span className="px-3 py-1 rounded-sm bg-cat-blue-tint text-cat-blue font-label text-label-sm">
              Current: {selectedPayerPatient.payer.type} · {selectedPayerPatient.payer.preAuthStatus}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-sm text-light-on-surface">Payer Category</span>
              <select
                value={payerType}
                onChange={(e) => setPayerType(e.target.value as PatientRecord['payer']['type'])}
                className="px-3 py-2.5 rounded-md border border-light-outline-variant bg-white font-body text-body-md"
              >
                <option value="Insurance">Health Insurance / TPA</option>
                <option value="Corporate">Corporate Tie-Up</option>
                <option value="Government Scheme">Government Scheme (CGHS/ECHS)</option>
                <option value="Self-Pay">Self-Pay</option>
              </select>
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-sm text-light-on-surface">Insurer / Organization</span>
              <input
                required
                type="text"
                value={payerProvider}
                onChange={(e) => setPayerProvider(e.target.value)}
                className="px-3 py-2.5 rounded-md border border-light-outline-variant bg-white font-body text-body-md"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-sm text-light-on-surface">Policy / Member ID</span>
              <input
                required
                type="text"
                value={payerPolicy}
                onChange={(e) => setPayerPolicy(e.target.value)}
                className="px-3 py-2.5 rounded-md border border-light-outline-variant bg-white font-mono text-body-md"
              />
            </label>
          </div>

          {payerSaved && (
            <div className="p-3 rounded-md bg-cat-emerald-tint text-cat-emerald font-label text-label-lg flex items-center gap-2">
              <span className="material-symbols-outlined">check_circle</span>
              Payer tagging updated and linked to active hospital visits.
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              className="px-6 py-2.5 rounded-md brand-bg text-white font-label text-label-lg cursor-pointer"
            >
              Save Payer Tagging
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
