// Deploys the Election contract and writes its address and ABI to backend/contract.json.
// The server reads that file and hands it to the web app through GET /api/contract.
import { writeFile } from "node:fs/promises";
import { artifacts, network } from "hardhat";

const LOCAL_CHAIN_ID = 31337;
const OUTPUT = new URL("../backend/contract.json", import.meta.url);

const { ethers } = await network.create();
const [admin, localRegistrar] = await ethers.getSigners();
const chainId = Number((await ethers.provider.getNetwork()).chainId);

// On the local chain the registrar is Hardhat account #1, whose key is in backend/.env.example.
const registrar =
  process.env.REGISTRAR_ADDRESS || (chainId === LOCAL_CHAIN_ID ? localRegistrar.address : "");
if (!ethers.isAddress(registrar)) {
  throw new Error("Set REGISTRAR_ADDRESS to the address of the server's REGISTRAR_PRIVATE_KEY.");
}

const election = await ethers.deployContract("Election", [registrar]);
await election.waitForDeployment();

const address = await election.getAddress();
const { abi } = await artifacts.readArtifact("Election");
await writeFile(OUTPUT, `${JSON.stringify({ address, chainId, abi }, null, 2)}\n`);

console.log(`Election deployed to ${address} on chain ${chainId}`);
console.log(`Admin wallet: ${admin.address}`);
console.log(`Registrar:    ${registrar}`);
console.log("Saved backend/contract.json");
