import "./setup.js";
import assert from "node:assert/strict";
import { rm } from "node:fs/promises";
import path from "node:path";
import { after, before, beforeEach, describe, it } from "node:test";
import { verifyTypedData, Wallet } from "ethers";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import request from "supertest";
import { createApp } from "../src/app.js";
import { connectDatabase } from "../src/config/db.js";
import { Voter } from "../src/models/voter.js";
import { VoterCard } from "../src/models/voterCard.js";
import { toCardRecord } from "../src/services/identity.js";
import { UPLOADS_DIR } from "../src/services/logoStorage.js";

const PASSWORD = "correct-horse";
const ASHA_WALLET = Wallet.createRandom().address;
const OTHER_WALLET = Wallet.createRandom().address;
const PNG = Buffer.from("89504e470d0a1a0a0000000d49484452", "hex");

// Stands in for the blockchain. The contract's own rules are tested with Hardhat.
const chain = { phase: "registration", registered: new Set() };
const election = {
  getDeployment: async () => ({ address: OTHER_WALLET, chainId: 31337, abi: [] }),
  getState: async () => ({
    address: OTHER_WALLET,
    chainId: 31337,
    phase: chain.phase,
    electionId: 3,
  }),
  getVoterStatuses: async (wallets) =>
    wallets.map((wallet) => ({ registered: chain.registered.has(wallet), voted: false })),
};

let app;

const person = (email) => ({
  firstName: "Asha",
  lastName: "Verma",
  phone: "0000000000",
  email,
  password: PASSWORD,
});

const details = (overrides) => ({
  cardNumber: "SAMPLE-0001",
  aadhaarNumber: "0000 0000 0001",
  birthDate: "1995-05-05",
  city: "Pune",
  state: "Maharashtra",
  address: "1 Sample Street",
  wallet: ASHA_WALLET,
  ...overrides,
});

async function signUp(email, role = "user") {
  await request(app).post("/api/register").send(person(email)).expect(201);
  if (role !== "user") await Voter.updateOne({ email }, { role });
  const { body } = await request(app).post("/api/login").send({ email, password: PASSWORD });
  return { Authorization: `Bearer ${body.token}` };
}

const register = (auth, overrides) =>
  request(app).post("/api/voter-registration").set(auth).send(details(overrides));

before(async () => {
  await connectDatabase(process.env.MONGODB_URI);
});

beforeEach(async () => {
  app = createApp({ election });
  chain.phase = "registration";
  chain.registered.clear();
  await Promise.all([Voter.deleteMany(), VoterCard.deleteMany()]);
  await VoterCard.create([
    toCardRecord({ cardNumber: "SAMPLE-0001", aadhaarNumber: "000000000001", name: "Asha Verma" }),
    toCardRecord({ cardNumber: "SAMPLE-0002", aadhaarNumber: "000000000002", name: "Rohan Mehta" }),
  ]);
});

after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

describe("accounts", () => {
  it("ignores a role sent at sign-up and never returns the password", async () => {
    await request(app)
      .post("/api/register")
      .send({ ...person("asha@example.com"), role: "admin" })
      .expect(201);
    const { body } = await request(app)
      .post("/api/login")
      .send({ email: "asha@example.com", password: PASSWORD })
      .expect(200);
    assert.equal(body.user.role, "user");
    assert.equal(JSON.stringify(body).includes("password"), false);
  });

  it("gives the same answer for a wrong password and an unknown email", async () => {
    await signUp("asha@example.com");
    const answers = await Promise.all(
      ["asha@example.com", "nobody@example.com"].map((email) =>
        request(app).post("/api/login").send({ email, password: "wrong-password" }),
      ),
    );
    assert.deepEqual(
      answers.map(({ status }) => status),
      [401, 401],
    );
    assert.deepEqual(answers[0].body, answers[1].body);
  });

  it("issues tokens that expire, and rejects forged ones and query objects", async () => {
    const auth = await signUp("asha@example.com");
    const { exp, iat, sub } = jwt.decode(auth.Authorization.split(" ")[1]);
    assert.equal(exp - iat, 24 * 60 * 60);

    const forged = jwt.sign({}, "another-secret", { subject: sub });
    await request(app).get("/api/me").set("Authorization", `Bearer ${forged}`).expect(401);
    await request(app).get("/api/me").expect(401);
    await request(app)
      .post("/api/login")
      .send({ email: { $ne: null }, password: { $ne: null } })
      .expect(400);
  });
});

