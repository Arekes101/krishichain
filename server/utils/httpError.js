/** An error whose message can be shown to the user. */
class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

/** Throws a 400 error that names the first missing field. */
const requireFields = (body, ...names) => {
  const missing = names.find((name) => body?.[name] === undefined || body[name] === null || body[name] === '');
  if (missing) throw new HttpError(400, `${missing} is required`);
};

const requirePositive = (value, name) => {
  const number = Number(value);
  if (!Number.isFinite(number) || number <= 0) throw new HttpError(400, `${name} must be more than 0`);
  return number;
};

module.exports = { HttpError, requireFields, requirePositive };
