// Replaces the local demo data: accounts and voter roll in MongoDB, parties and two registered
// voters on the local chain.
import { copyFile, mkdir } from "node:fs/promises";
import path from "node:path";
import bcrypt from "bcryptjs";
import { Contract, JsonRpcProvider } from "ethers";
import mongoose from "mongoose";
import { connectDatabase } from "../src/config/db.js";
import { env } from "../src/config/env.js";
import { Voter } from "../src/models/voter.js";
import { VoterCard } from "../src/models/voterCard.js";
import { createElectionReader } from "../src/services/election.js";
import { cardKey, toCardRecord } from "../src/services/identity.js";
import { UPLOADS_DIR } from "../src/services/logoStorage.js";
import { signRegistration } from "../src/services/registrar.js";
import { admin, DEMO_PASSWORD, parties, spareCards, voters } from "./data.js";

const LOCAL_CHAIN_ID = 31337;
const LOCAL_HOSTS = ["127.0.0.1", "localhost", "[::1]"];

function assertLocal() {
  const { hostname, protocol } = new URL(env.MONGODB_URI);
  if (
    env.NODE_ENV !== "development" ||
    protocol !== "mongodb:" ||
    !LOCAL_HOSTS.includes(hostname)
  ) {
    throw new Error("The seed needs NODE_ENV=development and a MongoDB on this computer.");
  }
}

async function seedDatabase(walletOf) {
  await Promise.all([Voter.deleteMany(), VoterCard.deleteMany()]);
  const password = await bcrypt.hash(DEMO_PASSWORD, 12);
  await Voter.create({ ...admin, password });
  await VoterCard.create(spareCards.map(toCardRecord));

  for (const { registration, cardNumber, aadhaarNumber, account, ...person } of voters) {
    const name = `${person.firstName} ${person.lastName}`;
    const card = await VoterCard.create(toCardRecord({ cardNumber, aadhaarNumber, name }));
    await Voter.create({
      ...person,
      phone: "0000000000",
      password,
      ...(registration && { ...registration, card: card._id, wallet: walletOf(account) }),
    });
  }
}

async function seedParties(contract) {
  await mkdir(UPLOADS_DIR, { recursive: true });
  for (const { name, logo } of parties) {
    const fileName = `sample-${logo}`;
    await copyFile(path.join(import.meta.dirname, "logos", logo), path.join(UPLOADS_DIR, fileName));
    await (await contract.addParty(name, `/uploads/${fileName}`)).wait();
  }
}

async function registerVoters(contract, state, provider) {
  for (const { registration, account, cardNumber } of voters) {
    if (!registration) continue;
    const signer = await provider.getSigner(account);
    const key = cardKey(cardNumber);
    const signature = await signRegistration(state, { wallet: signer.address, cardKey: key });
    await (await contract.connect(signer).registerVoter(key, signature)).wait();
  }
}

async function seed() {
  assertLocal();
  const election = createElectionReader(env.RPC_URL);
  const { address, abi } = await election.getDeployment();
  const state = await election.getState();
  const provider = new JsonRpcProvider(env.RPC_URL);
  const { chainId } = await provider.getNetwork();
  if (chainId !== BigInt(LOCAL_CHAIN_ID)) throw new Error("The seed only runs on the local chain.");

  // The local chain signs for its own test accounts, so no private key is needed here.
  const accounts = await provider.listAccounts();
  const contract = new Contract(address, abi, accounts[0]);
  if (state.phase !== "registration" || (await contract.getParties()).length > 0) {
    throw new Error(
      "This election already has data. Run `npm run deploy` for a new one, then seed.",
    );
  }

  await connectDatabase(env.MONGODB_URI);
  await seedDatabase((account) => accounts[account].address);
  await seedParties(contract);
  await registerVoters(contract, state, provider);
  provider.destroy();

  console.log(`Demo data is ready. Every password is ${DEMO_PASSWORD}`);
  console.table(
    [{ ...admin, account: 0 }, ...voters].map(({ email, role = "voter", account }) => ({
      email,
      role,
      wallet: `Hardhat account #${account}`,
    })),
  );
}

try {
  await seed();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
