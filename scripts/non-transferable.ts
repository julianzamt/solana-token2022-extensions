import { lamports, createClient, generateKeyPairSigner } from "@solana/kit";
import { solanaRpc, rpcAirdrop } from "@solana/kit-plugin-rpc";
import { generatedPayer, airdropPayer } from "@solana/kit-plugin-signer";
import { getCreateAccountInstruction } from "@solana-program/system";
import {
  extension,
  fetchMint,
  fetchToken,
  findAssociatedTokenPda,
  getCreateAssociatedTokenInstructionAsync,
  getInitializeMintInstruction,
  getInitializeNonTransferableMintInstruction,
  getMintSize,
  getMintToCheckedInstruction,
  getTransferCheckedInstruction,
  TOKEN_2022_PROGRAM_ADDRESS,
  getApproveCheckedInstruction,
} from "@solana-program/token-2022";
import { createLocalClient } from "./lib/create-local-client.js";

const client = await createLocalClient();

const mint = await generateKeyPairSigner();
const recipient = await generateKeyPairSigner();

await client.token2022.instructions
  .createMint({
    mintAuthority: client.payer,
    newMint: mint,
    decimals: 0,
    extensions: [{ __kind: "NonTransferable" }],
  })
  .sendTransaction();

// *** Manual Version ***
// const nonTransferableExtension = extension("NonTransferable", {});
// const mintSpace = BigInt(getMintSize([nonTransferableExtension]));
// const mintRent = await client.rpc
//   .getMinimumBalanceForRentExemption(mintSpace)
//   .send();

// await client.sendTransaction([
//   getCreateAccountInstruction({
//     payer: client.payer,
//     newAccount: mint,
//     lamports: mintRent,
//     space: mintSpace,
//     programAddress: TOKEN_2022_PROGRAM_ADDRESS
//   }),
//   getInitializeNonTransferableMintInstruction({
//     mint: mint.address // Mint account that stores the NonTransferable extension.
//   }),
//   getInitializeMintInstruction({
//     mint: mint.address,
//     decimals: 0,
//     mintAuthority: client.payer.address,
//     freezeAuthority: client.payer.address
//   })
// ]);

const [sourceToken] = await findAssociatedTokenPda({
  mint: mint.address,
  owner: client.payer.address,
  tokenProgram: TOKEN_2022_PROGRAM_ADDRESS,
});

const [destinationToken] = await findAssociatedTokenPda({
  mint: mint.address,
  owner: recipient.address,
  tokenProgram: TOKEN_2022_PROGRAM_ADDRESS,
});

await client.sendTransaction([
  await getCreateAssociatedTokenInstructionAsync({
    payer: client.payer,
    mint: mint.address,
    owner: client.payer.address,
  }),
  await getCreateAssociatedTokenInstructionAsync({
    payer: client.payer,
    mint: mint.address,
    owner: recipient.address,
  }),
  getMintToCheckedInstruction({
    mint: mint.address,
    token: sourceToken,
    mintAuthority: client.payer,
    amount: 1n,
    decimals: 0,
  }),
]);

try {
  await client.sendTransaction([
    getTransferCheckedInstruction({
      source: sourceToken, // Token account sending the transfer.
      mint: mint.address, // Mint with the non-transferable configuration.
      destination: destinationToken, // Token account receiving the transfer.
      authority: client.payer, // Signer approving the transfer.
      amount: 1n, // Token amount in base units.
      decimals: 0, // Decimals defined on the mint.
    }),
  ]);
} catch (error) {
  console.error(
    "Transfer failed as expected:",
    (error as any).cause.context.logs,
  );
}

await client.sendTransaction([
  getMintToCheckedInstruction({
    mint: mint.address,
    token: destinationToken,
    mintAuthority: client.payer,
    amount: 1n,
    decimals: 0,
  }),
]);

await client.sendTransaction([
  getApproveCheckedInstruction({
    amount: 1n,
    decimals: 0,
    delegate: recipient.address,
    mint: mint.address,
    owner: client.payer.address,
    source: sourceToken,
  }),
]);

try {
  await client.sendTransaction([
    getTransferCheckedInstruction({
      source: sourceToken, // Token account sending the transfer.
      mint: mint.address, // Mint with the non-transferable configuration.
      destination: destinationToken, // Token account receiving the transfer.
      authority: recipient, // Signer approving the transfer.
      amount: 1n, // Token amount in base units.
      decimals: 0, // Decimals defined on the mint.
    }),
  ]);
} catch (error) {
  
  console.error(
    "Approved transfer also failed as expected:",
    (error as any).cause.context.logs,
  );
}

const mintAccount = await fetchMint(client.rpc, mint.address);
const sourceTokenAccount = await fetchToken(client.rpc, sourceToken);
const destinationTokenAcc = await fetchToken(client.rpc, destinationToken);

console.log("Mint Address:", mint.address);
console.log("Mint Extensions:", mintAccount.data.extensions);
console.dir({ sourceTokenAccount }, { depth: null });
console.dir({ destinationTokenAcc }, { depth: null });
