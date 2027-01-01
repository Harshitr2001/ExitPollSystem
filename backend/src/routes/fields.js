import { z } from "zod";

// Fields that more than one route accepts.

export const text = (label, max) =>
  z
    .string(`Enter your ${label}`)
    .trim()
    .min(1, `Enter your ${label}`)
    .max(max, `The ${label} is too long`);

export const name = (label) => text(label, 60);

export const cardNumber = z
  .string("Enter the voter card number")
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9-]{6,20}$/, "Enter a voter card number of 6 to 20 letters and digits");

export const aadhaarNumber = z
  .string("Enter the Aadhaar number")
  .transform((value) => value.replace(/\s/g, ""))
  .pipe(z.string().regex(/^[0-9]{12}$/, "An Aadhaar number has 12 digits"));
