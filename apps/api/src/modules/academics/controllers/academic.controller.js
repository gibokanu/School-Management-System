import { getRequestContext } from '../../../utils/request-context.js';
import { successResponse } from '../../../utils/responses.js';
import { AcademicYear } from '../models/AcademicYear.js';
import { AssessmentConfiguration } from '../models/AssessmentConfiguration.js';
import { ClassLevel } from '../models/ClassLevel.js';
import { GradingScale } from '../models/GradingScale.js';
import { Stream } from '../models/Stream.js';
import { Subject } from '../models/Subject.js';
import { Term } from '../models/Term.js';
import {
  activateGradingScale,
  archiveGeneric,
  changeAcademicYearStatus,
  changeTermStatus,
  createAcademicYear,
  createAssessmentConfiguration,
  createClassLevel,
  createGeneric,
  createGradingScale,
  createTerm,
  getRecord,
  initializeSecondaryClassLevels,
  listAcademicYears,
  listModel,
  updateAcademicYear,
  updateAssessmentConfiguration,
  updateGeneric,
  updateGradingScale,
  updateTerm,
} from '../services/academic.service.js';
import {
  academicYearSchema,
  assessmentConfigurationSchema,
  classLevelSchema,
  gradingScaleSchema,
  patchSchemas,
  streamSchema,
  subjectSchema,
  termSchema,
} from '../validation/academic.schema.js';

function json(res, data, status = 200) {
  return res.status(status).json(successResponse(data));
}

function context(req) {
  return getRequestContext(req);
}

export const academicYearController = {
  list: async (req, res, next) => {
    try {
      return json(res, { academicYears: await listAcademicYears(req) });
    } catch (error) {
      return next(error);
    }
  },
  create: async (req, res, next) => {
    try {
      return json(
        res,
        {
          academicYear: await createAcademicYear(
            req,
            academicYearSchema.parse(req.body),
            context(req),
          ),
        },
        201,
      );
    } catch (error) {
      return next(error);
    }
  },
  get: async (req, res, next) => {
    try {
      return json(res, { academicYear: await getRecord(req, AcademicYear, req.params.id) });
    } catch (error) {
      return next(error);
    }
  },
  update: async (req, res, next) => {
    try {
      return json(res, {
        academicYear: await updateAcademicYear(
          req,
          req.params.id,
          patchSchemas.academicYear.parse(req.body),
          context(req),
        ),
      });
    } catch (error) {
      return next(error);
    }
  },
  activate: async (req, res, next) => {
    try {
      return json(res, {
        academicYear: await changeAcademicYearStatus(req, req.params.id, 'active', context(req)),
      });
    } catch (error) {
      return next(error);
    }
  },
  close: async (req, res, next) => {
    try {
      return json(res, {
        academicYear: await changeAcademicYearStatus(req, req.params.id, 'closed', context(req)),
      });
    } catch (error) {
      return next(error);
    }
  },
  archive: async (req, res, next) => {
    try {
      return json(res, {
        academicYear: await changeAcademicYearStatus(req, req.params.id, 'archived', context(req)),
      });
    } catch (error) {
      return next(error);
    }
  },
};

export const termController = {
  list: async (req, res, next) => {
    try {
      return json(res, { terms: await listModel(req, Term, { academicYearId: 1, order: 1 }) });
    } catch (error) {
      return next(error);
    }
  },
  create: async (req, res, next) => {
    try {
      return json(
        res,
        { term: await createTerm(req, termSchema.parse(req.body), context(req)) },
        201,
      );
    } catch (error) {
      return next(error);
    }
  },
  get: async (req, res, next) => {
    try {
      return json(res, { term: await getRecord(req, Term, req.params.id) });
    } catch (error) {
      return next(error);
    }
  },
  update: async (req, res, next) => {
    try {
      return json(res, {
        term: await updateTerm(req, req.params.id, patchSchemas.term.parse(req.body), context(req)),
      });
    } catch (error) {
      return next(error);
    }
  },
  activate: async (req, res, next) => {
    try {
      return json(res, {
        term: await changeTermStatus(req, req.params.id, 'active', context(req)),
      });
    } catch (error) {
      return next(error);
    }
  },
  close: async (req, res, next) => {
    try {
      return json(res, {
        term: await changeTermStatus(req, req.params.id, 'closed', context(req)),
      });
    } catch (error) {
      return next(error);
    }
  },
  archive: async (req, res, next) => {
    try {
      return json(res, {
        term: await changeTermStatus(req, req.params.id, 'archived', context(req)),
      });
    } catch (error) {
      return next(error);
    }
  },
};

export const classLevelController = {
  list: async (req, res, next) => {
    try {
      await initializeSecondaryClassLevels(req, context(req));
      return json(res, { classLevels: await listModel(req, ClassLevel, { order: 1 }) });
    } catch (error) {
      return next(error);
    }
  },
  create: async (req, res, next) => {
    try {
      return json(
        res,
        { classLevel: await createClassLevel(req, classLevelSchema.parse(req.body), context(req)) },
        201,
      );
    } catch (error) {
      return next(error);
    }
  },
  update: async (req, res, next) => {
    try {
      return json(res, {
        classLevel: await updateGeneric(
          req,
          ClassLevel,
          req.params.id,
          patchSchemas.classLevel.parse(req.body),
          'CLASS_LEVEL_UPDATED',
          'ClassLevel',
          context(req),
        ),
      });
    } catch (error) {
      return next(error);
    }
  },
  archive: async (req, res, next) => {
    try {
      return json(res, {
        classLevel: await archiveGeneric(
          req,
          ClassLevel,
          req.params.id,
          'CLASS_LEVEL_ARCHIVED',
          'ClassLevel',
          context(req),
        ),
      });
    } catch (error) {
      return next(error);
    }
  },
};

