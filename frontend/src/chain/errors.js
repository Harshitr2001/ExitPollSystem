const CONTRACT_ERRORS = {
  NotAdmin: "This wallet is not the election admin.",
  WrongPhase: "The election has moved to another phase.",
  InvalidParty: "That party is not valid.",
  PartyAlreadyAdded: "A party with this name was already added.",
  NotEnoughParties: "Add at least two parties before voting starts.",
  TooManyParties: "No more parties can be added.",
  InvalidAuthorisation:
    "The server's approval is not valid for this wallet. Submit the form again.",
  CardAlreadyUsed: "This voter card is already registered with another wallet.",
  AlreadyRegistered: "This wallet is already registered.",
  NotRegistered: "This wallet is not registered for the current election.",
  AlreadyVoted: "This wallet has already voted.",
};

/** Turns an ethers or wallet error into a sentence for the person using the page. */
export function describeError(error) {
  if (error.code === "ACTION_REJECTED" || error.code === 4001) {
    return "You rejected the request in your wallet.";
  }
  if (error.revert?.name in CONTRACT_ERRORS) return CONTRACT_ERRORS[error.revert.name];
  if (error.code === "INSUFFICIENT_FUNDS")
    return "This wallet has no ETH to pay for the transaction.";
  if (error.code === "NETWORK_ERROR" || error.code === "TIMEOUT") {
    return "The blockchain cannot be reached. Try again.";
  }
  return error.shortMessage ?? error.message ?? "Something went wrong. Try again.";
}
