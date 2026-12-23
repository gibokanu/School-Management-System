/**
 * Small repository layer over Prisma.
 *
 * Services work with documents (`_id`, `save()`, `toJSON()`) and the handful of
 * query operators listed in `scalarCondition`. Anything outside that set throws
 * instead of being ignored, so an unsupported filter can never widen a query.
 *
 * Column types and nullability come from the Prisma schema. Model files only
 * declare what the schema cannot: trimming, enums, JSON shapes, references and
 * hidden fields.
 */
import { Prisma } from '@prisma/client';

import { newId } from './object-id.js';
import { prisma } from './prisma.js';

const MATCH_NOTHING = { id: { in: [] } };
const registry = new Map();

export class ModelValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ModelValidationError';
  }
}

function isPlainObject(value) {
  if (!value || typeof value !== 'object') return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function toJsonValue(value) {
  return value === undefined ? undefined : JSON.parse(JSON.stringify(value));
}

function cloneValue(value) {
  if (value instanceof Document) return value.toJSON();
  if (Array.isArray(value)) return value.map(cloneValue);
  if (value instanceof Date) return new Date(value);
  if (isPlainObject(value)) {
    return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, cloneValue(entry)]));
  }
  return value;
}

function castString(rule, value, path) {
  // A populated reference is stored as its id.
  const raw = typeof value === 'object' && value._id ? value._id : value;
  if (typeof raw === 'object') throw new ModelValidationError(`${path} must be a string.`);
  let text = String(raw);
  if (rule.trim) text = text.trim();
  if (rule.uppercase) text = text.toUpperCase();
  if (rule.lowercase) text = text.toLowerCase();
  if (rule.required && !text) throw new ModelValidationError(`${path} is required.`);
  if (rule.maxlength && text.length > rule.maxlength)
    throw new ModelValidationError(`${path} is too long.`);
  return text;
}

function castNumber(rule, value, path) {
  let number = Number(value);
  if (value === '' || !Number.isFinite(number))
    throw new ModelValidationError(`${path} must be a number.`);
  if (rule.type === 'Int' && !Number.isInteger(number))
    throw new ModelValidationError(`${path} must be a whole number.`);
  // Money columns are DECIMAL(14,2); round here so documents match the database.
  if (rule.type === 'Decimal') number = Math.round((number + Number.EPSILON) * 100) / 100;
  if (rule.min !== undefined && number < rule.min)
    throw new ModelValidationError(`${path} must be at least ${rule.min}.`);
  return number;
}

function castPresent(rule, value, path) {
  switch (rule.type) {
    case 'String':
      return castString(rule, value, path);
    case 'Int':
    case 'Float':
    case 'Decimal':
      return castNumber(rule, value, path);
    case 'Boolean':
      if (typeof value !== 'boolean')
        throw new ModelValidationError(`${path} must be true or false.`);
      return value;
    case 'DateTime': {
      const date = new Date(value);
      if (Number.isNaN(date.getTime()))
        throw new ModelValidationError(`${path} must be a valid date.`);
      return date;
    }
    case 'List':
      if (!Array.isArray(value)) throw new ModelValidationError(`${path} must be a list.`);
      return value.map((item, index) => castValue(rule.of, item, `${path}.${index}`));
    case 'Object': {
      if (typeof value !== 'object' || Array.isArray(value))
        throw new ModelValidationError(`${path} must be an object.`);
      const result = {};
      for (const [key, childRule] of Object.entries(rule.shape)) {
        const child = castValue(childRule, value[key], `${path}.${key}`);
        if (child !== undefined) result[key] = child;
      }
      return result;
    }
    case 'Json':
      return toJsonValue(value);
    default:
      throw new Error(`Unsupported field type ${rule.type} at ${path}.`);
  }
}

function castValue(rule, input, path) {
  let value = input;
  if (value === undefined && rule.default !== undefined) {
    value = typeof rule.default === 'function' ? rule.default() : rule.default;
  }
  if (value === undefined || value === null) {
    if (rule.required) throw new ModelValidationError(`${path} is required.`);
    return value;
  }
  const cast = castPresent(rule, value, path);
  if (rule.enum && !rule.enum.includes(cast))
    throw new ModelValidationError(`${path} has an unsupported value.`);
  return cast;
}

