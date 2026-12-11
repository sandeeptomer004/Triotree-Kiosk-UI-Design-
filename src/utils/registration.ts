import { PatientRecord } from '../data/kioskData';

export type KioskRegStep = 1 | 2 | 3;

export type RegistrationMethod = 'hub' | 'abha-scan' | 'manual' | 'pre-reg';

export interface PinCodeLocation {
  pin: string;
  city: string;
  state: string;
  localityHint: string;
}

export const PIN_CODE_DIRECTORY: Record<string, PinCodeLocation> = {
  '201301': { pin: '201301', city: 'Noida', state: 'Uttar Pradesh', localityHint: 'Sector 62 / Sector 63' },
  '201304': { pin: '201304', city: 'Noida', state: 'Uttar Pradesh', localityHint: 'Sector 110 / Expressway' },
  '110001': { pin: '110001', city: 'New Delhi', state: 'Delhi', localityHint: 'Connaught Place' },
  '560038': { pin: '560038', city: 'Bengaluru', state: 'Karnataka', localityHint: 'Indiranagar' },
  '560102': { pin: '560102', city: 'Bengaluru', state: 'Karnataka', localityHint: 'HSR Layout' },
  '400001': { pin: '400001', city: 'Mumbai', state: 'Maharashtra', localityHint: 'Fort / South Mumbai' },
  '411001': { pin: '411001', city: 'Pune', state: 'Maharashtra', localityHint: 'Camp / Koregaon Park' },
  '500081': { pin: '500081', city: 'Hyderabad', state: 'Telangana', localityHint: 'HITEC City / Madhapur' },
  '600001': { pin: '600001', city: 'Chennai', state: 'Tamil Nadu', localityHint: 'Parrys / Central' },
};

export interface RegistrationFormData {
  // Step 1: Mobile & Verification
  mobile: string;
  otpSent: boolean;
  otpCode: string;
  otpVerified: boolean;
  abhaId: string;
  abhaScanned: boolean;
  preRegId: string;

  // Step 2: Express Patient Details
  title: 'Mr.' | 'Mrs.' | 'Ms.' | 'Master' | 'Dr.';
  firstName: string;
  lastName: string;
  dob: string;
  age: string;
  ageUnit: 'Years' | 'Months' | 'Days';
  gender: 'Male' | 'Female' | 'Other';
  pinCode: string;
  city: string;
  state: string;
  locality: string;
  address: string;

  // Next of Kin (Emergency)
  kinName: string;
  kinRelation: 'Spouse' | 'Parent' | 'Child' | 'Sibling' | 'Friend';
  kinPhone: string;

  // Optional HIS Details
  email: string;
  bloodGroup: string;
  maritalStatus: 'Single' | 'Married' | 'Other';
  idProofType: 'Aadhaar' | 'PAN Card' | 'Passport' | 'Driving License';
  idProofNumber: string;
  payerType: PatientRecord['payer']['type'];
  payerProvider: string;
  payerPolicyNumber: string;

  // Step 3: Medical Consent
  consentAccepted: boolean;
}

export const INITIAL_REGISTRATION_FORM: RegistrationFormData = {
  mobile: '',
  otpSent: false,
  otpCode: '',
  otpVerified: false,
  abhaId: '',
  abhaScanned: false,
  preRegId: '',

  title: 'Mr.',
  firstName: '',
  lastName: '',
  dob: '',
  age: '',
  ageUnit: 'Years',
  gender: 'Male',
  pinCode: '',
  city: 'Noida',
  state: 'Uttar Pradesh',
  locality: '',
  address: '',

  kinName: '',
  kinRelation: 'Spouse',
  kinPhone: '',

  email: '',
  bloodGroup: 'O+',
  maritalStatus: 'Single',
  idProofType: 'Aadhaar',
  idProofNumber: '',
  payerType: 'Self-Pay',
  payerProvider: '',
  payerPolicyNumber: '',

  consentAccepted: false,
};

export const DEMO_OTP = '123456';

export function sanitizeDigits(value: string, maxLen: number): string {
  return value.replace(/\D/g, '').slice(0, maxLen);
}

export function isValidIndianMobile(mobile: string): boolean {
  return /^[6-9]\d{9}$/.test(mobile.trim());
}

