import { createHmac } from "node:crypto";
import { env } from "../config/env.js";

const keyedHash = (purpose, value) =>
  createHmac("sha256", env.ID_HASH_SECRET).update(`${purpose}:${value}`).digest("hex");

/** ID numbers are short enough to guess, so a plain hash would not hide them. These are keyed. */
export const hashAadhaar = (aadhaarNumber) => keyedHash("aadhaar", aadhaarNumber);

/** Stands for a voter card on the blockchain without revealing its number. */
export const cardKey = (cardNumber) => `0x${keyedHash("card", cardNumber)}`;

export const toCardRecord = ({ cardNumber, aadhaarNumber, name }) => ({
  cardNumber,
  name,
  aadhaarHash: hashAadhaar(aadhaarNumber),
  aadhaarLast4: aadhaarNumber.slice(-4),
});

export function ageOn(birthDate, today = new Date()) {
  const years = today.getUTCFullYear() - birthDate.getUTCFullYear();
  const birthday = new Date(birthDate);
  birthday.setUTCFullYear(today.getUTCFullYear());
  return birthday > today ? years - 1 : years;
}
