import {
  token2022Program,
  associatedTokenProgram,
} from "@solana-program/token-2022";
import { lamports, createClient } from "@solana/kit";
import { solanaRpc, rpcAirdrop } from "@solana/kit-plugin-rpc";
import { generatedPayer, airdropPayer } from "@solana/kit-plugin-signer";

export async function createLocalClient() {
  return createClient()
    .use(generatedPayer())
    .use(
      solanaRpc({
        rpcUrl: "http://localhost:8899",
        rpcSubscriptionsUrl: "ws://localhost:8900",
      }),
    )
    .use(rpcAirdrop())
    .use(airdropPayer(lamports(1_000_000_000n)))
    .use(token2022Program())
    .use(associatedTokenProgram());
}

export type LocalClient = Awaited<ReturnType<typeof createLocalClient>>;
