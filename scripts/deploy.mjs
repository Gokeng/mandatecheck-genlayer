// Deploy MandateCheck to GenLayer Studionet (free test network).
// Usage: npm install && node scripts/deploy.mjs
// A throwaway account is created in-memory; only its address is printed.
// The private key is never logged or stored.
import { readFileSync } from "node:fs";
import { createClient, createAccount } from "genlayer-js";
import { studionet } from "genlayer-js/chains";

const code = readFileSync(new URL("../contracts/mandate_check.py", import.meta.url));
const account = createAccount();
console.log("Deployer address:", account.address);
console.log("Chain:", studionet.name, studionet.id, JSON.stringify(studionet.rpcUrls));

const client = createClient({ chain: studionet, account });

// Studionet accounts are funded through the simulator faucet RPC.
const rpcUrl = studionet.rpcUrls?.default?.http?.[0];
if (rpcUrl) {
  try {
    const res = await fetch(rpcUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "sim_fundAccount",
        params: [account.address, 10000000000000000000],
      }),
    });
    console.log("sim_fundAccount:", res.status, await res.text());
  } catch (err) {
    console.log("sim_fundAccount failed (continuing):", String(err));
  }
}

try {
  const balance = await client.getBalance({ address: account.address });
  console.log("Balance:", balance.toString());
} catch (err) {
  console.log("getBalance failed:", String(err));
}

const hash = await client.deployContract({ code, args: [] });
console.log("Deploy tx hash:", hash);
console.log("Explorer tx: https://explorer-studio.genlayer.com/tx/" + hash);

const receipt = await client.waitForTransactionReceipt({ hash });
console.log("Receipt:", JSON.stringify(receipt, (k, v) => (typeof v === "bigint" ? v.toString() : v), 2));
const address =
  receipt?.data?.contract_address ||
  receipt?.data?.contractAddress ||
  receipt?.txDataDecoded?.contractAddress ||
  receipt?.contractAddress;
if (address) {
  console.log("CONTRACT_ADDRESS=" + address);
  console.log("Explorer contract: https://explorer-studio.genlayer.com/address/" + address);
}
