import { getRequestContext } from '../../../utils/request-context.js';
import { successResponse } from '../../../utils/responses.js';
import { getCurrentSchool, updateCurrentSchool } from '../services/school.service.js';
import { schoolUpdateSchema } from '../validation/school.schema.js';

export async function getSchool(req, res, next) {
  try {
    const { data } = await getCurrentSchool(req);
    return res.json(successResponse(data));
  } catch (error) {
    return next(error);
  }
}

export async function patchSchool(req, res, next) {
  try {
    const data = schoolUpdateSchema.parse(req.body);
    const result = await updateCurrentSchool({ req, data, context: getRequestContext(req) });
    return res.json(successResponse(result));
  } catch (error) {
    return next(error);
  }
}
