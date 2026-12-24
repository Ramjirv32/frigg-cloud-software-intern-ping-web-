const { z } = require('zod');

const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD'];
const INTERVALS = [1, 5, 15, 30, 60];

const objectIdString = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Must be a valid id');

function isHttpUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

const nameField = z.string().trim().min(1, 'Name is required').max(120);
const urlField = z
  .string()
  .trim()
  .min(1, 'URL is required')
  .max(2048)
  .refine(isHttpUrl, 'URL must be a valid http(s) URL');
const methodField = z.enum(METHODS);
const headersField = z
  .record(z.string().max(2048))
  .refine((headers) => Object.keys(headers).length <= 20, 'At most 20 headers are allowed');
const bodyField = z.string().max(16384);
const intervalField = z
  .number()
  .int()
  .refine((v) => INTERVALS.includes(v), 'intervalMinutes must be one of 1, 5, 15, 30, 60');
const timeoutField = z.number().int().min(1).max(60);
const expectedStatusCodesField = z
  .array(z.number().int().min(100).max(599))
  .min(1)
  .max(50);
const keywordField = z.string().trim().max(500);
const keywordMustExistField = z.boolean();
const tagsField = z.array(z.string().trim().min(1).max(50)).max(10);
const isPausedField = z.boolean();

const createMonitorSchema = z.object({
  body: z.object({
    name: nameField,
    url: urlField,
    method: methodField.default('GET'),
    headers: headersField.optional(),
    body: bodyField.optional(),
    intervalMinutes: intervalField,
    timeoutSeconds: timeoutField.default(10),
    expectedStatusCodes: expectedStatusCodesField.default([200]),
    keyword: keywordField.default(''),
    keywordMustExist: keywordMustExistField.default(true),
    tags: tagsField.default([]),
    isPaused: isPausedField.default(false),
  }),
});

// Update is partial: every field optional and NO defaults, so absent
// fields stay absent and the service only changes what was sent.
const updateMonitorSchema = z.object({
  body: z.object({
    name: nameField.optional(),
    url: urlField.optional(),
    method: methodField.optional(),
    headers: headersField.optional(),
    body: bodyField.optional(),
    intervalMinutes: intervalField.optional(),
    timeoutSeconds: timeoutField.optional(),
    expectedStatusCodes: expectedStatusCodesField.optional(),
    keyword: keywordField.optional(),
    keywordMustExist: keywordMustExistField.optional(),
    tags: tagsField.optional(),
    isPaused: isPausedField.optional(),
  }),
  params: z.object({
    id: objectIdString,
  }),
});

const monitorIdSchema = z.object({
  params: z.object({
    id: objectIdString,
  }),
});

const listMonitorsSchema = z.object({
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    search: z.string().trim().min(1).max(100).optional(),
    tag: z.string().trim().min(1).max(50).optional(),
    isPaused: z
      .enum(['true', 'false'])
      .transform((v) => v === 'true')
      .optional(),
    status: z.enum(['up', 'down', 'unknown']).optional(),
    sort: z
      .enum([
        'createdAt',
        '-createdAt',
        'updatedAt',
        '-updatedAt',
        'name',
        '-name',
        'nextRunAt',
        '-nextRunAt',
        'intervalMinutes',
        '-intervalMinutes',
      ])
      .default('-createdAt'),
  }),
});

const bulkMonitorSchema = z.object({
  body: z.object({
    ids: z.array(objectIdString).min(1, 'At least one id is required'),
  }),
});

module.exports = {
  createMonitorSchema,
  updateMonitorSchema,
  monitorIdSchema,
  listMonitorsSchema,
  bulkMonitorSchema,
};
