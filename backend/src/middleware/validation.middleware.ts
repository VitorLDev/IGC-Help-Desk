import { Request, Response, NextFunction } from 'express';
import { validationResult } from 'express-validator';

export function validate(req: Request, res: Response, next: NextFunction) {
  const errors = validationResult(req);
  if (errors.isEmpty()) {
    return next();
  }

  return res.status(400).json({
    error: 'Dados inválidos',
    details: errors.array().map(e => ({
      field: 'path' in e ? e.path : 'unknown',
      message: e.msg,
    })),
  });
}

export const handleValidationErrors = validate;