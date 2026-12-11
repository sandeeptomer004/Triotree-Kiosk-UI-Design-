import { AppointmentRecord, Doctor, PatientRecord, QueueToken } from '../data/kioskData';

export type BookingStep = 1 | 2 | 3 | 4;
export type SpecialtyViewMode = 'card' | 'list';
export type SlotPeriod = 'Morning' | 'Afternoon' | 'Evening';
export type PaymentMethod = 'upi' | 'card';
export type CardEntryMode = 'pos' | 'manual';

export interface CardPaymentInput {
  cardNumber: string;
  cardHolder: string;
  expiry: string; // MM/YY
  cvv: string;
}

export interface PaymentReceipt {
  method: PaymentMethod;
  methodLabel: string; // e.g. "UPI QR Scan" or "Card •••• 4242"
  amount: number;
  transactionId: string;
  paidAt: string;
}

export interface SpecialtyMeta {
  name: string;
  icon: string;
  tagline: string;
  tintClass: string;
  iconColorClass: string;
}

export interface DayOption {
  isoDate: string; // YYYY-MM-DD
  label: string; // "Today", "Tomorrow", or "Sun, 13 Dec"
  shortDay: string; // "Today", "Tomorrow", "Sun"
  dateNum: string; // "11 Dec"
  isToday: boolean;
  isTomorrow: boolean;
}

export interface TimeSlotOption {
  time: string; // e.g. "09:10 AM"
  endTime: string; // e.g. "09:20 AM"
  minutesFromMidnight: number;
  period: SlotPeriod;
  available: boolean;
  reason?: 'Booked' | 'Passed';
}

export const SPECIALTY_CATALOG: SpecialtyMeta[] = [
  {
    name: 'Cardiology',
    icon: 'cardiology',
    tagline: 'Heart, BP, ECG & Echo consultations',
    tintClass: 'bg-cat-rose-tint',
    iconColorClass: 'text-cat-rose',
  },
  {
    name: 'General Medicine',
    icon: 'stethoscope',
    tagline: 'Fever, infections, diabetes & routine OPD',
    tintClass: 'bg-cat-emerald-tint',
    iconColorClass: 'text-cat-emerald',
  },
  {
    name: 'Pediatrics',
    icon: 'child_care',
    tagline: 'Child health, vaccination & newborn care',
    tintClass: 'bg-cat-amber-tint',
    iconColorClass: 'text-cat-amber',
  },
  {
    name: 'Orthopedics',
    icon: 'orthopedics',
    tagline: 'Bones, joints, spine & sports injuries',
    tintClass: 'bg-cat-blue-tint',
    iconColorClass: 'text-cat-blue',
  },
  {
    name: 'Neurology',
    icon: 'neurology',
    tagline: 'Migraine, nerves, stroke & brain care',
    tintClass: 'bg-cat-violet-tint',
    iconColorClass: 'text-cat-violet',
  },
  {
    name: 'Dermatology',
    icon: 'dermatology',
    tagline: 'Skin, hair, allergy & cosmetic OPD',
    tintClass: 'bg-cat-cyan-tint',
    iconColorClass: 'text-cat-cyan',
  },
  {
    name: 'ENT',
    icon: 'hearing',
    tagline: 'Ear, nose, throat & sinus specialists',
    tintClass: 'bg-cat-blue-tint',
    iconColorClass: 'text-cat-blue',
  },
  {
    name: 'Gynecology',
    icon: 'pregnant_woman',
    tagline: 'Women’s wellness & maternity care',
    tintClass: 'bg-cat-rose-tint',
    iconColorClass: 'text-cat-rose',
  },
];

export function getSpecialtyMeta(name: string): SpecialtyMeta {
  const found = SPECIALTY_CATALOG.find(
    (s) => s.name.toLowerCase() === name.trim().toLowerCase()
  );
  if (found) return found;
  return {
    name,
    icon: 'medical_services',
    tagline: 'Specialist OPD consultation',
    tintClass: 'bg-cat-emerald-tint',
    iconColorClass: 'text-cat-emerald',
  };
}

export function getSpecialtiesWithCounts(doctors: Doctor[]): Array<
  SpecialtyMeta & {
    doctorCount: number;
    availableTodayCount: number;
    minFee: number;
  }
> {
  const map = new Map<string, Doctor[]>();
  for (const doc of doctors) {
    const list = map.get(doc.specialty) ?? [];
    list.push(doc);
    map.set(doc.specialty, list);
  }

  return Array.from(map.entries()).map(([specName, specDocs]) => {
    const meta = getSpecialtyMeta(specName);
    return {
      ...meta,
      doctorCount: specDocs.length,
      availableTodayCount: specDocs.filter((d) => d.availableToday).length,
      minFee: Math.min(...specDocs.map((d) => d.fee)),
    };
  });
}

