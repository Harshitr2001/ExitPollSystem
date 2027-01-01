import mongoose from "mongoose";

export async function connectDatabase(uri) {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
  // Unique indexes enforce one account per email and per voter card, so wait for them.
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
}
