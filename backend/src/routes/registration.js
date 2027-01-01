import { getAddress, isAddress } from "ethers";
import { Router } from "express";
import { z } from "zod";
import { requireLogin, requireRole } from "../middleware/auth.js";
import { HttpError } from "../middleware/errors.js";
import { cardCheckLimit } from "../middleware/rateLimits.js";
import { validate } from "../middleware/validate.js";
import { Voter } from "../models/voter.js";
import { VoterCard } from "../models/voterCard.js";
import { ageOn, cardKey, hashAadhaar } from "../services/identity.js";
import { signRegistration } from "../services/registrar.js";
import { aadhaarNumber, cardNumber, text } from "./fields.js";

const MINIMUM_AGE = 18;

const registrationSchema = z.object({
  cardNumber,
  aadhaarNumber,
  birthDate: z.iso
    .date("Enter your birth date")
    .transform((value) => new Date(value))
    .refine(
      (date) => ageOn(date) >= MINIMUM_AGE,
      `Voters must be at least ${MINIMUM_AGE} years old`,
    )
    .refine((date) => ageOn(date) <= 120, "Enter your birth date"),
  city: text("city", 80),
  state: text("state", 80),
  address: text("address", 300),
  wallet: z
    .string("Connect your wallet first")
    .refine((value) => isAddress(value), "Connect your wallet first")
    .transform((value) => getAddress(value)),
});

async function findCard({ cardNumber: number, aadhaarNumber: aadhaar }) {
  const card = await VoterCard.findOne({ cardNumber: number, aadhaarHash: hashAadhaar(aadhaar) });
  if (!card) throw new HttpError(403, "These details do not match the voter roll");
  return card;
}

/** Ties the card to this account for good. The unique index settles two simultaneous claims. */
async function linkCard(user, card, details) {
  if (user.card && !user.card._id.equals(card._id)) {
    throw new HttpError(409, "Your account is already linked to another voter card");
  }
  try {
    await Voter.updateOne({ _id: user._id }, { ...details, card: card._id });
  } catch (error) {
    if (error.code === 11000) {
      throw new HttpError(409, "This voter card is linked to another account");
    }
    throw error;
  }
}

export function registrationRoutes({ election }) {
  const router = Router();

  // Checks the voter card and signs an approval. The voter's wallet then sends it to the contract.
  router.post(
    "/voter-registration",
    requireLogin,
    requireRole("user"),
    cardCheckLimit(),
    validate(registrationSchema),
    async (req, res) => {
      const { birthDate, city, state, address, wallet } = req.body;
      const current = await election.getState();
      if (current.phase !== "registration") throw new HttpError(409, "Registration is closed");

      const wallets = [wallet, req.user.wallet].filter(Boolean);
      const statuses = await election.getVoterStatuses(wallets);
      if (statuses[0].registered) {
        throw new HttpError(409, "This wallet is already registered for the current election");
      }
      if (statuses[1]?.registered) {
        throw new HttpError(409, "You are already registered with another wallet");
      }

      const card = await findCard(req.body);
      await linkCard(req.user, card, { birthDate, city, state, address, wallet });

      const key = cardKey(card.cardNumber);
      res.status(201).json({
        cardKey: key,
        signature: await signRegistration(current, { wallet, cardKey: key }),
      });
    },
  );

  return router;
}
