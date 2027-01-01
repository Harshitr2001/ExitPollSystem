import { Wallet } from "ethers";
import { env } from "../config/env.js";

const TYPES = {
  Registration: [
    { name: "electionId", type: "uint256" },
    { name: "voter", type: "address" },
    { name: "cardKey", type: "bytes32" },
  ],
};

const registrar = new Wallet(env.REGISTRAR_PRIVATE_KEY);

/** Signs the approval that Election.registerVoter checks. It only works for this wallet and election. */
export const signRegistration = ({ address, chainId, electionId }, { wallet, cardKey }) =>
  registrar.signTypedData(
    { name: "ExitPollSystem", version: "1", chainId, verifyingContract: address },
    TYPES,
    { electionId, voter: wallet, cardKey },
  );
