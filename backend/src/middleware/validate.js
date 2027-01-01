import { HttpError } from "./errors.js";

/** Replaces req.body with the parsed values, or answers 400 with the first problem. */
export const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body ?? {});
  if (!result.success) throw new HttpError(400, result.error.issues[0].message);
  req.body = result.data;
  next();
};
