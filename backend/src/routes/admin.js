import { Router } from "express";
import { z } from "zod";
import { requireLogin, requireRole } from "../middleware/auth.js";
import { HttpError } from "../middleware/errors.js";
import { imageUpload } from "../middleware/upload.js";
import { validate } from "../middleware/validate.js";
import { Voter } from "../models/voter.js";
import { VoterCard } from "../models/voterCard.js";
import { ageOn, toCardRecord } from "../services/identity.js";
import { saveLogo } from "../services/logoStorage.js";
import { aadhaarNumber, cardNumber, name } from "./fields.js";

const cardSchema = z.object({ cardNumber, aadhaarNumber, name: name("name on the card") });

const toCard = ({ id, cardNumber: number, name: holder, aadhaarLast4 }) => ({
  id,
  cardNumber: number,
  name: holder,
  aadhaarLast4,
});

const toVoterRow = (voter, { registered, voted }) => ({
  id: voter.id,
  name: `${voter.firstName} ${voter.lastName}`,
  email: voter.email,
  age: ageOn(voter.birthDate),
  city: voter.city,
  state: voter.state,
  cardNumber: voter.card.cardNumber,
  aadhaarLast4: voter.card.aadhaarLast4,
  wallet: voter.wallet,
  registered,
  voted,
});

export function adminRoutes({ election }) {
  const router = Router();
  router.use(requireLogin, requireRole("admin"));

  router.get("/voters", async (req, res) => {
    const voters = await Voter.find({ card: { $exists: true } })
      .populate("card")
      .sort({ firstName: 1, lastName: 1 });
    const statuses = await election.getVoterStatuses(voters.map(({ wallet }) => wallet));
    res.json({ voters: voters.map((voter, index) => toVoterRow(voter, statuses[index])) });
  });

  router.get("/voter-cards", async (req, res) => {
    const cards = await VoterCard.find().sort({ cardNumber: 1 });
    res.json({ cards: cards.map(toCard) });
  });

  router.post("/voter-cards", validate(cardSchema), async (req, res) => {
    const record = toCardRecord(req.body);
    const duplicate = {
      $or: [{ cardNumber: record.cardNumber }, { aadhaarHash: record.aadhaarHash }],
    };
    if (await VoterCard.exists(duplicate)) {
      throw new HttpError(409, "This voter card or Aadhaar number is already on the roll");
    }
    res.status(201).json({ card: toCard(await VoterCard.create(record)) });
  });

  // The party itself is added on the blockchain by the admin wallet, with the address returned here.
  router.post("/party-logos", imageUpload("logo"), async (req, res) => {
    const { phase } = await election.getState();
    if (phase !== "registration")
      throw new HttpError(409, "Parties can only be added in registration");
    res.status(201).json({ logo: await saveLogo(req.file) });
  });

  return router;
}
