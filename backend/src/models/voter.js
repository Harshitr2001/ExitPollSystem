import mongoose from "mongoose";

/** A user account. Registration details are filled in once the voter card has been checked. */
const voterSchema = new mongoose.Schema(
  {
    firstName: { type: String, required: true },
    lastName: { type: String, required: true },
    phone: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    password: { type: String, required: true, select: false },
    role: { type: String, enum: ["admin", "user"], default: "user" },

    card: { type: mongoose.Schema.Types.ObjectId, ref: "VoterCard" },
    wallet: { type: String },
    birthDate: { type: Date },
    city: { type: String },
    state: { type: String },
    address: { type: String },
  },
  { timestamps: true },
);

voterSchema.index(
  { card: 1 },
  { unique: true, partialFilterExpression: { card: { $type: "objectId" } } },
);

export const Voter = mongoose.model("Voter", voterSchema);