/** Drops constraints so that existing rows are always readable. */
function lenient(rule) {
  return {
    ...rule,
    required: false,
    enum: undefined,
    min: undefined,
    maxlength: undefined,
    ...(rule.of ? { of: lenient(rule.of) } : {}),
    ...(rule.shape
      ? {
          shape: Object.fromEntries(
            Object.entries(rule.shape).map(([key, child]) => [key, lenient(child)]),
          ),
        }
      : {}),
  };
}

function columnValue(field, value) {
  if (value === undefined) return undefined;
  if (field.column === 'Json') return value === null ? Prisma.DbNull : toJsonValue(value);
  return value;
}

function fingerprint(value) {
  return JSON.stringify(value === undefined || value === null ? null : toJsonValue(value));
}

export class Document {
  constructor(model, values, loaded) {
    Object.defineProperty(this, '$state', {
      value: { model, loaded: new Set(loaded), saved: new Map() },
      enumerable: false,
    });
    Object.assign(this, values);
    this.$remember();
  }

  get id() {
    return this._id?.toString();
  }

  $remember() {
    const { model, loaded, saved } = this.$state;
    for (const name of loaded) {
      const field = model.fields.get(name);
      saved.set(name, fingerprint(model.plainReference(field, this[name])));
    }
  }

  /** Shows a dangling reference as null without clearing it on the next save. */
  $missingReference(name) {
    this[name] = null;
    this.$state.saved.set(name, fingerprint(null));
  }

  set(key, value) {
    this[key] = value;
    return this;
  }

  toJSON() {
    const { model } = this.$state;
    const json = { _id: this._id };
    for (const field of model.fields.values()) {
      if (field.hidden || this[field.name] === undefined) continue;
      json[field.name] = cloneValue(this[field.name]);
    }
    return json;
  }

  /** Validates the document and writes only the columns that changed. */
  async save() {
    const { model, loaded, saved } = this.$state;
    model.beforeValidate?.(this);
    const data = {};
    const populated = new Map();
    for (const field of model.fields.values()) {
      if (field.managed) continue;
      const current = this[field.name];
      if (!loaded.has(field.name) && current === undefined) continue;
      const reference = model.plainReference(field, current);
      const value = castValue(field, reference ?? null, `${model.name}.${field.name}`);
      if (reference !== current) populated.set(field.name, current);
      this[field.name] = value ?? undefined;
      if (saved.get(field.name) !== fingerprint(value))
        data[field.name] = columnValue(field, value);
    }
    if (Object.keys(data).length) {
      const row = await model.delegate.update({
        where: { id: this._id },
        data,
        select: { id: true, ...(model.fields.has('updatedAt') ? { updatedAt: true } : {}) },
      });
      if (row.updatedAt) this.updatedAt = row.updatedAt;
      for (const name of Object.keys(data)) loaded.add(name);
      this.$remember();
    }
    for (const [name, value] of populated) this[name] = value;
    return this;
  }
}

class Query {
  constructor(model, filter, single) {
    this.model = model;
    this.filter = filter;
    this.single = single;
    this.revealed = new Set();
    this.populated = [];
  }

  sort(order) {
    this.order = order;
    return this;
  }

  skip(count) {
    this.offset = count;
    return this;
  }

  limit(count) {
    this.count = count;
    return this;
  }

  /** Only `+field` is supported: it reveals a field that is hidden by default. */
  select(selection) {
    for (const name of selection.split(/\s+/).filter(Boolean)) {
      if (!name.startsWith('+') || !this.model.fields.has(name.slice(1)))
        throw new Error(`Unsupported selection "${name}" on ${this.model.name}.`);
      this.revealed.add(name.slice(1));
    }
    return this;
  }

  populate(path, fields) {
    this.populated.push({ path, fields });
    return this;
  }

  lean() {
    this.plain = true;
    return this;
  }

  async exec() {
    const { model } = this;
    const omit = Object.fromEntries(
      [...model.fields.values()]
        .filter((field) => field.hidden && !this.revealed.has(field.name))
        .map((field) => [field.name, true]),
    );
    const args = {
      where: model.where(this.filter),
      orderBy: model.orderBy(this.order),
      ...(Object.keys(omit).length ? { omit } : {}),
      ...(this.offset ? { skip: this.offset } : {}),
    };
    let documents;
    if (this.single) {
      const row = await model.delegate.findFirst(args);
      documents = row ? [model.hydrate(row)] : [];
    } else {
      const rows = await model.delegate.findMany({
        ...args,
        ...(this.count === undefined ? {} : { take: this.count }),
      });
      documents = rows.map((row) => model.hydrate(row));
    }
    for (const { path, fields } of this.populated)
      await model.populateDocuments(documents, path, fields);
    const results = this.plain ? documents.map((document) => document.toJSON()) : documents;
    return this.single ? (results[0] ?? null) : results;
  }

