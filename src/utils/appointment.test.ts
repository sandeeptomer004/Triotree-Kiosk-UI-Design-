import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_APPOINTMENTS, INITIAL_DOCTORS, INITIAL_PATIENTS } from '../data/kioskData';
import {
  buildUpcomingDays,
  buildUpiPayload,
  createConfirmedBooking,
  createPaymentReceipt,
  filterDoctorsBySpecialty,
  formatCardExpiry,
  formatCardNumberDisplay,
  formatMinutesTo12Hr,
  generateTenMinuteSlots,
  getSpecialtiesWithCounts,
  groupSlotsByPeriod,
  validateCardPayment,
} from './appointment';

test('getSpecialtiesWithCounts returns accurate specialty doctor counts and min fees', () => {
  const specialties = getSpecialtiesWithCounts(INITIAL_DOCTORS);
  assert.ok(specialties.length >= 6);
  const cardio = specialties.find((s) => s.name === 'Cardiology');
  assert.ok(cardio);
  assert.ok(cardio.doctorCount >= 1);
  assert.equal(cardio.icon, 'cardiology');
});

test('filterDoctorsBySpecialty filters doctors strictly by specialty name', () => {
  const cardioDocs = filterDoctorsBySpecialty(INITIAL_DOCTORS, 'Cardiology');
  assert.ok(cardioDocs.length >= 1);
  assert.ok(cardioDocs.every((d) => d.specialty === 'Cardiology'));
});

test('buildUpcomingDays generates Today, Tomorrow, and upcoming dates cleanly', () => {
  const base = new Date(2026, 11, 11); // Dec 11, 2026
  const days = buildUpcomingDays(base, 7);
  assert.equal(days.length, 7);
  assert.equal(days[0].shortDay, 'Today');
  assert.equal(days[0].isoDate, '2026-12-11');
  assert.equal(days[1].shortDay, 'Tomorrow');
  assert.equal(days[1].isoDate, '2026-12-12');
  assert.equal(days[2].isoDate, '2026-12-13');
});

test('formatMinutesTo12Hr formats morning, noon, and evening times cleanly', () => {
  assert.equal(formatMinutesTo12Hr(9 * 60), '09:00 AM');
  assert.equal(formatMinutesTo12Hr(9 * 60 + 10), '09:10 AM');
  assert.equal(formatMinutesTo12Hr(12 * 60), '12:00 PM');
  assert.equal(formatMinutesTo12Hr(17 * 60 + 20), '05:20 PM');
});

test('generateTenMinuteSlots creates strictly 10-minute intervals and blocks already booked appointments', () => {
  const doc = INITIAL_DOCTORS[0]; // Dr. Ananya Deshmukh (Cardiology, booked at 11:00 AM Today)
  const slots = generateTenMinuteSlots({
    doctor: doc,
    isoDate: '2026-12-11',
    isToday: true,
    existingAppointments: INITIAL_APPOINTMENTS,
    dateDisplayLabel: 'Today, 11 Dec',
  });

  assert.ok(slots.length > 30);
  // Check Morning consecutive 10-minute step
  const grouped = groupSlotsByPeriod(slots);
  assert.equal(grouped.Morning[0].time, '09:00 AM');
  assert.equal(grouped.Morning[0].endTime, '09:10 AM');
  assert.equal(grouped.Morning[1].time, '09:10 AM');
  assert.equal(grouped.Morning[1].endTime, '09:20 AM');
  assert.equal(grouped.Afternoon[0].time, '02:00 PM');
  assert.equal(grouped.Evening[0].time, '05:00 PM');

  // Verify existing appointment at 11:00 AM is marked unavailable
  const slot11 = slots.find((s) => s.time === '11:00 AM');
  assert.ok(slot11);
  assert.equal(slot11.available, false);
  assert.equal(slot11.reason, 'Booked');
});

test('createConfirmedBooking builds AppointmentRecord and QueueToken cleanly with payment metadata', () => {
  const doc = INITIAL_DOCTORS[0];
  const patient = INITIAL_PATIENTS[0];
  const slot = {
    time: '10:20 AM',
    endTime: '10:30 AM',
    minutesFromMidnight: 620,
    period: 'Morning' as const,
    available: true,
  };

  const receipt = createPaymentReceipt({
    method: 'upi',
    amount: doc.fee,
    seed: 774411,
  });

  const { appointment, token } = createConfirmedBooking({
    patient,
    doctor: doc,
    dateLabel: 'Tomorrow, 12 Dec',
    slot,
    existingAppointmentCount: 2,
    payment: receipt,
    seed: 5501,
  });

  assert.equal(appointment.id, 'APT-5501');
  assert.equal(appointment.timeSlot, '10:20 AM');
  assert.equal(appointment.doctorId, doc.id);
  assert.equal(appointment.uhid, patient.uhid);
  assert.equal(appointment.status, 'Confirmed');
  assert.equal(appointment.paymentStatus, 'Paid');
  assert.equal(appointment.paymentMethod, 'UPI QR Scan');
  assert.equal(appointment.transactionId, 'TXN-UPI-774411');
  assert.equal(appointment.paidAmount, doc.fee);
  assert.equal(token.token, appointment.tokenNumber);
  assert.equal(token.room, doc.opdRoom);
});

test('card payment formatting, validation, and UPI QR payload work accurately', () => {
  assert.equal(formatCardNumberDisplay('4242424242424242'), '4242 4242 4242 4242');
  assert.equal(formatCardExpiry('0829'), '08/29');

  const bad = validateCardPayment({
    cardNumber: '4242',
    cardHolder: 'A',
    expiry: '15/28',
    cvv: '12',
  });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.cardNumber);
  assert.ok(bad.errors.cardHolder);
  assert.ok(bad.errors.expiry);
  assert.ok(bad.errors.cvv);

  const ok = validateCardPayment({
    cardNumber: '4242 4242 4242 4242',
    cardHolder: 'Rohan Sharma',
    expiry: '08/29',
    cvv: '456',
  });
  assert.equal(ok.valid, true);

  const upi = buildUpiPayload({
    amount: 900,
    doctorName: 'Dr. Ananya Deshmukh',
    patientUhid: 'TT-2026-1042',
  });
  assert.ok(upi.startsWith('upi://pay?pa=triotree.opd@okaxis'));
  assert.ok(upi.includes('am=900'));

  const cardReceipt = createPaymentReceipt({
    method: 'card',
    amount: 900,
    cardLast4: '8819',
    cardNetwork: 'RuPay',
    seed: 332211,
  });
  assert.equal(cardReceipt.methodLabel, 'RuPay •••• 8819');
  assert.equal(cardReceipt.transactionId, 'TXN-CRD-332211');
});