function simpleController({
  key,
  model,
  schema,
  patchSchema,
  createAction,
  updateAction,
  archiveAction,
  entityType,
  sort,
}) {
  return {
    list: async (req, res, next) => {
      try {
        return json(res, { [key]: await listModel(req, model, sort) });
      } catch (error) {
        return next(error);
      }
    },
    create: async (req, res, next) => {
      try {
        return json(
          res,
          {
            [entityType[0].toLowerCase() + entityType.slice(1)]: await createGeneric(
              req,
              model,
              schema.parse(req.body),
              createAction,
              entityType,
              context(req),
            ),
          },
          201,
        );
      } catch (error) {
        return next(error);
      }
    },
    get: async (req, res, next) => {
      try {
        return json(res, {
          [entityType[0].toLowerCase() + entityType.slice(1)]: await getRecord(
            req,
            model,
            req.params.id,
          ),
        });
      } catch (error) {
        return next(error);
      }
    },
    update: async (req, res, next) => {
      try {
        return json(res, {
          [entityType[0].toLowerCase() + entityType.slice(1)]: await updateGeneric(
            req,
            model,
            req.params.id,
            patchSchema.parse(req.body),
            updateAction,
            entityType,
            context(req),
          ),
        });
      } catch (error) {
        return next(error);
      }
    },
    archive: async (req, res, next) => {
      try {
        return json(res, {
          [entityType[0].toLowerCase() + entityType.slice(1)]: await archiveGeneric(
            req,
            model,
            req.params.id,
            archiveAction,
            entityType,
            context(req),
          ),
        });
      } catch (error) {
        return next(error);
      }
    },
  };
}

export const streamController = simpleController({
  key: 'streams',
  model: Stream,
  schema: streamSchema,
  patchSchema: patchSchemas.stream,
  createAction: 'STREAM_CREATED',
  updateAction: 'STREAM_UPDATED',
  archiveAction: 'STREAM_ARCHIVED',
  entityType: 'Stream',
  sort: { classLevelId: 1, code: 1 },
});

export const subjectController = simpleController({
  key: 'subjects',
  model: Subject,
  schema: subjectSchema,
  patchSchema: patchSchemas.subject,
  createAction: 'SUBJECT_CREATED',
  updateAction: 'SUBJECT_UPDATED',
  archiveAction: 'SUBJECT_ARCHIVED',
  entityType: 'Subject',
  sort: { code: 1 },
});

export const gradingScaleController = {
  ...simpleController({
    key: 'gradingScales',
    model: GradingScale,
    schema: gradingScaleSchema,
    patchSchema: patchSchemas.gradingScale,
    createAction: 'GRADING_SCALE_CREATED',
    updateAction: 'GRADING_SCALE_UPDATED',
    archiveAction: 'GRADING_SCALE_ARCHIVED',
    entityType: 'GradingScale',
    sort: { isDefault: -1, name: 1 },
  }),
  create: async (req, res, next) => {
    try {
      return json(
        res,
        {
          gradingScale: await createGradingScale(
            req,
            gradingScaleSchema.parse(req.body),
            context(req),
          ),
        },
        201,
      );
    } catch (error) {
      return next(error);
    }
  },
  update: async (req, res, next) => {
    try {
      return json(res, {
        gradingScale: await updateGradingScale(
          req,
          req.params.id,
          patchSchemas.gradingScale.parse(req.body),
          context(req),
        ),
      });
    } catch (error) {
      return next(error);
    }
  },
  activate: async (req, res, next) => {
    try {
      return json(res, {
        gradingScale: await activateGradingScale(req, req.params.id, context(req)),
      });
    } catch (error) {
      return next(error);
    }
  },
};

export const assessmentConfigurationController = {
  ...simpleController({
    key: 'assessmentConfigurations',
    model: AssessmentConfiguration,
    schema: assessmentConfigurationSchema,
    patchSchema: patchSchemas.assessmentConfiguration,
    createAction: 'ASSESSMENT_CONFIG_CREATED',
    updateAction: 'ASSESSMENT_CONFIG_UPDATED',
    archiveAction: 'ASSESSMENT_CONFIG_ARCHIVED',
    entityType: 'AssessmentConfiguration',
    sort: { isDefault: -1, name: 1 },
  }),
  create: async (req, res, next) => {
    try {
      return json(
        res,
        {
          assessmentConfiguration: await createAssessmentConfiguration(
            req,
            assessmentConfigurationSchema.parse(req.body),
            context(req),
          ),
        },
        201,
      );
    } catch (error) {
      return next(error);
    }
  },
  update: async (req, res, next) => {
    try {
      return json(res, {
        assessmentConfiguration: await updateAssessmentConfiguration(
          req,
          req.params.id,
          patchSchemas.assessmentConfiguration.parse(req.body),
          context(req),
        ),
      });
    } catch (error) {
      return next(error);
    }
  },
  activate: async (req, res, next) => {
    try {
      const data = await updateGeneric(
        req,
        AssessmentConfiguration,
        req.params.id,
        { status: 'active', isDefault: true },
        'ASSESSMENT_CONFIG_ACTIVATED',
        'AssessmentConfiguration',
        context(req),
      );
      return json(res, { assessmentConfiguration: data });
    } catch (error) {
      return next(error);
    }
  },
};
