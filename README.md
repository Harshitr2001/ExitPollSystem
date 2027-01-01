# Exit Poll System

An exit poll for Indian elections where a smart contract registers voters, counts votes and declares the
result. Only people on the voter roll can take part, and each of them gets one vote.

![Solidity](https://img.shields.io/badge/Solidity-0.8.28-363636?logo=solidity&logoColor=white)
![Hardhat](https://img.shields.io/badge/Hardhat-3-F0D500?logoColor=black)
![ethers](https://img.shields.io/badge/ethers-6-2535A0?logo=ethers&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Redux Toolkit](https://img.shields.io/badge/Redux_Toolkit-2-764ABC?logo=redux&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose_9-47A248?logo=mongodb&logoColor=white)

![Voting page](screenshots/voting.png)

[Video demonstration of the original 2022 version](https://youtu.be/IFph8HVXUKg)

## Features

- Four phases in a fixed order: registration, voting, result and reset
- Voters sign up, have their voter card and Aadhaar number checked against the roll, and register their wallet
- One vote per registered wallet, and one wallet per voter card, both enforced by the contract
- Results with winner, draws, vote counts and turnout once voting closes
- Admins add parties with logos, move the phase, manage the voter roll and see who registered and voted
- Parties and results are readable without a wallet; MetaMask is only needed to register, vote or administer

## Screenshots

| Home | Result |
| --- | --- |
| ![Home](screenshots/home.png) | ![Result](screenshots/result.png) |

| Voter registration | Admin dashboard |
| --- | --- |
| ![Voter registration](screenshots/registration.png) | ![Admin dashboard](screenshots/admin.png) |

| Voters and voter roll | Change phase | Mobile |
| --- | --- | --- |
| ![Voters and voter roll](screenshots/voters.png) | ![Change phase](screenshots/change-phase.png) | ![Voting on a phone](screenshots/mobile.png) |

## How it works

```text
Browser (React)  ──  accounts, voter card check, logos  ──>  API (Express)  ──>  MongoDB
      │                                                          │
      │  register, vote, change phase (signed in MetaMask)       │  reads phase and voter status
      └────────────────────>  Election contract  <───────────────┘
```

The contract is the only record of phases, registrations and votes. MongoDB holds accounts and the voter roll.

To register, a voter sends their card details to the API. If they match the roll, the API signs an approval for
that wallet, card and election. The wallet sends the approval to the contract, which checks the signature. The
wallet that deployed the contract is the only one that can add parties or move the phase.

## Run it locally

You need:

- Git
- Node.js 22.13 or newer. With [nvm](https://github.com/nvm-sh/nvm), run `nvm install` and `nvm use` in the
  project folder.
- MongoDB running on `127.0.0.1:27017`
- [MetaMask](https://metamask.io) in your browser, to register, vote or use the admin controls

No paid account or real cryptocurrency is needed.

**1. Get the code and install the three packages**

```bash
git clone https://github.com/Harshitr2001/ExitPollSystem.git
cd ExitPollSystem
npm install
npm install --prefix backend
npm install --prefix frontend
```

**2. Create the settings files**

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Fill in `JWT_SECRET` and `ID_HASH_SECRET` in `backend/.env`. Run this once for each:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

**3. Start the local blockchain** and leave it running

```bash
npm run chain
```

**4. In a second terminal, deploy the contract, add demo data and start the API**

```bash
npm run deploy
npm run seed --prefix backend
npm run dev --prefix backend
```

`npm run deploy` writes the contract's address and ABI to `backend/contract.json`. The API passes them to the
web app, so there is nothing to copy.

**5. In a third terminal, start the web app**

```bash
npm run dev --prefix frontend
```

Open http://localhost:4192.

The local blockchain lives in memory. After you restart it, repeat `npm run deploy` and the seed. The seed
deletes and replaces everything in the local `exitpoll` database, and refuses to run anywhere but locally.

### Demo logins

The password for each is `demo-pass-123`.

| Email | Role | Wallet to import |
| --- | --- | --- |
| `admin@example.com` | Admin | Hardhat account #0 |
| `asha@example.com` | Voter, not registered yet | Hardhat account #2 |
| `rohan@example.com` | Voter, registered | Hardhat account #3 |
| `meera@example.com` | Voter, registered | Hardhat account #4 |

To register Asha, use voter card `SAMPLE-0001` and Aadhaar number `000000000001`. Cards `SAMPLE-0004` and
`SAMPLE-0005` (Aadhaar `000000000004` and `000000000005`) are free for accounts you create yourself. These
numbers are invented: real Aadhaar numbers never start with 0.

### Connect MetaMask

1. `npm run chain` prints 20 test accounts with their private keys. In MetaMask, choose to import an account
   with a private key, and paste the key of the account you need from the table above.
2. Log in to the app and press **Connect to MetaMask**.
3. On your first transaction the app asks MetaMask to add the local network. To add it yourself, use RPC URL
   `http://localhost:4192/rpc`, chain ID `31337` and currency `ETH`.

> **Never use these accounts with real money.** Hardhat publishes the same keys to everyone, and anything sent
> to them on a real network is stolen within seconds.

If MetaMask reports a wrong nonce after you restart the chain, clear the account's activity data in MetaMask's
advanced settings.

The RPC address goes through the web server because the chain runs on port 4190, which browsers refuse to open.
MetaMask can therefore reach the chain only while the web app is running.

## Environment variables

`backend/.env`

| Name | Needed | Purpose |
| --- | --- | --- |
| `NODE_ENV` | Local | `development` for local work. Production rules apply when missing |
| `PORT` | Optional | API port, 4191 by default |
| `MONGODB_URI` | Always | MongoDB address |
| `CLIENT_ORIGIN` | Always | Address of the web app. Separate several with commas |
| `JWT_SECRET` | Always | Signs logins, which last one day |
| `ID_HASH_SECRET` | Always | Protects stored ID numbers. Changing it makes the existing roll unusable |
| `RPC_URL` | Always | Blockchain node the API reads from |
| `REGISTRAR_PRIVATE_KEY` | Always | Signs voter registrations. The example value is a public test key and is refused in production |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Production | Party logos. Empty means the local `backend/uploads` folder |

`frontend/.env`

| Name | Needed | Purpose |
| --- | --- | --- |
| `VITE_API_URL` | Always | Address of the API |
| `VITE_RPC_URL` | Always | Blockchain node the web app reads from |

Each part stops at startup with a clear message when a required value is missing.

## Project layout

```text
contracts/     Election.sol, the smart contract
scripts/       deploy script
test/          contract tests
backend/
  seed/        demo data
  src/         config, models, middleware, routes and services
  test/        API tests
frontend/
  src/chain/   everything that talks to the contract and the wallet
  src/pages/   one file per page, admin pages in admin/
  src/store/   Redux state: login, wallet and election
```

## Commands

| Command | What it does |
| --- | --- |
| `npm test` | Tests the contract: admin rights, phases, registration, double voting, ties and reset |
| `npm test --prefix backend` | Tests logins, admin access, uploads and the voter card check, in the `exitpoll_test` database |
| `npm run lint` | Lints the root. Add `--prefix backend` or `--prefix frontend` for the others |
| `npm run build --prefix frontend` | Builds the web app into `frontend/dist` |

## What the blockchain does and does not guarantee

It does:

- Count every accepted vote once, by rules anyone can read, with no way to edit a vote or jump between phases
- Let anyone recount the votes from the transactions

It does not:

- **Keep votes secret.** The party is readable in each vote transaction. Anyone who knows your wallet address can
  see your choice, and the server knows which wallet belongs to whom.
- **Hide the running count.** The contract gives results only after voting closes, but the stored numbers can be
  read earlier with the right tools.
- **Prove that voters are real.** The admin controls the voter roll, and the registrar key held by the server can
  approve any wallet. The contract trusts both.
- **Stop an unfair admin.** The admin can close voting early or start a new election at any time.
- **Mean much on a local chain.** A chain on one computer can be changed by its owner.

This is a learning project. Do not use it for a real election or with real ID numbers.

## Known limits

- There is no password reset, email check or page for creating admins. Set `role` to `admin` on a user in MongoDB.
- A party cannot be edited or removed once added. Reset the election to start over.
- If adding a party is rejected in the wallet, its uploaded logo stays in storage.
- Voters pay for their own transactions, which costs ETH on a public network.
- `npm run deploy:sepolia` is set up for the Sepolia test network but has not been tested. It needs
  `SEPOLIA_RPC_URL`, `DEPLOYER_PRIVATE_KEY` and `REGISTRAR_ADDRESS`, and the server needs the resulting
  `backend/contract.json`.
- `npm audit` lists advisories in Hardhat's own dependencies. Hardhat is only used for development.
