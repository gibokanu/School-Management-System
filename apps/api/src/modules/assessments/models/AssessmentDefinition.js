import { defineModel, oneOf, trimmed } from '../../../db/model.js';

export const AssessmentDefinition = defineModel('AssessmentDefinition', {
  collection: 'assessmentdefinitions',
  fields: { name: trimmed, status: oneOf(['draft', 'active', 'archived']) },
});
