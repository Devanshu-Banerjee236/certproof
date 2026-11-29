import { CONFIG } from "./config.js";
import { ethers } from "https://cdnjs.cloudflare.com/ajax/libs/ethers/6.7.0/ethers.min.js";

// The parts of the contract this page uses (human-readable ABI).
const ABI = [
  "function setIssuer(address issuer, bool allowed)",
  "function issue(bytes32 certHash)",
  "function revoke(bytes32 certHash)",
  "function verify(bytes32 certHash) view returns (uint8 status, address issuer, uint64 issuedAt)",
  "error NotAdmin()",
  "error NotIssuer()",
  "error EmptyHash()",
  "error AlreadyIssued()",
  "error NotFoundOrNotYours()",
  "error AlreadyRevoked()",
];

const ERRORS = {
  NotAdmin: "Only the admin can do this.",
  NotIssuer: "This wallet is not an approved issuer.",
  EmptyHash: "The hash is empty.",
  AlreadyIssued: "This certificate has already been issued.",
  NotFoundOrNotYours: "Not found, or issued by a different wallet.",
  AlreadyRevoked: "This certificate is already revoked.",
};

const $ = (id) => document.getElementById(id);
let fileHash = null;
let selection = 0; // ignores slow results that belong to an older file
let busy = false;

function say(text) {
  $("message").textContent = text;
}

function showResult(kind, text) {
  $("result").className = kind;
  $("result").textContent = text;
}

function refreshButtons() {
  document.querySelectorAll("button").forEach((b) => {
    b.disabled = busy || (b.classList.contains("needs-file") && !fileHash);
  });
  $("file").disabled = busy;
}

function requireAddress() {
  if (!ethers.isAddress(CONFIG.contractAddress)) {
    throw new Error("Set the contract address in config.js first.");
  }
}

function explain(error) {
  const data = error.data ?? error.info?.error?.data?.data ?? error.info?.error?.data;
  if (typeof data === "string") {
    const parsed = new ethers.Interface(ABI).parseError(data);
    if (parsed) return ERRORS[parsed.name] ?? parsed.name;
  }
  if (error.code === "ACTION_REJECTED" || error.code === 4001) return "You rejected the request in your wallet.";
  return error.shortMessage ?? error.message ?? String(error);
}

// Runs one action at a time and reports any error.
async function run(action) {
  busy = true;
  refreshButtons();
  say("");
  try {
    await action();
  } catch (error) {
    console.error(error);
    say(explain(error));
  } finally {
    busy = false;
    refreshButtons();
  }
}

$("file").addEventListener("change", async (event) => {
  const mine = ++selection;
  const file = event.target.files[0];
  fileHash = null;
  showResult("", "");
  say("");
  $("hash").textContent = file ? "Hashing..." : "No file selected";
  refreshButtons();
  if (!file) return;
  try {
    const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
    if (mine !== selection) return;
    fileHash = "0x" + [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
    $("hash").textContent = fileHash;
  } catch (error) {
    $("hash").textContent = "Could not read this file";
  }
  refreshButtons();
});

// Reading needs no wallet and no gas.
$("verify").addEventListener("click", () => run(async () => {
  showResult("", "");
  requireAddress();
  const provider = new ethers.JsonRpcProvider(CONFIG.rpcUrl);
  if ((await provider.getCode(CONFIG.contractAddress)) === "0x") {
    throw new Error("No contract found at this address on " + CONFIG.chainName + ".");
  }
  const contract = new ethers.Contract(CONFIG.contractAddress, ABI, provider);
  const [status, issuer, issuedAt] = await contract.verify(fileHash);
  if (Number(status) === 0) {
    showResult("notfound", "NOT FOUND\nNo record exists for this exact file.");
    return;
  }
  const details = "\nIssuer: " + issuer + "\nIssued: " + new Date(Number(issuedAt) * 1000).toLocaleString() +
    "\nConfirm that the issuer address belongs to the institution.";
  if (Number(status) === 1) showResult("valid", "VALID" + details);
  else showResult("revoked", "REVOKED" + details);
}));

// Writing needs a wallet on the right network.
async function walletContract() {
  requireAddress();
  if (!window.ethereum) throw new Error("MetaMask was not found in this browser.");
  await window.ethereum.request({ method: "eth_requestAccounts" });
  await window.ethereum.request({
    method: "wallet_switchEthereumChain",
    params: [{ chainId: "0x" + CONFIG.chainId.toString(16) }],
  });
  const provider = new ethers.BrowserProvider(window.ethereum);
  const signer = await provider.getSigner();
  $("account").textContent = "Connected: " + (await signer.getAddress());
  return new ethers.Contract(CONFIG.contractAddress, ABI, signer);
}

async function send(method, ...args) {
  const contract = await walletContract();
  say("Confirm the transaction in your wallet...");
  const tx = await contract[method](...args);
  say("Waiting for confirmation: " + tx.hash);
  await tx.wait();
  showResult("", "");
  say("Done. Transaction: " + tx.hash);
}

$("connect").addEventListener("click", () => run(walletContract));
$("issue").addEventListener("click", () => run(() => send("issue", fileHash)));
$("revoke").addEventListener("click", () => run(() => send("revoke", fileHash)));

function setIssuer(allowed) {
  return run(async () => {
    const address = $("issuer").value.trim();
    if (!ethers.isAddress(address)) throw new Error("Enter a valid wallet address.");
    await send("setIssuer", address, allowed);
  });
}
$("approve").addEventListener("click", () => setIssuer(true));
$("remove").addEventListener("click", () => setIssuer(false));

window.ethereum?.on?.("accountsChanged", () => {
  $("account").textContent = "Wallet account changed. It will be used for the next action.";
});

$("network").textContent = "Network: " + CONFIG.chainName + " · Contract: ";
if (ethers.isAddress(CONFIG.contractAddress)) {
  const link = document.createElement("a");
  link.href = CONFIG.explorerUrl + "/address/" + CONFIG.contractAddress;
  link.target = "_blank";
  link.rel = "noopener";
  link.textContent = CONFIG.contractAddress;
  $("network").append(link);
} else {
  $("network").append("not set yet");
}
refreshButtons();