  then(resolve, reject) {
    return this.exec().then(resolve, reject);
  }

  catch(reject) {
    return this.exec().catch(reject);
  }
}

function assertSetOnly(update, allowed) {
  const operators = Object.keys(update).filter((key) => key.startsWith('$'));
  const unsupported = operators.filter((key) => !allowed.includes(key));
  if (unsupported.length || !operators.length)
    throw new Error(`Unsupported update: ${unsupported.join(', ') || 'no operator given'}.`);
}

class Model {
  constructor(name, { collection, fields = {}, beforeValidate }) {
    const definition = Prisma.dmmf.datamodel.models.find((model) => model.name === name);
    if (!definition) throw new Error(`${name} is not defined in the Prisma schema.`);
    this.name = name;
    this.collectionName = collection;
    this.beforeValidate = beforeValidate;
    this.fields = new Map();
    for (const column of definition.fields) {
      if (column.name === 'id') continue;
      const rule = fields[column.name] ?? {};
      const scalar = {
        ...rule,
        type: rule.type ?? column.type,
        required: column.isRequired && !column.isList && !column.hasDefaultValue,
      };
      const field = column.isList
        ? { type: 'List', of: { ...scalar, required: true }, default: () => [], ref: rule.ref }
        : scalar;
      this.fields.set(column.name, {
        ...field,
        name: column.name,
        column: column.type,
        isList: column.isList,
        nullable: !column.isRequired,
        hasDatabaseDefault: column.hasDefaultValue,
        managed: column.name === 'createdAt' || column.name === 'updatedAt',
      });
      const stored = this.fields.get(column.name);
      if (stored.managed) stored.required = false;
      stored.readRule = lenient(field);
    }
    const unknown = Object.keys(fields).filter((key) => !this.fields.has(key));
    if (unknown.length) throw new Error(`${name} has no columns named ${unknown.join(', ')}.`);
    registry.set(name, this);
  }

  get delegate() {
    return prisma[this.name[0].toLowerCase() + this.name.slice(1)];
  }

  // ---- mapping between rows and documents ----

  plainReference(field, value) {
    if (!field.ref || value === undefined || value === null) return value;
    if (Array.isArray(value)) {
      return value.some((item) => item?._id) ? value.map((item) => item?._id ?? item) : value;
    }
    return value._id ?? value;
  }

  hydrate(row) {
    const values = { _id: row.id };
    const loaded = [];
    for (const [name, raw] of Object.entries(row)) {
      const field = this.fields.get(name);
      if (!field) continue;
      loaded.push(name);
      const value = castValue(field.readRule, raw ?? undefined, `${this.name}.${name}`);
      if (value !== undefined) values[name] = value;
    }
    return new Document(this, values, loaded);
  }

  /** Validates new values and converts them to a row for insertion. */
  toRow(input) {
    const values = { ...input };
    this.beforeValidate?.(values);
    const row = { id: values._id ? String(values._id) : newId() };
    for (const field of this.fields.values()) {
      let value = this.plainReference(field, values[field.name]);
      if (value === null && !field.nullable) value = undefined;
      row[field.name] = columnValue(field, castValue(field, value, `${this.name}.${field.name}`));
    }
    return row;
  }

  // ---- filters ----

  filterValue(field, value) {
    const rule = field.isList ? field.of : field;
    return castPresent({ ...lenient(rule), default: undefined }, value, `${this.name} filter`);
  }

  isNull(field, negate = false) {
    if (field.nullable) return negate ? { NOT: { [field.key]: null } } : { [field.key]: null };
    return negate ? {} : MATCH_NOTHING;
  }

