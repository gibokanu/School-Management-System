import { defineModel, json, oneOf } from '../../../db/model.js';

export const BackupRecord = defineModel('BackupRecord', {
  collection: 'backuprecords',
  fields: {
    type: oneOf(['database', 'configuration']),
    status: oneOf(['queued', 'completed', 'failed', 'restore_placeholder']),
    metadata: json.any({ default: () => ({}) }),
  },
});