export function filterDoctorsBySpecialty(doctors: Doctor[], specialty: string | null): Doctor[] {
  if (!specialty) return doctors;
  return doctors.filter((d) => d.specialty.toLowerCase() === specialty.toLowerCase());
}

export function formatIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function buildUpcomingDays(baseDate: Date = new Date(), totalDays = 7): DayOption[] {
  const days: DayOption[] = [];
  const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  for (let offset = 0; offset < totalDays; offset += 1) {
    const dt = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate() + offset);
    const isoDate = formatIsoDate(dt);
    const dateNum = `${dt.getDate()} ${months[dt.getMonth()]}`;
    const weekday = weekdays[dt.getDay()];

    if (offset === 0) {
      days.push({
        isoDate,
        label: `Today, ${dateNum}`,
        shortDay: 'Today',
        dateNum,
        isToday: true,
        isTomorrow: false,
      });
    } else if (offset === 1) {
      days.push({
        isoDate,
        label: `Tomorrow, ${dateNum}`,
        shortDay: 'Tomorrow',
        dateNum,
        isToday: false,
        isTomorrow: true,
      });
    } else {
      days.push({
        isoDate,
        label: `${weekday}, ${dateNum}`,
        shortDay: weekday,
        dateNum,
        isToday: false,
        isTomorrow: false,
      });
    }
  }
  return days;
}

export function formatMinutesTo12Hr(totalMinutes: number): string {
  const normalized = ((totalMinutes % 1440) + 1440) % 1440;
  const h24 = Math.floor(normalized / 60);
  const mins = normalized % 60;
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${String(h12).padStart(2, '0')}:${String(mins).padStart(2, '0')} ${period}`;
}

function deterministicHash(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * Generates strictly 10-minute interval OPD consultation slots for a doctor on a given date.
 * - Morning: 09:00 AM – 12:50 PM (starts every 10 mins)
 * - Afternoon: 02:00 PM – 04:50 PM (starts every 10 mins)
 * - Evening: 05:00 PM – 07:20 PM (starts every 10 mins)
 */
export function generateTenMinuteSlots(params: {
  doctor: Doctor;
  isoDate: string;
  isToday: boolean;
  existingAppointments?: AppointmentRecord[];
  dateDisplayLabel?: string;
}): TimeSlotOption[] {
  const { doctor, isoDate, isToday, existingAppointments = [], dateDisplayLabel } = params;

  // If doctor is unavailable today, mark today's slots unavailable so user smoothly picks Tomorrow/Upcoming
  const windows: { startMin: number; endMin: number; period: SlotPeriod }[] = [
    { startMin: 9 * 60, endMin: 12 * 60 + 50, period: 'Morning' },
    { startMin: 14 * 60, endMin: 16 * 60 + 50, period: 'Afternoon' },
    { startMin: 17 * 60, endMin: 19 * 60 + 20, period: 'Evening' },
  ];

  const bookedSet = new Set<string>();
  for (const apt of existingAppointments) {
    if (apt.doctorId !== doctor.id) continue;
    const sameDate =
      apt.date === isoDate ||
      (isToday && apt.date.toLowerCase().startsWith('today')) ||
      (dateDisplayLabel && apt.date === dateDisplayLabel);
    if (sameDate) {
      bookedSet.add(apt.timeSlot.trim().toUpperCase());
    }
  }

  const slots: TimeSlotOption[] = [];

  for (const win of windows) {
    for (let m = win.startMin; m <= win.endMin; m += 10) {
      const time = formatMinutesTo12Hr(m);
      const endTime = formatMinutesTo12Hr(m + 10);

      if (isToday && !doctor.availableToday) {
        slots.push({
          time,
          endTime,
          minutesFromMidnight: m,
          period: win.period,
          available: false,
          reason: 'Booked',
        });
        continue;
      }

      if (bookedSet.has(time.toUpperCase())) {
        slots.push({
          time,
          endTime,
          minutesFromMidnight: m,
          period: win.period,
          available: false,
          reason: 'Booked',
        });
        continue;
      }

      // Deterministic realistic occupancy (~22% booked) so slots feel authentic and testable
      const occupancyHash = deterministicHash(`${doctor.id}|${isoDate}|${m}`);
      const isOccupied = occupancyHash % 9 === 0 || (isToday && m < 9 * 60 + 30 && occupancyHash % 2 === 0);

      slots.push({
        time,
        endTime,
        minutesFromMidnight: m,
        period: win.period,
        available: !isOccupied,
        reason: isOccupied ? 'Booked' : undefined,
      });
    }
  }

  return slots;
}

export function groupSlotsByPeriod(slots: TimeSlotOption[]): Record<SlotPeriod, TimeSlotOption[]> {
  return {
    Morning: slots.filter((s) => s.period === 'Morning'),
    Afternoon: slots.filter((s) => s.period === 'Afternoon'),
    Evening: slots.filter((s) => s.period === 'Evening'),
  };
}

export function sanitizeCardNumber(raw: string): string {
  return raw.replace(/\D/g, '').slice(0, 16);
}

export function formatCardNumberDisplay(raw: string): string {
  const digits = sanitizeCardNumber(raw);
  return digits.replace(/(.{4})/g, '$1 ').trim();
}

export function formatCardExpiry(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

export function validateCardPayment(input: CardPaymentInput): {
  valid: boolean;
  errors: Record<string, string>;
} {
  const errors: Record<string, string> = {};
  const digits = sanitizeCardNumber(input.cardNumber);
  if (digits.length !== 16) {
    errors.cardNumber = 'Enter a valid 16-digit card number.';
  }
  if (input.cardHolder.trim().length < 2) {
    errors.cardHolder = 'Enter cardholder name.';
  }
  const expMatch = /^(\d{2})\/(\d{2})$/.exec(input.expiry.trim());
  if (!expMatch) {
    errors.expiry = 'Use MM/YY format.';
  } else {
    const month = Number(expMatch[1]);
    if (month < 1 || month > 12) {
      errors.expiry = 'Month must be 01–12.';
    }
  }
  const cvvDigits = input.cvv.replace(/\D/g, '');
  if (cvvDigits.length < 3 || cvvDigits.length > 4) {
    errors.cvv = 'Enter 3 or 4 digit CVV.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function buildUpiPayload(params: {
  amount: number;
  doctorName: string;
  patientUhid: string;
}): string {
  const cleanNote = `OPD-${params.patientUhid}-${params.doctorName.replace(/[^A-Za-z0-9]/g, '').slice(0, 12)}`;
  return `upi://pay?pa=triotree.opd@okaxis&pn=TrioTree%20Hospital&am=${params.amount}&cu=INR&tn=${encodeURIComponent(cleanNote)}`;
}

