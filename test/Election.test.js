import { expect } from "chai";
import { network } from "hardhat";

const Phase = { Registration: 0n, Voting: 1n, Result: 2n, Reset: 3n };
const REGISTRATION_TYPES = {
  Registration: [
    { name: "electionId", type: "uint256" },
    { name: "voter", type: "address" },
    { name: "cardKey", type: "bytes32" },
  ],
};

describe("Election", () => {
  let ethers, election, admin, registrar, asha, rohan, stranger;

  const cardKey = (card) => ethers.id(card);

  const authorise = async (voter, card, { signer = registrar, electionId, contract } = {}) =>
    signer.signTypedData(
      {
        name: "ExitPollSystem",
        version: "1",
        chainId: (await ethers.provider.getNetwork()).chainId,
        verifyingContract: contract ?? (await election.getAddress()),
      },
      REGISTRATION_TYPES,
      {
        electionId: electionId ?? (await election.electionId()),
        voter: voter.address,
        cardKey: cardKey(card),
      },
    );

  const register = async (voter, card) =>
    election.connect(voter).registerVoter(cardKey(card), await authorise(voter, card));

  const addParties = async () => {
    await election.addParty("Circle", "circle.png");
    await election.addParty("Square", "square.png");
  };

  const advance = async () => election.advancePhase(await election.phase());

  const revertsWith = (promise, error) =>
    expect(promise).to.be.revertedWithCustomError(election, error);

  beforeEach(async () => {
    ({ ethers } = await network.create());
    [admin, registrar, asha, rohan, stranger] = await ethers.getSigners();
    election = await ethers.deployContract("Election", [registrar.address]);
  });

  describe("admin rights", () => {
    it("lets only the admin wallet add parties, move the phase, reset and change the registrar", async () => {
      const asStranger = election.connect(stranger);
      await revertsWith(asStranger.addParty("Circle", ""), "NotAdmin");
      await revertsWith(asStranger.advancePhase(Phase.Registration), "NotAdmin");
      await revertsWith(asStranger.resetElection(), "NotAdmin");
      await revertsWith(asStranger.setRegistrar(stranger.address), "NotAdmin");
      await revertsWith(election.connect(registrar).addParty("Circle", ""), "NotAdmin");
      expect(await election.admin()).to.equal(admin.address);
    });

    it("rejects an empty or repeated party name", async () => {
      await revertsWith(election.addParty("", ""), "InvalidParty");
      await election.addParty("Circle", "");
      await revertsWith(election.addParty("Circle", ""), "PartyAlreadyAdded");
    });
  });

  describe("phases", () => {
    it("needs two parties before voting", async () => {
      await election.addParty("Circle", "");
      await revertsWith(election.advancePhase(Phase.Registration), "NotEnoughParties");
    });

    it("moves one step at a time and ignores a repeated request", async () => {
      await addParties();
      await election.advancePhase(Phase.Registration);
      await revertsWith(election.advancePhase(Phase.Registration), "WrongPhase");
      expect(await election.phase()).to.equal(Phase.Voting);

      await election.advancePhase(Phase.Voting);
      await revertsWith(election.resetElection(), "WrongPhase");
      await election.advancePhase(Phase.Result);
      await revertsWith(election.advancePhase(Phase.Reset), "WrongPhase");
      await election.resetElection();
      expect(await election.phase()).to.equal(Phase.Registration);
    });

    it("closes parties and registration once voting starts", async () => {
      await addParties();
      await advance();
      await revertsWith(election.addParty("Triangle", ""), "WrongPhase");
      await revertsWith(register(asha, "card-1"), "WrongPhase");
    });
  });

  describe("voter registration", () => {
    it("registers a wallet that the registrar approved", async () => {
      await register(asha, "card-1");
      expect((await election.getVoter(asha.address)).registered).to.equal(true);
      expect(await election.votersCount()).to.equal(1n);
    });

    it("rejects approval signed by anyone else, the admin included", async () => {
      for (const signer of [asha, admin]) {
        const signature = await authorise(asha, "card-1", { signer });
        await revertsWith(
          election.connect(asha).registerVoter(cardKey("card-1"), signature),
          "InvalidAuthorisation",
        );
      }
      await revertsWith(
        election.connect(asha).registerVoter(cardKey("card-1"), "0x1234"),
        "InvalidAuthorisation",
      );
    });

    it("rejects an approval made for another wallet, card, election or contract", async () => {
      const key = cardKey("card-1");
      const forAsha = await authorise(asha, "card-1");
      await revertsWith(
        election.connect(rohan).registerVoter(key, forAsha),
        "InvalidAuthorisation",
      );
      await revertsWith(
        election.connect(asha).registerVoter(cardKey("card-2"), forAsha),
        "InvalidAuthorisation",
      );
      const otherElection = await authorise(asha, "card-1", { electionId: 2n });
      await revertsWith(
        election.connect(asha).registerVoter(key, otherElection),
        "InvalidAuthorisation",
      );
      const otherContract = await authorise(asha, "card-1", { contract: stranger.address });
      await revertsWith(
        election.connect(asha).registerVoter(key, otherContract),
        "InvalidAuthorisation",
      );
    });

    it("allows one wallet per card and one card per wallet", async () => {
      await register(asha, "card-1");
      await revertsWith(register(rohan, "card-1"), "CardAlreadyUsed");
      await revertsWith(register(asha, "card-2"), "AlreadyRegistered");
    });

    it("stops accepting the old registrar after it is replaced", async () => {
      await election.setRegistrar(stranger.address);
      await revertsWith(register(asha, "card-1"), "InvalidAuthorisation");
    });
  });

  describe("voting", () => {
    beforeEach(async () => {
      await addParties();
      await register(asha, "card-1");
      await register(rohan, "card-2");
    });

    it("rejects votes before and after the voting phase", async () => {
      await revertsWith(election.connect(asha).vote(0), "WrongPhase");
      await advance();
      await advance();
      await revertsWith(election.connect(asha).vote(0), "WrongPhase");
    });

    it("counts one vote per registered wallet", async () => {
      await advance();
      await election.connect(asha).vote(1);
      await revertsWith(election.connect(asha).vote(0), "AlreadyVoted");
      await revertsWith(election.connect(stranger).vote(0), "NotRegistered");
      await revertsWith(election.connect(rohan).vote(2), "InvalidParty");
      expect(await election.votesCount()).to.equal(1n);

      await advance();
      expect(await election.getResults()).to.deep.equal([0n, 1n]);
      expect(await election.getWinners()).to.deep.equal([1n]);
    });

    it("gives results only in the result phase", async () => {
      await advance();
      await revertsWith(election.getResults(), "WrongPhase");
      await revertsWith(election.getWinners(), "WrongPhase");
    });

    it("reports a tie, and no winner when nobody voted", async () => {
      await advance();
      await election.connect(asha).vote(0);
      await election.connect(rohan).vote(1);
      await advance();
      expect(await election.getWinners()).to.deep.equal([0n, 1n]);

      await advance();
      await election.resetElection();
      await addParties();
      await advance();
      await advance();
      expect(await election.getWinners()).to.deep.equal([]);
    });

    it("starts the next election empty, and voters must register again", async () => {
      await advance();
      await election.connect(asha).vote(0);
      await advance();
      await advance();
      const oldApproval = await authorise(asha, "card-1");
      await election.resetElection();

      expect(await election.electionId()).to.equal(2n);
      expect(await election.getParties()).to.deep.equal([]);
      expect(await election.votersCount()).to.equal(0n);
      expect(await election.votesCount()).to.equal(0n);
      const voter = await election.getVoter(asha.address);
      expect(voter.registered || voter.voted).to.equal(false);

      await revertsWith(
        election.connect(asha).registerVoter(cardKey("card-1"), oldApproval),
        "InvalidAuthorisation",
      );
      await register(asha, "card-1");
      await addParties();
      await advance();
      await election.connect(asha).vote(1);
      await advance();
      expect(await election.getResults()).to.deep.equal([0n, 1n]);
    });
  });
});
