import bcrypt from "bcryptjs";
import { Router } from "express";
import { z } from "zod";
import { createToken, requireLogin } from "../middleware/auth.js";
import { HttpError } from "../middleware/errors.js";
import { loginLimit } from "../middleware/rateLimits.js";
import { validate } from "../middleware/validate.js";
import { Voter } from "../models/voter.js";
import { name } from "./fields.js";

const SALT_ROUNDS = 12;
// Compared when the email is unknown, so both failures take the same time.
const UNUSED_HASH = bcrypt.hashSync("no account has this password", SALT_ROUNDS);

const email = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address"));

const signupSchema = z.object({
  firstName: name("first name"),
  lastName: name("last name"),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9]{10,15}$/, "Enter a phone number of 10 to 15 digits"),
  email,
  password: z
    .string()
    .min(8, "Use a password of at least 8 characters")
    .refine((value) => Buffer.byteLength(value) <= 72, "Use a password of at most 72 characters"),
});

const loginSchema = z.object({
  email,
  password: z.string("Enter your password").min(1, "Enter your password").max(200),
});

const toAccount = (voter) => ({
  id: voter.id,
  firstName: voter.firstName,
  lastName: voter.lastName,
  email: voter.email,
  role: voter.role,
  cardNumber: voter.card?.cardNumber ?? null,
  wallet: voter.wallet ?? null,
});

export function accountRoutes() {
  const router = Router();

  router.post("/register", validate(signupSchema), async (req, res) => {
    const { password, ...details } = req.body;
    if (await Voter.exists({ email: details.email })) {
      throw new HttpError(409, "An account with this email already exists");
    }
    await Voter.create({ ...details, password: await bcrypt.hash(password, SALT_ROUNDS) });
    res.status(201).json({ message: "Account created" });
  });

  router.post("/login", loginLimit(), validate(loginSchema), async (req, res) => {
    const voter = await Voter.findOne({ email: req.body.email })
      .select("+password")
      .populate("card");
    const matches = await bcrypt.compare(req.body.password, voter?.password ?? UNUSED_HASH);
    if (!voter || !matches) throw new HttpError(401, "Wrong email or password");
    res.json({ token: createToken(voter), user: toAccount(voter) });
  });

  router.get("/me", requireLogin, (req, res) => {
    res.json({ user: toAccount(req.user) });
  });

  return router;
}
