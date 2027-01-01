import { createApp } from "./src/app.js";
import { connectDatabase } from "./src/config/db.js";
import { env } from "./src/config/env.js";
import { createElectionReader } from "./src/services/election.js";

await connectDatabase(env.MONGODB_URI);

createApp({ election: createElectionReader(env.RPC_URL) }).listen(env.PORT, (error) => {
  if (error) throw error;
  console.log(`Exit Poll API: http://localhost:${env.PORT}`);
});
