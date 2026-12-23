import { defineModel, oneOf, trimmed } from '../../../db/model.js';

export const PromotionRecord = defineModel('PromotionRecord', {
  collection: 'promotionrecords',
  fields: { decision: oneOf(['promote', 'repeat', 'conditional', 'graduate']), reason: trimmed },
});
