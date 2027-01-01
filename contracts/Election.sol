// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ECDSA} from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import {EIP712} from "@openzeppelin/contracts/utils/cryptography/EIP712.sol";

/// @title Exit poll election
/// @notice Runs one election at a time through four phases in a fixed order:
/// Registration -> Voting -> Result -> Reset -> Registration of the next election.
/// @dev Everything stored on a public chain can be read by anyone, `private` variables included.
/// In particular the party a wallet votes for is visible in its transaction.
contract Election is EIP712 {
    enum Phase {
        Registration,
        Voting,
        Result,
        Reset
    }

    struct Party {
        string name;
        string logo;
    }

    struct Voter {
        bool registered;
        bool voted;
    }

    bytes32 private constant REGISTRATION_TYPEHASH =
        keccak256("Registration(uint256 electionId,address voter,bytes32 cardKey)");

    uint256 public constant MIN_PARTIES = 2;
    uint256 public constant MAX_PARTIES = 50;

    /// @notice Adds parties, moves the phase and resets the election.
    address public immutable admin;

    /// @notice Key held by the server. Its signature proves that a voter card was checked.
    address public registrar;

    Phase public phase;

    /// @notice Number of the current election. Starting a new one leaves old records behind unused.
    uint256 public electionId = 1;
    uint256 public votersCount;
    uint256 public votesCount;

    mapping(uint256 electionId => Party[]) private _parties;
    mapping(uint256 electionId => mapping(uint256 partyId => uint256)) private _votes;
    mapping(uint256 electionId => mapping(bytes32 nameHash => bool)) private _nameTaken;
    mapping(uint256 electionId => mapping(address wallet => Voter)) private _voters;
    mapping(uint256 electionId => mapping(bytes32 cardKey => bool)) private _cardUsed;

    event RegistrarChanged(address indexed registrar);
    event PhaseChanged(uint256 indexed electionId, Phase phase);
    event PartyAdded(uint256 indexed electionId, uint256 partyId, string name);
    event VoterRegistered(uint256 indexed electionId, address indexed voter);
    event VoteCast(uint256 indexed electionId, address indexed voter);

    error NotAdmin();
    error WrongPhase();
    error InvalidAddress();
    error InvalidParty();
    error PartyAlreadyAdded();
    error NotEnoughParties();
    error TooManyParties();
    error InvalidAuthorisation();
    error CardAlreadyUsed();
    error AlreadyRegistered();
    error NotRegistered();
    error AlreadyVoted();

    modifier onlyAdmin() {
        if (msg.sender != admin) revert NotAdmin();
        _;
    }

    modifier onlyDuring(Phase required) {
        if (phase != required) revert WrongPhase();
        _;
    }

    constructor(address initialRegistrar) EIP712("ExitPollSystem", "1") {
        admin = msg.sender;
        _setRegistrar(initialRegistrar);
    }

    // --- Admin ---

    /// @notice Replaces the registrar, for example after its key has leaked.
    function setRegistrar(address newRegistrar) external onlyAdmin {
        _setRegistrar(newRegistrar);
    }

    /// @notice Moves to the next phase. Phases cannot be skipped or reopened.
    /// @param expected The phase the admin is looking at, so a repeated click cannot skip one.
    function advancePhase(Phase expected) external onlyAdmin onlyDuring(expected) {
        // The Reset phase ends through resetElection.
        if (expected == Phase.Reset) revert WrongPhase();
        if (expected == Phase.Registration && _parties[electionId].length < MIN_PARTIES) {
            revert NotEnoughParties();
        }
        _setPhase(Phase(uint8(expected) + 1));
    }

    function addParty(
        string calldata name,
        string calldata logo
    ) external onlyAdmin onlyDuring(Phase.Registration) {
        if (bytes(name).length == 0) revert InvalidParty();
        if (_parties[electionId].length == MAX_PARTIES) revert TooManyParties();

        bytes32 nameHash = keccak256(bytes(name));
        if (_nameTaken[electionId][nameHash]) revert PartyAlreadyAdded();
        _nameTaken[electionId][nameHash] = true;

        emit PartyAdded(electionId, _parties[electionId].length, name);
        _parties[electionId].push(Party(name, logo));
    }

    /// @notice Starts a new, empty election in the Registration phase.
    function resetElection() external onlyAdmin onlyDuring(Phase.Reset) {
        electionId++;
        votersCount = 0;
        votesCount = 0;
        _setPhase(Phase.Registration);
    }

    // --- Voters ---

    /// @notice Registers the calling wallet.
    /// @param cardKey Keyed hash of the voter card, so that one card registers one wallet.
    /// @param signature Registrar's approval of this wallet and card for this election.
    function registerVoter(
        bytes32 cardKey,
        bytes calldata signature
    ) external onlyDuring(Phase.Registration) {
        Voter storage voter = _voters[electionId][msg.sender];
        if (voter.registered) revert AlreadyRegistered();
        if (_cardUsed[electionId][cardKey]) revert CardAlreadyUsed();

        bytes32 digest = _hashTypedDataV4(
            keccak256(abi.encode(REGISTRATION_TYPEHASH, electionId, msg.sender, cardKey))
        );
        (address signer, ECDSA.RecoverError err, ) = ECDSA.tryRecover(digest, signature);
        if (err != ECDSA.RecoverError.NoError || signer != registrar) {
            revert InvalidAuthorisation();
        }

        voter.registered = true;
        _cardUsed[electionId][cardKey] = true;
        votersCount++;
        emit VoterRegistered(electionId, msg.sender);
    }

    /// @notice Casts the calling wallet's only vote.
    function vote(uint256 partyId) external onlyDuring(Phase.Voting) {
        Voter storage voter = _voters[electionId][msg.sender];
        if (!voter.registered) revert NotRegistered();
        if (voter.voted) revert AlreadyVoted();
        if (partyId >= _parties[electionId].length) revert InvalidParty();

        voter.voted = true;
        _votes[electionId][partyId]++;
        votesCount++;
        emit VoteCast(electionId, msg.sender);
    }

    // --- Reading ---

    function getParties() external view returns (Party[] memory) {
        return _parties[electionId];
    }

    function getVoter(address wallet) external view returns (Voter memory) {
        return _voters[electionId][wallet];
    }

    /// @notice Votes per party, in the order of getParties.
    function getResults() public view onlyDuring(Phase.Result) returns (uint256[] memory votes) {
        votes = new uint256[](_parties[electionId].length);
        for (uint256 i = 0; i < votes.length; i++) {
            votes[i] = _votes[electionId][i];
        }
    }

    /// @notice Parties with the most votes: one for a win, several for a tie, none without votes.
    function getWinners() external view returns (uint256[] memory winners) {
        uint256[] memory votes = getResults();
        uint256 highest = 1;
        uint256 count;
        for (uint256 i = 0; i < votes.length; i++) {
            if (votes[i] > highest) {
                highest = votes[i];
                count = 1;
            } else if (votes[i] == highest) {
                count++;
            }
        }

        winners = new uint256[](count);
        uint256 next;
        for (uint256 i = 0; i < votes.length; i++) {
            if (votes[i] == highest) winners[next++] = i;
        }
    }

    // --- Internal ---

    function _setRegistrar(address newRegistrar) private {
        if (newRegistrar == address(0)) revert InvalidAddress();
        registrar = newRegistrar;
        emit RegistrarChanged(newRegistrar);
    }

    function _setPhase(Phase next) private {
        phase = next;
        emit PhaseChanged(electionId, next);
    }
}
