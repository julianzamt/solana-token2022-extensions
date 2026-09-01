import { generateKeyPairSigner, unwrapOption } from "@solana/kit";
import { getCreateAccountInstruction } from "@solana-program/system";
import {
  AuthorityType,
  extension,
  fetchToken,
  getInitializeAccountInstruction,
  getInitializeImmutableOwnerInstruction,
  getSetAuthorityInstruction,
  getTokenSize,
  isExtension,
  TOKEN_2022_PROGRAM_ADDRESS,
} from "@solana-program/token-2022";
import { createLocalClient } from "./lib/create-local-client.js";
import { createBaseMint } from "./lib/create-base-mint.js";

const client = await createLocalClient();
const mint = await createBaseMint(client);

const tokenAccount = await generateKeyPairSigner();
const newOwner = await generateKeyPairSigner();

// *** Transaction plan doesn't work on @solana-program/token-2022@0.16.0,
// doesn't add the getInitializeImmutableOwnerInstruction ***

// const plan = await client.token2022.instructions.createToken({
//   mint: mint.address,
//   newToken: tokenAccount,
//   owner: client.payer,
//   extensions: [
//     {
//       __kind: "ImmutableOwner",
//     },
//   ],
// });
// await client.sendTransaction([plan]);

const immutableOwnerExtension = extension("ImmutableOwner", {});
const tokenSpace = BigInt(getTokenSize([immutableOwnerExtension]));
const tokenRent = await client.rpc
  .getMinimumBalanceForRentExemption(tokenSpace)
  .send();

await client.sendTransaction([
  getCreateAccountInstruction({
    payer: client.payer, // Account funding the new token account.
    newAccount: tokenAccount, // New token account to create.
    lamports: tokenRent, // Lamports funding the token account rent.
    space: tokenSpace, // Account size in bytes for the token account plus ImmutableOwner.
    programAddress: TOKEN_2022_PROGRAM_ADDRESS, // Program that owns the token account.
  }),
  getInitializeImmutableOwnerInstruction({
    account: tokenAccount.address, // Token account that stores the ImmutableOwner extension.
  }),
  getInitializeAccountInstruction({
    account: tokenAccount.address, // Token account to initialize.
    mint: mint.address, // Mint for the token account.
    owner: client.payer.address, // Owner of the token account.
  }),
]);

let failure: string | undefined;
try {
  await client.sendTransaction([
    getSetAuthorityInstruction({
      owned: tokenAccount.address, // Token account whose authority is being updated.
      owner: client.payer, // Current token account owner signing the instruction.
      authorityType: AuthorityType.AccountOwner, // Account authority field to change.
      newAuthority: newOwner.address, // New token account owner to set.
    }),
  ]);
} catch (error) {
  if (error instanceof Error) {
    console.log((error as any).cause.context.logs);
  }
  failure = String(error);
}
if (!failure) {
  throw new Error("Expected the owner change to fail");
}

const token = await fetchToken(client.rpc, tokenAccount.address);
const immutableOwnerExtensionState = (
  unwrapOption(token.data.extensions) ?? []
).find((item) => isExtension("ImmutableOwner", item));

console.log("Mint Address:", mint.address);
console.log("Token Account:", tokenAccount.address);
console.log("ImmutableOwner Extension:", immutableOwnerExtensionState);
console.log("SetAuthority Failure:", failure);
