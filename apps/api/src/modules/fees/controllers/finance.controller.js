import { getRequestContext } from '../../../utils/request-context.js';
import { successResponse, validationErrorResponse } from '../../../utils/responses.js';
import {
  adjustmentSchema,
  assignFeesSchema,
  chargeSchema,
  discountSchema,
  feeStructureSchema,
  feeStructureUpdateSchema,
  paymentSchema,
  reportQuerySchema,
  waiverSchema,
} from '../validation/finance.schema.js';
import {
  applyDiscount,
  approveWaiver,
  assignFeeStructure,
  createAdjustment,
  createCharge,
  createFeeStructure,
  financeDashboard,
  financeReports,
  listAccounts,
  listFeeStructures,
  receivePayment,
  receipts as listReceipts,
  studentStatement,
  updateFeeStructure,
} from '../services/finance.service.js';

function parse(schema, body, res) {
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    res.status(400).json(validationErrorResponse(parsed.error));
    return null;
  }
  return parsed.data;
}

export const financeController = Object.freeze({
  async listFeeStructures(req, res, next) {
    try {
      res.json(successResponse({ feeStructures: await listFeeStructures(req) }));
    } catch (error) {
      next(error);
    }
  },
  async createFeeStructure(req, res, next) {
    const data = parse(feeStructureSchema, req.body, res);
    if (!data) return;
    try {
      const feeStructure = await createFeeStructure(req, data, getRequestContext(req));
      res.status(201).json(successResponse({ feeStructure }));
    } catch (error) {
      next(error);
    }
  },
  async updateFeeStructure(req, res, next) {
    const data = parse(feeStructureUpdateSchema, req.body, res);
    if (!data) return;
    try {
      const feeStructure = await updateFeeStructure(
        req,
        req.params.id,
        data,
        getRequestContext(req),
      );
      res.json(successResponse({ feeStructure }));
    } catch (error) {
      next(error);
    }
  },
  async assignFees(req, res, next) {
    const data = parse(assignFeesSchema, req.body, res);
    if (!data) return;
    try {
      const ledgerEntries = await assignFeeStructure(req, data, getRequestContext(req));
      res.status(201).json(successResponse({ ledgerEntries }));
    } catch (error) {
      next(error);
    }
  },
  async createCharge(req, res, next) {
    const data = parse(chargeSchema, req.body, res);
    if (!data) return;
    try {
      const ledgerEntry = await createCharge(req, data, getRequestContext(req));
      res.status(201).json(successResponse({ ledgerEntry }));
    } catch (error) {
      next(error);
    }
  },
  async accounts(req, res, next) {
    try {
      res.json(successResponse({ accounts: await listAccounts(req) }));
    } catch (error) {
      next(error);
    }
  },
  async statement(req, res, next) {
    try {
      res.json(successResponse({ statement: await studentStatement(req, req.params.studentId) }));
    } catch (error) {
      next(error);
    }
  },
  async payment(req, res, next) {
    const data = parse(paymentSchema, req.body, res);
    if (!data) return;
    try {
      const idempotencyKey = req.get('Idempotency-Key')?.trim() || data.idempotencyKey;
      const result = await receivePayment(req, { ...data, idempotencyKey }, getRequestContext(req));
      res.status(result.idempotentReplay ? 200 : 201).json(successResponse(result));
    } catch (error) {
      next(error);
    }
  },
  async receipts(req, res, next) {
    try {
      res.json(successResponse({ receipts: await listReceipts(req) }));
    } catch (error) {
      next(error);
    }
  },
  async discount(req, res, next) {
    const data = parse(discountSchema, req.body, res);
    if (!data) return;
    try {
      const ledgerEntry = await applyDiscount(req, data, getRequestContext(req));
      res.status(201).json(successResponse({ ledgerEntry }));
    } catch (error) {
      next(error);
    }
  },
  async waiver(req, res, next) {
    const data = parse(waiverSchema, req.body, res);
    if (!data) return;
    try {
      const ledgerEntry = await approveWaiver(req, data, getRequestContext(req));
      res.status(201).json(successResponse({ ledgerEntry }));
    } catch (error) {
      next(error);
    }
  },
  async adjustment(req, res, next) {
    const data = parse(adjustmentSchema, req.body, res);
    if (!data) return;
    try {
      const ledgerEntry = await createAdjustment(req, data, getRequestContext(req));
      res.status(201).json(successResponse({ ledgerEntry }));
    } catch (error) {
      next(error);
    }
  },
  async dashboard(req, res, next) {
    try {
      res.json(successResponse({ dashboard: await financeDashboard(req) }));
    } catch (error) {
      next(error);
    }
  },
  async reports(req, res, next) {
    const query = parse(reportQuerySchema, req.query, res);
    if (!query) return;
    try {
      res.json(successResponse({ reports: await financeReports(req, query) }));
    } catch (error) {
      next(error);
    }
  },
});
