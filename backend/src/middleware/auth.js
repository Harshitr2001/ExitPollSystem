import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { Voter } from "../models/voter.js";
import { HttpError } from "./errors.js";

const ALGORITHM = "HS256";

export const createToken = (voter) =>
  jwt.sign({}, env.JWT_SECRET, { subject: voter.id, expiresIn: "1d", algorithm: ALGORITHM });

export async function requireLogin(req, res, next) {
  const [scheme, token] = (req.headers.authorization ?? "").split(" ");
  let payload;
  try {
    if (scheme !== "Bearer") throw new Error("Missing token");
    payload = jwt.verify(token, env.JWT_SECRET, { algorithms: [ALGORITHM] });
  } catch {
    throw new HttpError(401, "Please log in");
  }

  req.user = await Voter.findById(payload.sub).populate("card");
  if (!req.user) throw new HttpError(401, "Please log in");
  next();
}

export const requireRole = (role) => (req, res, next) => {
  if (req.user.role !== role) throw new HttpError(403, "Your account cannot do this");
  next();
};
