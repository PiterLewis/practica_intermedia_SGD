import { config } from '../config/index.js';
import { AppError } from '../utils/AppError.js';

// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, _req, res, _next) => {
  // Mongoose duplicate key
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern ?? {})[0] ?? 'campo';
    err = AppError.conflict(`Ya existe un registro con ese ${field}`, 'DUPLICATE_KEY');
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const details = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    err = AppError.badRequest('Error de validación de Mongoose', 'VALIDATION_ERROR', details);
  }

  // Multer errors
  if (err.code === 'LIMIT_FILE_SIZE') {
    err = AppError.badRequest('El archivo supera el tamaño máximo de 5 MB', 'FILE_TOO_LARGE');
  }

  const statusCode = err.statusCode ?? 500;
  const code = err.code ?? 'INTERNAL_ERROR';
  const message = err.isOperational ? err.message : 'Error interno del servidor';

  const body = { error: true, message, code };
  if (err.details) body.details = err.details;

  if (config.nodeEnv !== 'production' && !err.isOperational) {
    body.stack = err.stack;
  }

  res.status(statusCode).json(body);
};
