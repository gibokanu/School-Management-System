import { getRequestContext } from '../../../utils/request-context.js';
import { successResponse, validationErrorResponse } from '../../../utils/responses.js';
import {
  processResultsSchema,
  promotionSchema,
  reportCardSchema,
  resultQuerySchema,
  workflowSchema,
} from '../validation/result.schema.js';
import {
  analytics as resultAnalytics,
  approveResult,
  executePromotion,
  generateReportCard,
  listResults,
  processResults,
  releaseResult,
  reviewResult,
  submitResult,
} from '../services/result.service.js';
import { AcademicHistory } from '../models/AcademicHistory.js';

function parse(schema, body, res) {
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    res.status(400).json(validationErrorResponse(parsed.error));
    return null;
  }
  return parsed.data;
}

export const resultController = Object.freeze({
  async process(req, res, next) {
    const data = parse(processResultsSchema, req.body, res);
    if (!data) return;
    try {
      res
        .status(201)
        .json(
          successResponse({ results: await processResults(req, data, getRequestContext(req)) }),
        );
    } catch (error) {
      next(error);
    }
  },
  async list(req, res, next) {
    const filters = parse(resultQuerySchema, req.query, res);
    if (!filters) return;
    try {
      res.json(successResponse({ results: await listResults(req, filters) }));
    } catch (error) {
      next(error);
    }
  },
  async submit(req, res, next) {
    const data = parse(workflowSchema, req.body, res);
    if (!data) return;
    try {
      res.json(
        successResponse({
          result: await submitResult(req, req.params.id, data, getRequestContext(req)),
        }),
      );
    } catch (error) {
      next(error);
    }
  },
  async review(req, res, next) {
    const data = parse(workflowSchema, req.body, res);
    if (!data) return;
    try {
      res.json(
        successResponse({
          result: await reviewResult(req, req.params.id, data, getRequestContext(req)),
        }),
      );
    } catch (error) {
      next(error);
    }
  },
  async approve(req, res, next) {
    const data = parse(workflowSchema, req.body, res);
    if (!data) return;
    try {
      res.json(
        successResponse({
          result: await approveResult(req, req.params.id, data, getRequestContext(req)),
        }),
      );
    } catch (error) {
      next(error);
    }
  },
  async release(req, res, next) {
    const data = parse(workflowSchema, req.body, res);
    if (!data) return;
    try {
      res.json(
        successResponse({
          result: await releaseResult(req, req.params.id, data, getRequestContext(req)),
        }),
      );
    } catch (error) {
      next(error);
    }
  },
  async reportCard(req, res, next) {
    const data = parse(reportCardSchema, req.body, res);
    if (!data) return;
    try {
      res.json(
        successResponse({
          reportCard: await generateReportCard(req, req.params.id, data, getRequestContext(req)),
        }),
      );
    } catch (error) {
      next(error);
    }
  },
  async promote(req, res, next) {
    const data = parse(promotionSchema, req.body, res);
    if (!data) return;
    try {
      res.status(201).json(
        successResponse({
          promotions: await executePromotion(req, data, getRequestContext(req)),
        }),
      );
    } catch (error) {
      next(error);
    }
  },
  async history(req, res, next) {
    try {
      const history = await AcademicHistory.find({ schoolId: req.user.schoolId }).sort({
        createdAt: -1,
      });
      res.json(successResponse({ history }));
    } catch (error) {
      next(error);
    }
  },
  async analytics(req, res, next) {
    const filters = parse(resultQuerySchema, req.query, res);
    if (!filters) return;
    try {
      res.json(successResponse({ analytics: await resultAnalytics(req, filters) }));
    } catch (error) {
      next(error);
    }
  },
});
