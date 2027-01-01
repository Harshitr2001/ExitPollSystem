import { BrowserProvider, getAddress, toQuantity } from "ethers";

const UNKNOWN_CHAIN = 4902;

const wallet = () => window.ethereum;

const firstAccount = (accounts) => (accounts.length > 0 ? getAddress(accounts[0]) : null);

export const hasWallet = () => Boolean(wallet());

/** The account already shared with this site, without opening the wallet. */
export const connectedAccount = async () =>
  hasWallet() ? firstAccount(await wallet().request({ method: "eth_accounts" })) : null;

export async function requestAccount() {
  if (!hasWallet()) throw new Error("Install MetaMask to connect a wallet.");
  return firstAccount(await wallet().request({ method: "eth_requestAccounts" }));
}

export function onAccountChange(listener) {
  const handler = (accounts) => listener(firstAccount(accounts));
  wallet()?.on("accountsChanged", handler);
  return () => wallet()?.removeListener("accountsChanged", handler);
}

async function switchChain(chainId) {
  const chain = { chainId: toQuantity(chainId) };
  try {
    await wallet().request({ method: "wallet_switchEthereumChain", params: [chain] });
  } catch (error) {
    const code = error.data?.originalError?.code ?? error.code;
    if (code !== UNKNOWN_CHAIN) throw error;
    await wallet().request({
      method: "wallet_addEthereumChain",
      params: [
        {
          ...chain,
          chainName: "Exit Poll chain",
          rpcUrls: [import.meta.env.VITE_RPC_URL],
          nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
        },
      ],
    });
  }
}

/** The connected account as a signer on the election's chain. */
export async function getSigner(chainId) {
  await requestAccount();
  await switchChain(chainId);
  return new BrowserProvider(wallet()).getSigner();
}
