import { readFile } from "node:fs/promises";
import { Contract, JsonRpcProvider } from "ethers";
import { HttpError } from "../middleware/errors.js";

const CONTRACT_FILE = new URL("../../contract.json", import.meta.url);

export const PHASES = ["registration", "voting", "result", "reset"];

/** Address, chain and ABI saved by the deploy script. Read each time, so a redeploy needs no restart. */
export async function readDeployment() {
  try {
    return JSON.parse(await readFile(CONTRACT_FILE, "utf8"));
  } catch {
    throw new HttpError(503, "The election contract is not deployed yet");
  }
}

/** Reads the election from the blockchain, which is the only record of phases and votes. */
export function createElectionReader(rpcUrl) {
  const provider = new JsonRpcProvider(rpcUrl, undefined, { staticNetwork: true });

  const read = async (query) => {
    const { address, chainId, abi } = await readDeployment();
    try {
      return await query(new Contract(address, abi, provider), { address, chainId });
    } catch (error) {
      console.error(`Blockchain read failed: ${error.shortMessage ?? error.message}`);
      throw new HttpError(503, "The election contract cannot be reached");
    }
  };

  const statusOf = async (contract, wallet) => {
    const { registered, voted } = await contract.getVoter(wallet);
    return { registered, voted };
  };

  return {
    getDeployment: readDeployment,

    getState: () =>
      read(async (contract, { address, chainId }) => {
        const [phase, electionId] = await Promise.all([contract.phase(), contract.electionId()]);
        return { address, chainId, phase: PHASES[Number(phase)], electionId: Number(electionId) };
      }),

    getVoterStatuses: (wallets) =>
      read((contract) => Promise.all(wallets.map((wallet) => statusOf(contract, wallet)))),
  };
}