describe("admin routes", () => {
  it("turns away visitors and voters", async () => {
    const auth = await signUp("asha@example.com");
    for (const [method, url] of [
      ["get", "/api/admin/voters"],
      ["get", "/api/admin/voter-cards"],
      ["post", "/api/admin/voter-cards"],
      ["post", "/api/admin/party-logos"],
    ]) {
      await request(app)[method](url).expect(401);
      await request(app)[method](url).set(auth).expect(403);
    }
  });

  it("adds a card once and shows only the last four Aadhaar digits", async () => {
    const auth = await signUp("admin@example.com", "admin");
    const card = { cardNumber: "sample-0009", aadhaarNumber: "000000000009", name: "Leela Das" };
    await request(app).post("/api/admin/voter-cards").set(auth).send(card).expect(201);
    await request(app)
      .post("/api/admin/voter-cards")
      .set(auth)
      .send({ ...card, cardNumber: "SAMPLE-0010" })
      .expect(409);

    const { text } = await request(app).get("/api/admin/voter-cards").set(auth).expect(200);
    assert.equal(text.includes("SAMPLE-0009"), true);
    assert.equal(text.includes("000000000009"), false);
    assert.equal(text.includes("aadhaarHash"), false);
  });

  it("stores only real images, under a new name, and only during registration", async () => {
    const auth = await signUp("admin@example.com", "admin");
    const upload = (data, filename) =>
      request(app)
        .post("/api/admin/party-logos")
        .set(auth)
        .attach("logo", data, { filename, contentType: "image/png" });

    await upload(Buffer.from("<script>alert(1)</script>"), "logo.png").expect(400);
    const { body } = await upload(PNG, "../../index.html").expect(201);
    assert.match(body.logo, /^\/uploads\/[0-9a-f-]{36}\.png$/);
    await rm(path.join(UPLOADS_DIR, path.basename(body.logo)));

    chain.phase = "voting";
    await upload(PNG, "logo.png").expect(409);
  });
});

describe("voter registration", () => {
  it("signs an approval for this wallet, card and election", async () => {
    const auth = await signUp("asha@example.com");
    const { body } = await register(auth).expect(201);
    const signer = verifyTypedData(
      { name: "ExitPollSystem", version: "1", chainId: 31337, verifyingContract: OTHER_WALLET },
      {
        Registration: [
          { name: "electionId", type: "uint256" },
          { name: "voter", type: "address" },
          { name: "cardKey", type: "bytes32" },
        ],
      },
      { electionId: 3, voter: ASHA_WALLET, cardKey: body.cardKey },
      body.signature,
    );
    assert.equal(signer, new Wallet(process.env.REGISTRAR_PRIVATE_KEY).address);
  });

  it("needs a voter's login and the registration phase", async () => {
    await register({}).expect(401);
    await register(await signUp("admin@example.com", "admin")).expect(403);

    const auth = await signUp("asha@example.com");
    chain.phase = "voting";
    await register(auth).expect(409);
    assert.equal(await Voter.exists({ card: { $exists: true } }), null);
  });

  it("rejects details that are not on the roll, and voters under 18", async () => {
    const auth = await signUp("asha@example.com");
    await register(auth, { aadhaarNumber: "000000000002" }).expect(403);
    await register(auth, { cardNumber: "SAMPLE-0099" }).expect(403);
    const lastYear = new Date().getUTCFullYear() - 1;
    await register(auth, { birthDate: `${lastYear}-01-01` }).expect(400);
  });

  it("keeps one card per account, also when two accounts claim it at once", async () => {
    const first = await signUp("asha@example.com");
    const second = await signUp("copy@example.com");
    const answers = await Promise.all([
      register(first),
      register(second, { wallet: OTHER_WALLET }),
    ]);
    assert.deepEqual(answers.map(({ status }) => status).sort(), [201, 409]);

    const winner = answers[0].status === 201 ? first : second;
    await register(winner, { cardNumber: "SAMPLE-0002", aadhaarNumber: "000000000002" }).expect(
      409,
    );
  });

  it("lets a voter change wallet only until the first one is registered", async () => {
    const auth = await signUp("asha@example.com");
    await register(auth).expect(201);
    await register(auth, { wallet: OTHER_WALLET }).expect(201);
    chain.registered.add(OTHER_WALLET);
    await register(auth).expect(409);
    await register(auth, { wallet: OTHER_WALLET }).expect(409);
  });

  it("limits repeated guesses of card details", async () => {
    const auth = await signUp("asha@example.com");
    for (let attempt = 0; attempt < 20; attempt++) {
      await register(auth, { cardNumber: "SAMPLE-0099" }).expect(403);
    }
    await register(auth).expect(429);
  });
});
