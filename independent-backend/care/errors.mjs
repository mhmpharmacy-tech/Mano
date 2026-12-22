export class CareError extends Error {
  constructor(status, code) {
    super(code);
    this.status = status;
    this.code = code;
  }
}

export function requireValue(condition, status = 400, code = 'INVALID_INPUT') {
  if (!condition) throw new CareError(status, code);
}
