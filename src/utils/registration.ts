import { PatientRecord } from '../data/kioskData';

export type RegistrationStep = 1 | 2 | 3 | 4;

export interface RegistrationFormData {
  // Step 1: Identity & Verification
  verificationMode: 'mobile' | 'abha';
  mobile: string;
  otpSent: boolean;
  otpCode: string;
  otpVerified: boolean;
  abhaId: string;
  abhaScanned: boolean;

  // Step 2: Personal Details
  title: 'Mr.' | 'Mrs.' | 'Ms.' | 'Master' | 'Dr.';
  firstName: string;
  lastName: string;
  dob: string;
  age: string;
  gender: 'Male' | 'Female' | 'Other';
  bloodGroup: string;
  idProofType: 'Aadhaar' | 'PAN' | 'Passport' | 'Driving License';
  idProofNumber: string;

  // Step 3: Contact, Emergency & Payer
  email: string;
  address: string;
  city: string;
  pinCode: string;
  emergencyName: string;
  emergencyRelation: 'Spouse' | 'Parent' | 'Sibling' | 'Child' | 'Friend';
  emergencyPhone: string;
  payerType: PatientRecord['payer']['type'];
  payerProvider: string;
  payerPolicyNumber: string;

  // Step 4: Consent
  consentAccepted: boolean;
}

export const INITIAL_REGISTRATION_FORM: RegistrationFormData = {
  verificationMode: 'mobile',
  mobile: '',
  otpSent: false,
  otpCode: '',
  otpVerified: false,
  abhaId: '',
  abhaScanned: false,

  title: 'Mr.',
  firstName: '',
  lastName: '',
  dob: '',
  age: '',
  gender: 'Male',
  bloodGroup: 'O+',
  idProofType: 'Aadhaar',
  idProofNumber: '',

  email: '',
  address: '',
  city: 'Bengaluru',
  pinCode: '',
  emergencyName: '',
  emergencyRelation: 'Spouse',
  emergencyPhone: '',
  payerType: 'Self-Pay',
  payerProvider: '',
  payerPolicyNumber: '',

  consentAccepted: false,
};

export const DEMO_OTP = '1234';

export function sanitizeDigits(value: string, maxLen: number): string {
  return value.replace(/\D/g, '').slice(0, maxLen);
}

export function isValidIndianMobile(mobile: string): boolean {
  return /^[6-9]\d{9}$/.test(mobile.trim());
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

export interface StepValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

export function validateStep(step: RegistrationStep, form: RegistrationFormData): StepValidationResult {
  const errors: Record<string, string> = {};

  if (step === 1) {
    if (!isValidIndianMobile(form.mobile)) {
      errors.mobile = 'Enter a valid 10-digit mobile number starting with 6–9.';
    }
    if (!form.otpVerified && !form.abhaScanned) {
      errors.otpCode = form.otpSent
        ? 'Please verify the 4-digit OTP (demo code: 1234) to continue.'
        : 'Send and verify OTP, or scan an ABHA / Aadhaar QR to continue.';
    }
  }

  if (step === 2) {
    if (form.firstName.trim().length < 2) {
      errors.firstName = 'Enter patient first name (at least 2 characters).';
    }
    if (form.lastName.trim().length < 1) {
      errors.lastName = 'Enter patient last name.';
    }
    const numericAge = Number(form.age);
    if (!form.age.trim() || Number.isNaN(numericAge) || numericAge < 0 || numericAge > 120) {
      errors.age = 'Select Date of Birth or enter a valid age (0–120).';
    }
  }

  if (step === 3) {
    if (form.address.trim().length < 5) {
      errors.address = 'Enter house / street address (at least 5 characters).';
    }
    if (form.city.trim().length < 2) {
      errors.city = 'Enter city name.';
    }
    if (!/^\d{6}$/.test(form.pinCode.trim())) {
      errors.pinCode = 'Enter a valid 6-digit PIN code.';
    }
    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      errors.email = 'Enter a valid email address or leave blank.';
    }
    if (form.emergencyName.trim().length < 2) {
      errors.emergencyName = 'Enter an emergency contact name.';
    }
    if (!isValidIndianMobile(form.emergencyPhone)) {
      errors.emergencyPhone = 'Enter a valid 10-digit emergency mobile number.';
    }
    if (form.payerType !== 'Self-Pay') {
      if (form.payerProvider.trim().length < 2) {
        errors.payerProvider = 'Enter insurer / TPA / organization name.';
      }
      if (form.payerPolicyNumber.trim().length < 3) {
        errors.payerPolicyNumber = 'Enter policy or member ID.';
      }
    }
  }

  if (step === 4) {
    if (!form.consentAccepted) {
      errors.consentAccepted = 'Please accept the patient registration and privacy consent to generate your UHID.';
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
  const fullAddress = [form.address.trim(), form.city.trim(), form.pinCode.trim()]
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

export function getAbhaDemoProfile(): Partial<RegistrationFormData> {
  return {
    verificationMode: 'abha',
    abhaId: '91-4829-3310-7742',
    abhaScanned: true,
    otpVerified: true,
    otpSent: true,
    otpCode: DEMO_OTP,
    mobile: '9845123490',
    title: 'Ms.',
    firstName: 'Kavya',
    lastName: 'Subramanian',
    dob: '1993-08-21',
    age: String(calculateAgeFromDob('1993-08-21') ?? 33),
    gender: 'Female',
    bloodGroup: 'B+',
    idProofType: 'Aadhaar',
    idProofNumber: 'XXXX-XXXX-4918',
    email: 'kavya.subramanian@example.com',
    address: '28 Palm Grove Avenue, HSR Layout',
    city: 'Bengaluru',
    pinCode: '560102',
    emergencyName: 'Karthik Subramanian',
    emergencyRelation: 'Spouse',
    emergencyPhone: '9845123491',
  };
}