export function createPaymentReceipt(params: {
  method: PaymentMethod;
  amount: number;
  cardLast4?: string;
  cardNetwork?: string;
  seed?: number;
}): PaymentReceipt {
  const rand =
    params.seed !== undefined ? params.seed : Math.floor(100000 + Math.random() * 899999);
  const prefix = params.method === 'upi' ? 'UPI' : 'CRD';
  const last4 = (params.cardLast4 || '4242').slice(-4);
  const network = params.cardNetwork || 'Card';
  return {
    method: params.method,
    methodLabel: params.method === 'upi' ? 'UPI QR Scan' : `${network} •••• ${last4}`,
    amount: params.amount,
    transactionId: `TXN-${prefix}-${rand}`,
    paidAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  };
}

export function createConfirmedBooking(params: {
  patient: PatientRecord;
  doctor: Doctor;
  dateLabel: string;
  slot: TimeSlotOption;
  existingAppointmentCount: number;
  payment?: PaymentReceipt;
  seed?: number;
}): { appointment: AppointmentRecord; token: QueueToken } {
  const { patient, doctor, dateLabel, slot, existingAppointmentCount, payment, seed } = params;
  const num = seed !== undefined ? seed : 5100 + existingAppointmentCount * 7 + Math.floor(Math.random() * 89);
  const aptId = `APT-${num}`;
  const prefix = doctor.specialty.replace(/[^A-Za-z]/g, '').slice(0, 2).toUpperCase() || 'OP';
  const tokenNo = `${prefix}-${String((existingAppointmentCount + 15) % 999).padStart(3, '0')}`;

  const appointment: AppointmentRecord = {
    id: aptId,
    uhid: patient.uhid,
    patientName: patient.name,
    doctorId: doctor.id,
    doctorName: doctor.name,
    specialty: doctor.specialty,
    opdRoom: doctor.opdRoom,
    date: dateLabel,
    timeSlot: slot.time,
    status: 'Confirmed',
    tokenNumber: tokenNo,
    paidAmount: payment?.amount ?? doctor.fee,
    paymentMethod: payment?.methodLabel,
    transactionId: payment?.transactionId,
    paymentStatus: payment ? 'Paid' : 'Pending',
  };

  const token: QueueToken = {
    token: tokenNo,
    department: doctor.specialty,
    room: doctor.opdRoom,
    patientName: patient.name,
    uhid: patient.uhid,
    status: 'Waiting',
    estimatedWaitMin: 5,
  };

  return { appointment, token };
}
