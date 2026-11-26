import { UserRole } from '../types/domain';

export const VALIDATION_CONSTRAINTS = {
  idPattern: /^[a-zA-Z0-9_-]+$/,
  collegeIdPattern: /^[a-z0-9_-]+$/,
  collegeCodePattern: /^[A-Z0-9_-]+$/,
  emailPattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  phonePattern: /^[+]?[0-9\s()-]{7,20}$/,
  fullName: { minLength: 2, maxLength: 120 },
  email: { maxLength: 160 },
  phone: { maxLength: 24 },
  collegeId: { minLength: 2, maxLength: 64 },
  collegeName: { minLength: 2, maxLength: 160 },
  collegeCode: { minLength: 2, maxLength: 20 },
  address: { minLength: 2, maxLength: 240 },
  employeeOrLicenseId: { minLength: 2, maxLength: 64 },
  notes: { maxLength: 500 },
  announcementTitle: { minLength: 3, maxLength: 160 },
  announcementMessage: { minLength: 5, maxLength: 2000 },
} as const;

export function sanitizeString(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

export function validateEmail(email: string): string | null {
  const cleaned = email.trim();
  if (!cleaned) return 'Email address is required.';
  if (cleaned.length > VALIDATION_CONSTRAINTS.email.maxLength) {
    return `Email must be at most ${VALIDATION_CONSTRAINTS.email.maxLength} characters.`;
  }
  if (!VALIDATION_CONSTRAINTS.emailPattern.test(cleaned)) {
    return 'Enter a valid email address.';
  }
  return null;
}

export function validatePassword(password: string): string | null {
  if (!password) return 'Password is required.';
  if (password.length < 8) return 'Password must be at least 8 characters.';
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    return 'Password must include both letters and numbers.';
  }
  return null;
}

export function validateRegistrationInput(input: {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
  collegeId: string;
  requestedRole: 'student' | 'driver' | 'college_admin';
  employeeOrLicenseId?: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  const name = input.fullName.trim();
  if (
    name.length < VALIDATION_CONSTRAINTS.fullName.minLength ||
    name.length > VALIDATION_CONSTRAINTS.fullName.maxLength
  ) {
    errors.fullName = `Full name must be between ${VALIDATION_CONSTRAINTS.fullName.minLength} and ${VALIDATION_CONSTRAINTS.fullName.maxLength} characters.`;
  }

  const emailErr = validateEmail(input.email);
  if (emailErr) errors.email = emailErr;

  const phone = input.phone.trim();
  if (phone && !VALIDATION_CONSTRAINTS.phonePattern.test(phone)) {
    errors.phone = 'Enter a valid phone number (7–20 digits).';
  }

  const pwdErr = validatePassword(input.password);
  if (pwdErr) errors.password = pwdErr;

  if (input.password !== input.confirmPassword) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  if (
    !input.collegeId ||
    input.collegeId.length < VALIDATION_CONSTRAINTS.collegeId.minLength ||
    !VALIDATION_CONSTRAINTS.collegeIdPattern.test(input.collegeId)
  ) {
    errors.collegeId = 'Select a valid institution.';
  }

  if (input.requestedRole !== UserRole.STUDENT) {
    const refId = (input.employeeOrLicenseId || '').trim();
    if (
      refId.length < VALIDATION_CONSTRAINTS.employeeOrLicenseId.minLength ||
      refId.length > VALIDATION_CONSTRAINTS.employeeOrLicenseId.maxLength
    ) {
      errors.employeeOrLicenseId = 'Employee / Driving License ID is required for verification.';
    }
  }

  return errors;
}

export function validateCollegeInput(input: {
  id: string;
  name: string;
  code: string;
  address: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  const id = input.id.trim().toLowerCase();
  const code = input.code.trim().toUpperCase();
  const name = input.name.trim();
  const address = input.address.trim();

  if (
    id.length < VALIDATION_CONSTRAINTS.collegeId.minLength ||
    id.length > VALIDATION_CONSTRAINTS.collegeId.maxLength ||
    !VALIDATION_CONSTRAINTS.collegeIdPattern.test(id)
  ) {
    errors.id = 'College ID must use 2–64 lowercase letters, numbers, hyphens, or underscores.';
  }

  if (
    name.length < VALIDATION_CONSTRAINTS.collegeName.minLength ||
    name.length > VALIDATION_CONSTRAINTS.collegeName.maxLength
  ) {
    errors.name = 'Institution name must be 2–160 characters.';
  }

  if (
    code.length < VALIDATION_CONSTRAINTS.collegeCode.minLength ||
    code.length > VALIDATION_CONSTRAINTS.collegeCode.maxLength ||
    !VALIDATION_CONSTRAINTS.collegeCodePattern.test(code)
  ) {
    errors.code = 'Institution code must be 2–20 uppercase letters or digits.';
  }

  if (
    address.length < VALIDATION_CONSTRAINTS.address.minLength ||
    address.length > VALIDATION_CONSTRAINTS.address.maxLength
  ) {
    errors.address = 'Address must be 2–240 characters.';
  }

  return errors;
}
