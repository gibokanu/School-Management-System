import { CAPABILITY_VALUES, ROLE_VALUES, getCapabilitiesForRole } from '@ssms/shared';

import { defineModel, lowerText, oneOf, ref, trimmed } from '../db/model.js';

export const User = defineModel('User', {
  collection: 'users',
  fields: {
    schoolId: ref('School'),
    fullName: trimmed,
    email: lowerText,
    normalizedEmail: lowerText,
    phone: trimmed,
    role: oneOf(ROLE_VALUES),
    capabilities: oneOf(CAPABILITY_VALUES),
    passwordHash: { hidden: true },
    status: oneOf(['active', 'disabled', 'archived']),
  },
  beforeValidate(user) {
    if (user.email) user.normalizedEmail = user.email;
    if (!user.capabilities?.length && user.role)
      user.capabilities = [...getCapabilitiesForRole(user.role)];
  },
});
