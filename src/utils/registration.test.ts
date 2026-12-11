import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_REGISTRATION_FORM,
  buildPatientRecordFromForm,
  calculateAgeFromDob,
  generateUhid,
  getAbhaDemoProfile,
  isValidIndianMobile,
  sanitizeDigits,
  validateStep,
} from './registration';

test('sanitizeDigits strips non-digits and enforces max length', () => {
  assert.equal(sanitizeDigits('+91 98765-43210', 10), '9198765432');
  assert.equal(sanitizeDigits('98a76b543210', 10), '9876543210');
  assert.equal(sanitizeDigits('12-34-56', 4), '1234');
});

test('isValidIndianMobile validates 10-digit numbers starting with 6-9', () => {
  assert.equal(isValidIndianMobile('9876543210'), true);
  assert.equal(isValidIndianMobile('6000112233'), true);
  assert.equal(isValidIndianMobile('1234567890'), false);
  assert.equal(isValidIndianMobile('987654321'), false);
});

test('calculateAgeFromDob computes exact age relative to reference date', () => {
  const ref = new Date('2026-12-10T00:00:00');
  assert.equal(calculateAgeFromDob('1994-05-14', ref), 32);
  assert.equal(calculateAgeFromDob('1994-12-25', ref), 31);
  assert.equal(calculateAgeFromDob('2030-01-01', ref), null);
});

test('validateStep enforces required fields across all 4 steps', () => {
  // Step 1 empty fails
  const s1Empty = validateStep(1, INITIAL_REGISTRATION_FORM);
  assert.equal(s1Empty.valid, false);
  assert.ok(s1Empty.errors.mobile);
  assert.ok(s1Empty.errors.otpCode);

  // Step 1 valid when mobile and otpVerified
  const s1Valid = validateStep(1, {
    ...INITIAL_REGISTRATION_FORM,
    mobile: '9876501234',
    otpVerified: true,
  });
  assert.equal(s1Valid.valid, true);

  // Step 2 requires firstName, lastName, age
  const s2Empty = validateStep(2, INITIAL_REGISTRATION_FORM);
  assert.equal(s2Empty.valid, false);
  assert.ok(s2Empty.errors.firstName);
  assert.ok(s2Empty.errors.lastName);
  assert.ok(s2Empty.errors.age);

  const s2Valid = validateStep(2, {
    ...INITIAL_REGISTRATION_FORM,
    firstName: 'Ananya',
    lastName: 'Verma',
    age: '32',
  });
  assert.equal(s2Valid.valid, true);

  // Step 3 enforces address, pin, emergency contact, and conditional insurance
  const s3InsuranceMissing = validateStep(3, {
    ...INITIAL_REGISTRATION_FORM,
    address: '14 Indiranagar',
    city: 'Bengaluru',
    pinCode: '560038',
    emergencyName: 'Rajesh Verma',
    emergencyPhone: '9876509999',
    payerType: 'Insurance',
  });
  assert.equal(s3InsuranceMissing.valid, false);
  assert.ok(s3InsuranceMissing.errors.payerProvider);
  assert.ok(s3InsuranceMissing.errors.payerPolicyNumber);

  // Step 4 enforces consent checkbox
  const s4NoConsent = validateStep(4, INITIAL_REGISTRATION_FORM);
  assert.equal(s4NoConsent.valid, false);
  assert.ok(s4NoConsent.errors.consentAccepted);
});

test('buildPatientRecordFromForm constructs a complete PatientRecord with formatted UHID', () => {
  const abhaData = getAbhaDemoProfile();
  const form = {
    ...INITIAL_REGISTRATION_FORM,
    ...abhaData,
    consentAccepted: true,
  };
  const record = buildPatientRecordFromForm(form, 3, 4500);
  assert.match(record.uhid, /^TT-\d{4}-\d{4}$/);
  assert.equal(record.uhid, generateUhid(3, 4500));
  assert.equal(record.name, 'Kavya Subramanian');
  assert.equal(record.bloodGroup, 'B+');
  assert.equal(record.payer.type, 'Self-Pay');
  assert.equal(record.payer.preAuthStatus, 'Not Required');
});
