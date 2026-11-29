// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @title CertificateRegistry
/// @notice Stores only the hash of a certificate, never the document or personal data.
contract CertificateRegistry {
    enum Status { NotFound, Valid, Revoked }

    struct Certificate {
        address issuer;
        uint64 issuedAt;
        bool revoked;
    }

    address public immutable admin;
    mapping(address => bool) public isIssuer;
    mapping(bytes32 => Certificate) private certificates;

    event IssuerUpdated(address indexed issuer, bool allowed);
    event CertificateIssued(bytes32 indexed certHash, address indexed issuer);
    event CertificateRevoked(bytes32 indexed certHash, address indexed issuer);

    error NotAdmin();
    error NotIssuer();
    error EmptyHash();
    error AlreadyIssued();
    error NotFoundOrNotYours();
    error AlreadyRevoked();

    modifier onlyAdmin() {
        if (msg.sender != admin) revert NotAdmin();
        _;
    }

    modifier onlyIssuer() {
        if (!isIssuer[msg.sender]) revert NotIssuer();
        _;
    }

    constructor() {
        admin = msg.sender;
    }

    /// @notice Admin approves or removes an issuing institution.
    function setIssuer(address issuer, bool allowed) external onlyAdmin {
        isIssuer[issuer] = allowed;
        emit IssuerUpdated(issuer, allowed);
    }

    /// @notice Record a new certificate hash.
    function issue(bytes32 certHash) external onlyIssuer {
        if (certHash == bytes32(0)) revert EmptyHash();
        if (certificates[certHash].issuer != address(0)) revert AlreadyIssued();
        certificates[certHash] = Certificate(msg.sender, uint64(block.timestamp), false);
        emit CertificateIssued(certHash, msg.sender);
    }

    /// @notice Only the original, still approved issuer can revoke.
    function revoke(bytes32 certHash) external onlyIssuer {
        Certificate storage c = certificates[certHash];
        if (c.issuer != msg.sender) revert NotFoundOrNotYours();
        if (c.revoked) revert AlreadyRevoked();
        c.revoked = true;
        emit CertificateRevoked(certHash, msg.sender);
    }

    /// @notice Anyone can verify for free (read-only call).
    function verify(bytes32 certHash)
        external
        view
        returns (Status status, address issuer, uint64 issuedAt)
    {
        Certificate storage c = certificates[certHash];
        if (c.issuer == address(0)) return (Status.NotFound, address(0), 0);
        Status s = c.revoked ? Status.Revoked : Status.Valid;
        return (s, c.issuer, c.issuedAt);
    }
}