export function maskMobileNumber(mobile: string): string {
  const digits = sanitizeDigits(mobile, 10);
  if (digits.length < 4) return digits;
  return `****** ${digits.slice(-4)}`;
}

export function lookupPinCode(pin: string): PinCodeLocation | null {
  const clean = sanitizeDigits(pin, 6);
  if (clean.length !== 6) return null;
  return PIN_CODE_DIRECTORY[clean] || null;
}

export function calculateAgeFromDob(dob: string, referenceDate: Date = new Date()): number | null {
  if (!dob) return null;
  const parsed = new Date(`${dob}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return null;

  let age = referenceDate.getFullYear() - parsed.getFullYear();
  const monthDiff = referenceDate.getMonth() - parsed.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && referenceDate.getDate() < parsed.getDate())) {
    age -= 1;
  }
  if (age < 0 || age > 120) return null;
  return age;
}

export function findPatientsByMobile(patients: PatientRecord[], mobile: string): PatientRecord[] {
  const clean = sanitizeDigits(mobile, 10);
  if (clean.length < 10) return [];
  return patients.filter((p) => sanitizeDigits(p.phone, 10) === clean);
}

export function findPotentialDuplicates(
  patients: PatientRecord[],
  firstName: string,
  lastName: string,
  mobile: string
): PatientRecord[] {
  const targetName = `${firstName.trim()} ${lastName.trim()}`.trim().toLowerCase();
  const cleanMobile = sanitizeDigits(mobile, 10);
  if (!targetName) return [];

  return patients.filter((p) => {
    const existingName = p.name.trim().toLowerCase();
    const existingMobile = sanitizeDigits(p.phone, 10);
    const exactNameMatch = existingName === targetName;
    const sameFirstAndMobile =
      firstName.trim().length >= 3 &&
      cleanMobile.length === 10 &&
      existingMobile === cleanMobile &&
      existingName.startsWith(firstName.trim().toLowerCase());
    return exactNameMatch || sameFirstAndMobile;
  });
}

export interface StepValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

export function validateExpressForm(form: RegistrationFormData): StepValidationResult {
  const errors: Record<string, string> = {};

  if (form.firstName.trim().length < 2) {
    errors.firstName = 'Enter patient first name (min 2 letters).';
  }
  if (form.lastName.trim().length < 1) {
    errors.lastName = 'Enter last name.';
  }

  const numericAge = Number(form.age);
  if (!form.age.trim() || Number.isNaN(numericAge) || numericAge < 0 || numericAge > 120) {
    errors.age = 'Select DOB or enter valid age.';
  }

  if (form.pinCode.trim() && !/^\d{6}$/.test(form.pinCode.trim())) {
    errors.pinCode = 'PIN code must be 6 digits.';
  }
  if (form.city.trim().length < 2) {
    errors.city = 'Enter city name.';
  }
  if (form.locality.trim().length < 2 && form.address.trim().length < 2) {
    errors.locality = 'Enter locality or street address.';
  }

  if (form.kinName.trim().length < 2) {
    errors.kinName = 'Enter Next of Kin / emergency contact name.';
  }
  if (!isValidIndianMobile(form.kinPhone)) {
    errors.kinPhone = 'Enter valid 10-digit emergency mobile.';
  }

  if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
    errors.email = 'Enter a valid email or leave blank.';
  }

  if (form.payerType !== 'Self-Pay') {
    if (form.payerProvider.trim().length < 2) {
      errors.payerProvider = 'Enter insurer / corporate name.';
    }
    if (form.payerPolicyNumber.trim().length < 3) {
      errors.payerPolicyNumber = 'Enter policy / member ID.';
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function generateUhid(existingCount: number, randomSeed?: number): string {
  const year = new Date().getFullYear();
  const base = randomSeed !== undefined ? randomSeed : Math.floor(4000 + Math.random() * 5000);
  const seq = ((base + existingCount) % 9000) + 1000;
  return `TT-${year}-${seq}`;
}

export function buildPatientRecordFromForm(
  form: RegistrationFormData,
  existingCount: number,
  randomSeed?: number
): PatientRecord {
  const uhid = generateUhid(existingCount, randomSeed);
  const fullName = `${form.firstName.trim()} ${form.lastName.trim()}`.trim();
  const fullAddress = [
    form.address.trim(),
    form.locality.trim(),
    form.city.trim(),
    form.state.trim(),
    form.pinCode.trim(),
  ]
    .filter(Boolean)
    .join(', ');

  return {
    uhid,
    name: fullName,
    age: Number(form.age) || 0,
    gender: form.gender,
    phone: form.mobile.trim(),
    email: form.email.trim() || 'Not provided',
    bloodGroup: form.bloodGroup,
    address: fullAddress,
    payer:
      form.payerType === 'Self-Pay'
        ? {
            type: 'Self-Pay',
            provider: 'Direct Patient Account',
            policyNumber: `SELF-${uhid.slice(-4)}`,
            preAuthStatus: 'Not Required',
          }
        : {
            type: form.payerType,
            provider: form.payerProvider.trim(),
            policyNumber: form.payerPolicyNumber.trim(),
            preAuthStatus: 'Pending',
          },
  };
}

export function getAbhaDemoProfile(fallbackMobile?: string): Partial<RegistrationFormData> {
  return {
    abhaId: '91-4829-3310-7742',
    abhaScanned: true,
    otpVerified: true,
    otpSent: true,
    otpCode: DEMO_OTP,
    mobile: isValidIndianMobile(fallbackMobile || '') ? fallbackMobile : '9845123490',
    title: 'Ms.',
    firstName: 'Kavya',
    lastName: 'Subramanian',
    dob: '1993-08-21',
    age: String(calculateAgeFromDob('1993-08-21') ?? 33),
    ageUnit: 'Years',
    gender: 'Female',
    bloodGroup: 'B+',
    maritalStatus: 'Single',
    idProofType: 'Aadhaar',
    idProofNumber: 'XXXX-XXXX-4918',
    email: 'kavya.subramanian@example.com',
    address: '28 Palm Grove Avenue',
    locality: 'HSR Layout',
    city: 'Bengaluru',
    state: 'Karnataka',
    pinCode: '560102',
    kinName: 'Karthik Subramanian',
    kinRelation: 'Spouse',
    kinPhone: '9845123491',
  };
}

export const PRE_REGISTERED_DEMO: Record<string, Partial<RegistrationFormData>> = {
  'PRE-8821': {
    preRegId: 'PRE-8821',
    title: 'Mr.',
    firstName: 'Aryan',
    lastName: 'Rajput',
    dob: '1994-12-11',
    age: String(calculateAgeFromDob('1994-12-11') ?? 31),
    ageUnit: 'Years',
    gender: 'Male',
    bloodGroup: 'O+',
    maritalStatus: 'Single',
    idProofType: 'PAN Card',
    idProofNumber: 'AYBPT7116K',
    email: 'aryan.rajput@example.com',
    address: 'H-60',
    locality: 'H Block, Sector 63',
    city: 'Noida',
    state: 'Uttar Pradesh',
    pinCode: '201301',
    kinName: 'Sandeep Tomer',
    kinRelation: 'Sibling',
    kinPhone: '9876543211',
  },
  'PRE-4409': {
    preRegId: 'PRE-4409',
    title: 'Mrs.',
    firstName: 'Neha',
    lastName: 'Kapoor',
    dob: '1989-04-06',
    age: String(calculateAgeFromDob('1989-04-06') ?? 37),
    ageUnit: 'Years',
    gender: 'Female',
    bloodGroup: 'A+',
    maritalStatus: 'Married',
    idProofType: 'Aadhaar',
    idProofNumber: 'XXXX-XXXX-8024',
    email: 'neha.kapoor@example.com',
    address: 'Tower B-1104',
    locality: 'Sector 62',
    city: 'Noida',
    state: 'Uttar Pradesh',
    pinCode: '201301',
    kinName: 'Vikram Kapoor',
    kinRelation: 'Spouse',
    kinPhone: '9810442290',
  },
};

export function lookupPreRegistration(code: string): Partial<RegistrationFormData> | null {
  const normalized = code.trim().toUpperCase();
  return PRE_REGISTERED_DEMO[normalized] || null;
}
