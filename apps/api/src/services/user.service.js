import { getCapabilitiesForRole } from '@ssms/shared';

export function normalizeEmail(email) {
  return email.trim().toLowerCase();
}

export function serializeSchool(school) {
  if (!school) return null;
  return {
    id: school._id?.toString(),
    name: school.name,
    code: school.code,
    defaultCurrency: school.defaultCurrency,
    status: school.status,
  };
}

export function objectIdOf(value) {
  return value?._id ?? value;
}

export function serializeUser(user, school) {
  return {
    id: user._id.toString(),
    schoolId: objectIdOf(user.schoolId)?.toString() ?? null,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone ?? null,
    role: user.role,
    capabilities: user.capabilities?.length ? user.capabilities : getCapabilitiesForRole(user.role),
    status: user.status,
    mustChangePassword: user.mustChangePassword,
    school: serializeSchool(school ?? user.schoolId),
  };
}
