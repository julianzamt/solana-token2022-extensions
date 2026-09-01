import { generateKeyPairSigner } from "@solana/kit";
import { LocalClient } from "./create-local-client.js";

// *** For low level calls ***
import {
  getInitializeMintInstruction,
  getMintSize,
  token2022Program,
  TOKEN_2022_PROGRAM_ADDRESS,
} from "@solana-program/token-2022";
import { getCreateAccountInstruction } from "@solana-program/system";

export async function createBaseMint(client: LocalClient) {
  const mint = await generateKeyPairSigner();

  const plan = await client.token2022.instructions.createMint({
    mintAuthority: client.payer,
    newMint: mint,
  });

  await client.sendTransaction([plan]);

  // ****** Low level calls ******

  //   const mintSpace = BigInt(getMintSize());
  //   const mintRent = await client.rpc
  //     .getMinimumBalanceForRentExemption(mintSpace)
  //     .send();

  //   await client.sendTransaction([
  //     getCreateAccountInstruction({
  //       payer: client.payer,
  //       newAccount: mint,
  //       lamports: mintRent,
  //       space: mintSpace,
  //       programAddress: TOKEN_2022_PROGRAM_ADDRESS,
  //     }),
  //     getInitializeMintInstruction({
  //       mint: mint.address,
  //       decimals: 0,
  //       mintAuthority: client.payer.address,
  //       freezeAuthority: client.payer.address,
  //     }),
  //   ]);

  return mint;
}
