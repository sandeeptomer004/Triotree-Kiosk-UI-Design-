import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_PATIENTS } from '../data/kioskData';
import {
  DEMO_OTP,
  INITIAL_REGISTRATION_FORM,
  buildPatientRecordFromForm,
  calculateAgeFromDob,
  findPatientsByMobile,
  findPotentialDuplicates,
  generateUhid,
  getAbhaDemoProfile,
  isValidIndianMobile,
  lookupPinCode,
  lookupPreRegistration,
  maskMobileNumber,
  sanitizeDigits,
  validateExpressForm,
} from './registration';

test('sanitizeDigits & maskMobileNumber format kiosk phone entries cleanly', () => {
  assert.equal(sanitizeDigits('+91 98765-43210', 10), '9198765432');
  assert.equal(sanitizeDigits('9876543210', 10), '9876543210');
  assert.equal(maskMobileNumber('9876543210'), '****** 3210');
  assert.equal(DEMO_OTP.length, 6);
});

test('isValidIndianMobile validates 10-digit Indian mobile numbers', () => {
  assert.equal(isValidIndianMobile('9876543210'), true);
  assert.equal(isValidIndianMobile('6000112233'), true);
  assert.equal(isValidIndianMobile('1234567890'), false);
  assert.equal(isValidIndianMobile('987654321'), false);
});

test('lookupPinCode auto-fills city and state for known Indian PIN codes', () => {
  const noida = lookupPinCode('201301');
  assert.ok(noida);
  assert.equal(noida.city, 'Noida');
  assert.equal(noida.state, 'Uttar Pradesh');

  const blr = lookupPinCode('560038');
  assert.ok(blr);
  assert.equal(blr.city, 'Bengaluru');
  assert.equal(lookupPinCode('999999'), null);
});

test('calculateAgeFromDob computes exact age', () => {
  const ref = new Date('2026-12-11T00:00:00');
  assert.equal(calculateAgeFromDob('1994-12-11', ref), 32);
  assert.equal(calculateAgeFromDob('1994-12-25', ref), 31);
  assert.equal(calculateAgeFromDob('2030-01-01', ref), null);
});

test('findPatientsByMobile & findPotentialDuplicates detect existing linked records', () => {
  const linked = findPatientsByMobile(INITIAL_PATIENTS, '9876543210');
  assert.equal(linked.length, 1);
  assert.equal(linked[0].name, 'Rohan Sharma');

  const dupes = findPotentialDuplicates(INITIAL_PATIENTS, 'Rohan', 'Sharma', '9876543210');
  assert.equal(dupes.length, 1);
  assert.equal(dupes[0].uhid, 'TT-2026-1042');

  const noDupe = findPotentialDuplicates(INITIAL_PATIENTS, 'Aryan', 'Rajput', '9800011122');
  assert.equal(noDupe.length, 0);
});

test('lookupPreRegistration resolves online pre-registration codes', () => {
  const pre = lookupPreRegistration('pre-8821');
  assert.ok(pre);
  assert.equal(pre.firstName, 'Aryan');
  assert.equal(pre.city, 'Noida');
  assert.equal(lookupPreRegistration('PRE-0000'), null);
});

test('validateExpressForm enforces essential fields while keeping optional fields flexible', () => {
  const emptyRes = validateExpressForm(INITIAL_REGISTRATION_FORM);
  assert.equal(emptyRes.valid, false);
  assert.ok(emptyRes.errors.firstName);
  assert.ok(emptyRes.errors.age);
  assert.ok(emptyRes.errors.kinName);

  const validRes = validateExpressForm({
    ...INITIAL_REGISTRATION_FORM,
    firstName: 'Aryan',
    lastName: 'Rajput',
    age: '31',
    pinCode: '201301',
    city: 'Noida',
    locality: 'Sector 63',
    kinName: 'Sandeep Tomer',
    kinPhone: '9876543211',
  });
  assert.equal(validRes.valid, true);
});

test('buildPatientRecordFromForm builds complete PatientRecord from ABHA demo profile', () => {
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
});