  scalarCondition(field, condition) {
    const { key } = field;
    if (condition === undefined || condition === null) return this.isNull(field);
    const isOperator =
      isPlainObject(condition) &&
      Object.keys(condition).length > 0 &&
      Object.keys(condition).every((name) => name.startsWith('$'));
    if (!isOperator) {
      const value = this.filterValue(field, condition);
      return { [key]: field.isList ? { has: value } : value };
    }
    if (field.isList) throw new Error(`Operators are not supported on list ${this.name}.${key}.`);
    const parts = Object.entries(condition).map(([operator, operand]) => {
      const list = () => operand.map((item) => this.filterValue(field, item));
      switch (operator) {
        case '$in':
          return { [key]: { in: list() } };
        // SQL drops NULL rows from negative comparisons; these filters keep them.
        case '$nin':
          return field.nullable
            ? { OR: [{ [key]: { notIn: list() } }, { [key]: null }] }
            : { [key]: { notIn: list() } };
        case '$ne': {
          if (operand === undefined || operand === null) return this.isNull(field, true);
          const not = { [key]: { not: this.filterValue(field, operand) } };
          return field.nullable ? { OR: [not, { [key]: null }] } : not;
        }
        case '$gt':
        case '$gte':
        case '$lt':
        case '$lte':
          return { [key]: { [operator.slice(1)]: this.filterValue(field, operand) } };
        case '$exists':
          return this.isNull(field, operand);
        case '$contains':
          return {
            [key]: {
              contains: String(operand).replace(/[\\%_]/g, '\\$&'),
              mode: 'insensitive',
            },
          };
        default:
          throw new Error(`Unsupported filter operator ${operator} on ${this.name}.${key}.`);
      }
    });
    return { AND: parts };
  }

  where(filter = {}) {
    const conditions = Object.entries(filter).map(([name, condition]) => {
      if (name === '$or') return { OR: condition.map((branch) => this.where(branch)) };
      if (name.startsWith('$')) throw new Error(`Unsupported filter operator ${name}.`);
      if (name === '_id')
        return this.scalarCondition({ key: 'id', type: 'String', nullable: false }, condition);
      const field = this.fields.get(name);
      // Shared filters may name a column this model lacks; no row can match it.
      if (!field) return MATCH_NOTHING;
      if (field.column === 'Json')
        throw new Error(`Filtering on JSON column ${this.name}.${name} is not supported.`);
      return this.scalarCondition({ ...field, key: name }, condition);
    });
    return conditions.length ? { AND: conditions } : {};
  }

  orderBy(order = {}) {
    const keys = Object.entries(order).map(([name, direction]) => {
      const field = this.fields.get(name);
      if (!field) throw new Error(`Cannot sort ${this.name} by unknown column ${name}.`);
      const sort = direction === -1 ? 'desc' : 'asc';
      // Missing values sort lowest.
      return {
        [name]: field.nullable ? { sort, nulls: sort === 'asc' ? 'first' : 'last' } : sort,
      };
    });
    return [...keys, { id: 'asc' }];
  }

  // ---- reads ----

  find(filter = {}) {
    return new Query(this, filter, false);
  }

  findOne(filter = {}) {
    return new Query(this, filter, true);
  }

  findById(id) {
    return this.findOne({ _id: id });
  }

  countDocuments(filter = {}) {
    return this.delegate.count({ where: this.where(filter) });
  }

  /** Totals numeric columns in the database, returning plain numbers. */
  async sum(filter, names) {
    const result = await this.delegate.aggregate({
      where: this.where(filter),
      _sum: Object.fromEntries(names.map((name) => [name, true])),
    });
    return Object.fromEntries(names.map((name) => [name, Number(result._sum[name] ?? 0)]));
  }

  async populateDocuments(documents, path, selection) {
    const field = this.fields.get(path);
    const target = registry.get(field?.ref);
    if (!target) throw new Error(`Cannot populate ${this.name}.${path}.`);
    const ids = [...new Set(documents.flatMap((document) => document[path] ?? []))];
    if (!ids.length) return;
    const names = selection?.split(/\s+/).filter(Boolean);
    const hidden = [...target.fields.values()].filter((item) => item.hidden);
    const rows = await target.delegate.findMany({
      where: { id: { in: ids } },
      ...(names
        ? { select: { id: true, ...Object.fromEntries(names.map((name) => [name, true])) } }
        : hidden.length
          ? { omit: Object.fromEntries(hidden.map((item) => [item.name, true])) }
          : {}),
    });
    const byId = new Map(rows.map((row) => [row.id, target.hydrate(row)]));
    for (const document of documents) {
      const value = document[path];
      if (Array.isArray(value)) document[path] = value.map((id) => byId.get(id)).filter(Boolean);
      else if (value !== undefined && byId.has(value)) document[path] = byId.get(value);
      else if (value !== undefined) document.$missingReference(path);
    }
  }

