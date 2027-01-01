import { Contract, formatEther, JsonRpcProvider } from "ethers";
import { api } from "../api/client";
import { getSigner } from "./wallet";

export const PHASES = ["registration", "voting", "result", "reset"];

// Reading goes through a node, not the wallet, so parties and results show without MetaMask.
const provider = new JsonRpcProvider(import.meta.env.VITE_RPC_URL, undefined, {
  staticNetwork: true,
});

export async function getBalance(address) {
  return Number(formatEther(await provider.getBalance(address))).toFixed(4);
}

async function openContract() {
  const { address, abi, chainId } = await api.contract();
  return { contract: new Contract(address, abi, provider), chainId };
}

async function readResults(contract) {
  const [votes, winners] = await Promise.all([contract.getResults(), contract.getWinners()]);
  return { votes: votes.map(Number), winners: winners.map(Number) };
}

/** Everything the pages show about the current election, as plain values for the store. */
export async function readElection(wallet) {
  const { contract } = await openContract();
  const [phaseIndex, electionId, parties, votersCount, votesCount, admin, voter] =
    await Promise.all([
      contract.phase(),
      contract.electionId(),
      contract.getParties(),
      contract.votersCount(),
      contract.votesCount(),
      contract.admin(),
      wallet ? contract.getVoter(wallet) : { registered: false, voted: false },
    ]);
  const phase = PHASES[Number(phaseIndex)];

  return {
    phase,
    electionId: Number(electionId),
    parties: parties.map(({ name, logo }, id) => ({ id, name, logo })),
    votersCount: Number(votersCount),
    votesCount: Number(votesCount),
    isAdminWallet: wallet === admin,
    voter: { registered: voter.registered, voted: voter.voted },
    results: phase === "result" ? await readResults(contract) : null,
  };
}

/** Asks the wallet to sign a contract call and waits until it is in a block. */
async function send(method, ...args) {
  const { contract, chainId } = await openContract();
  const signer = await getSigner(chainId);
  // A trial run gives a clear reason for a refusal before the wallet asks for a signature.
  await contract[method].staticCall(...args, { from: signer.address });
  const transaction = await contract.connect(signer)[method](...args);
  await transaction.wait();
}

export const addParty = (name, logo) => send("addParty", name, logo);
export const advancePhase = (current) => send("advancePhase", PHASES.indexOf(current));
export const resetElection = () => send("resetElection");
export const registerVoter = (cardKey, signature) => send("registerVoter", cardKey, signature);
export const vote = (partyId) => send("vote", partyId);
