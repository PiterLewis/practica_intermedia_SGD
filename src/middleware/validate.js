import { AppError } from '../utils/AppError.js';

/**
 * Middleware factory — validates req.body (or req.query for GET) with a Zod schema.
 * After validation, req.body / req.query / req.params are replaced with the parsed
 * (and transformed) values so controllers always receive clean data.
 *
 * @param {import('zod').ZodSchema} schema
 * @param {'body'|'query'|'params'} [target='body']
 */
export const validate = (schema, target = 'body') => (req, _res, next) => {
  const result = schema.safeParse(req[target]);
  if (!result.success) {
    const details = result.error.errors.map((e) => ({
      field: e.path.join('.'),
      message: e.message,
    }));
    return next(AppError.badRequest('Datos de entrada no válidos', 'VALIDATION_ERROR', details));
  }
  req[target] = result.data;
  next();
};
