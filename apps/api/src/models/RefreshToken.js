import { defineModel } from '../db/model.js';

export const RefreshToken = defineModel('RefreshToken', {
  collection: 'refreshtokens',
  fields: { tokenHash: { hidden: true } },
});