  // ---- writes ----

  async create(input) {
    return this.hydrate(await this.delegate.create({ data: this.toRow(input) }));
  }

  async insertMany(inputs) {
    const rows = await this.delegate.createManyAndReturn({
      data: inputs.map((input) => this.toRow(input)),
    });
    return rows.map((row) => this.hydrate(row));
  }

  updateData(values) {
    const data = {};
    for (const [name, value] of Object.entries(values)) {
      const field = this.fields.get(name);
      if (!field) throw new Error(`Cannot update unknown column ${this.name}.${name}.`);
      data[name] = columnValue(
        field,
        castValue(field, this.plainReference(field, value) ?? null, `${this.name}.${name}`),
      );
    }
    return data;
  }

  async updateMany(filter, update) {
    assertSetOnly(update, ['$set']);
    const { count } = await this.delegate.updateMany({
      where: this.where(filter),
      data: this.updateData(update.$set),
    });
    return { matchedCount: count, modifiedCount: count };
  }

  async updateOne(filter, update) {
    const target = await this.delegate.findFirst({
      where: this.where(filter),
      orderBy: { id: 'asc' },
      select: { id: true },
    });
    return target
      ? this.updateMany({ _id: target.id }, update)
      : { matchedCount: 0, modifiedCount: 0 };
  }

  /** Updates the matching record, or creates it when `upsert` is set. */
  async findOneAndUpdate(filter, update, { upsert = false } = {}) {
    assertSetOnly(update, ['$set', '$setOnInsert']);
    const applyUpdate = async () => {
      const existing = await this.findOne(filter);
      if (!existing) return null;
      const data = this.updateData(update.$set ?? {});
      if (!Object.keys(data).length) return existing;
      return this.hydrate(await this.delegate.update({ where: { id: existing._id }, data }));
    };
    const updated = await applyUpdate();
    if (updated || !upsert) return updated;
    try {
      return await this.create({ ...filter, ...update.$setOnInsert, ...update.$set });
    } catch (error) {
      // Another request inserted the same record first.
      if (error.code !== 'P2002') throw error;
      const raced = await applyUpdate();
      if (!raced) throw error;
      return raced;
    }
  }

  async deleteMany(filter = {}) {
    const { count } = await this.delegate.deleteMany({ where: this.where(filter) });
    return { deletedCount: count };
  }

  async deleteOne(filter) {
    const target = await this.findOne(filter);
    return target ? this.deleteMany({ _id: target._id }) : { deletedCount: 0 };
  }

  // ---- backup and restore ----

  /** Every stored value, including hidden fields. */
  async exportRows() {
    const rows = await this.delegate.findMany({ orderBy: { id: 'asc' } });
    return rows.map(({ id, ...values }) => ({ _id: id, ...values }));
  }

  /** Prisma operations that replace the whole table; run them in a transaction. */
  replaceAllOperations(rows) {
    return [
      this.delegate.deleteMany(),
      ...(rows.length
        ? [this.delegate.createMany({ data: rows.map((row) => this.toRow(row)) })]
        : []),
    ];
  }
}

export function defineModel(name, options) {
  return new Model(name, options);
}

export function getModel(name) {
  const model = registry.get(name);
  if (!model) throw new Error(`Model ${name} is not registered.`);
  return model;
}

// ---- helpers for model definitions ----

export const trimmed = Object.freeze({ trim: true });
export const upperCode = Object.freeze({ trim: true, uppercase: true });
export const lowerText = Object.freeze({ trim: true, lowercase: true });
export const oneOf = (values, extra = {}) => ({ enum: values, ...extra });
export const ref = (model) => ({ ref: model });

export const json = Object.freeze({
  text: (extra = {}) => ({ type: 'String', trim: true, ...extra }),
  id: (extra = {}) => ({ type: 'String', ...extra }),
  number: (extra = {}) => ({ type: 'Float', ...extra }),
  bool: (extra = {}) => ({ type: 'Boolean', ...extra }),
  date: (extra = {}) => ({ type: 'DateTime', ...extra }),
  any: (extra = {}) => ({ type: 'Json', ...extra }),
  list: (of, extra = {}) => ({ type: 'List', of, ...extra }),
  object: (shape, extra = {}) => ({ type: 'Object', shape, ...extra }),
});
