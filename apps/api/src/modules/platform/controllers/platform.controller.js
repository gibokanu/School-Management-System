import { getRequestContext } from '../../../utils/request-context.js';
import { successResponse, validationErrorResponse } from '../../../utils/responses.js';
import {
  formatSchema,
  importConfigSchema,
  platformConfigSchema,
  platformFilterSchema,
  reportTypeSchema,
  restorePlaceholderSchema,
  rolloverPreviewSchema,
} from '../validation/platform.schema.js';
import {
  auditSearch,
  backupHistory,
  dashboard,
  events,
  exportConfiguration,
  exportReport,
  getPlatformConfig,
  importConfiguration,
  initiateBackup,
  report,
  restorePlaceholder,
  rolloverPreview,
  systemHealth,
  updatePlatformConfig,
  userActivity,
  validationUtilities,
} from '../services/platform.service.js';

function parse(schema, body, res) {
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    res.status(400).json(validationErrorResponse(parsed.error));
    return null;
  }
  return parsed.data;
}

function parseParams(req, res) {
  const type = parse(reportTypeSchema, req.params.type, res);
  if (!type) return null;
  const filters = parse(platformFilterSchema, req.query, res);
  if (!filters) return null;
  return { type, filters };
}

export const platformController = Object.freeze({
  async dashboard(req, res, next) {
    try {
      res.json(successResponse({ dashboard: await dashboard(req) }));
    } catch (error) {
      next(error);
    }
  },
  async report(req, res, next) {
    const params = parseParams(req, res);
    if (!params) return;
    try {
      const reportData = await report(req, params.type, params.filters);
      res.json(successResponse({ report: reportData }, reportData.meta));
    } catch (error) {
      next(error);
    }
  },
  async exportReport(req, res, next) {
    const params = parseParams(req, res);
    if (!params) return;
    const format = parse(formatSchema, req.query.format ?? 'csv', res);
    if (!format) return;
    try {
      const exported = await exportReport(
        req,
        params.type,
        params.filters,
        format,
        getRequestContext(req),
      );
      res.setHeader('Content-Type', exported.contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${exported.filename}"`);
      res.send(exported.body);
    } catch (error) {
      next(error);
    }
  },
  async config(req, res, next) {
    try {
      res.json(successResponse({ config: await getPlatformConfig(req) }));
    } catch (error) {
      next(error);
    }
  },
  async updateConfig(req, res, next) {
    const data = parse(platformConfigSchema, req.body, res);
    if (!data) return;
    try {
      res.json(
        successResponse({ config: await updatePlatformConfig(req, data, getRequestContext(req)) }),
      );
    } catch (error) {
      next(error);
    }
  },
  async audit(req, res, next) {
    const filters = parse(platformFilterSchema, req.query, res);
    if (!filters) return;
    try {
      const reportData = await auditSearch(req, filters);
      res.json(successResponse({ audit: reportData }, reportData.meta));
    } catch (error) {
      next(error);
    }
  },
  async userActivity(req, res, next) {
    const filters = parse(platformFilterSchema, req.query, res);
    if (!filters) return;
    try {
      res.json(successResponse(await userActivity(req, filters)));
    } catch (error) {
      next(error);
    }
  },
  async events(req, res, next) {
    const filters = parse(platformFilterSchema, req.query, res);
    if (!filters) return;
    try {
      res.json(successResponse(await events(req, filters)));
    } catch (error) {
      next(error);
    }
  },
  async health(req, res, next) {
    try {
      res.json(successResponse({ health: await systemHealth(req) }));
    } catch (error) {
      next(error);
    }
  },
  async initiateBackup(req, res, next) {
    try {
      res
        .status(201)
        .json(successResponse({ backup: await initiateBackup(req, getRequestContext(req)) }));
    } catch (error) {
      next(error);
    }
  },
  async backups(req, res, next) {
    const filters = parse(platformFilterSchema, req.query, res);
    if (!filters) return;
    try {
      res.json(successResponse(await backupHistory(req, filters)));
    } catch (error) {
      next(error);
    }
  },
  async restore(req, res, next) {
    const data = parse(restorePlaceholderSchema, req.body, res);
    if (!data) return;
    try {
      res
        .status(201)
        .json(
          successResponse({ restore: await restorePlaceholder(req, data, getRequestContext(req)) }),
        );
    } catch (error) {
      next(error);
    }
  },
  async exportConfig(req, res, next) {
    try {
      res.json(successResponse({ config: await exportConfiguration(req, getRequestContext(req)) }));
    } catch (error) {
      next(error);
    }
  },
  async importConfig(req, res, next) {
    const data = parse(importConfigSchema, req.body, res);
    if (!data) return;
    try {
      res.json(
        successResponse({ config: await importConfiguration(req, data, getRequestContext(req)) }),
      );
    } catch (error) {
      next(error);
    }
  },
  async validateData(req, res, next) {
    try {
      res.json(
        successResponse({ validation: await validationUtilities(req, getRequestContext(req)) }),
      );
    } catch (error) {
      next(error);
    }
  },
  async rollover(req, res, next) {
    const data = parse(rolloverPreviewSchema, req.body, res);
    if (!data) return;
    try {
      res.json(
        successResponse({ rollover: await rolloverPreview(req, data, getRequestContext(req)) }),
      );
    } catch (error) {
      next(error);
    }
  },
});
