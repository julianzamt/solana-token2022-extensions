import { createSolanaRpc } from "@solana/kit";

const rpc = createSolanaRpc("http://127.0.0.1:8899");

const slot = await rpc.getSlot().send();

console.log("Current slot:", slot);