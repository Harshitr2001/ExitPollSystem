import mongoose from "mongoose";

/** One entry of the voter roll. The Aadhaar number itself is never stored. */
const voterCardSchema = new mongoose.Schema(
  {
    cardNumber: { type: String, required: true, unique: true },
    aadhaarHash: { type: String, required: true, unique: true, select: false },
    aadhaarLast4: { type: String, required: true },
    name: { type: String, required: true },
  },
  { timestamps: true },
);

export const VoterCard = mongoose.model("VoterCard", voterCardSchema);
