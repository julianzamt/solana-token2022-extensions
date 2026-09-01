import { generateKeyPairSigner, unwrapOption } from "@solana/kit";
import {
  AuthorityType,
  fetchToken,
  getSetAuthorityInstruction,
  isExtension,
  TOKEN_2022_PROGRAM_ADDRESS,
} from "@solana-program/token-2022";
import { createLocalClient } from "./lib/create-local-client.js";
import { createBaseMint } from "./lib/create-base-mint.js";

// A Token account created through AssociatedToken uses immutable owner by default

const client = await createLocalClient();
const mint = await createBaseMint(client);

const newOwner = await generateKeyPairSigner();

await client.associatedToken.instructions
  .createAssociatedTokenIdempotent({
    mint: mint.address,
    owner: client.payer.address,
    tokenProgram: TOKEN_2022_PROGRAM_ADDRESS,
  })
  .sendTransaction();

const ata = await client.associatedToken.pdas.associatedToken({
  mint: mint.address,
  owner: client.payer.address,
  tokenProgram: TOKEN_2022_PROGRAM_ADDRESS,
});

const token = await fetchToken(client.rpc, ata[0]);

console.dir(token, { depth: null });

let failure: string | undefined;
try {
  await client.sendTransaction([
    getSetAuthorityInstruction({
      owned: ata[0], // Token account whose authority is being updated.
      owner: client.payer, // Current token account owner signing the instruction.
      authorityType: AuthorityType.AccountOwner, // Account authority field to change.
      newAuthority: newOwner.address, // New token account owner to set.
    }),
  ]);
} catch (error) {
  failure = (error as any).cause.context.logs;
}
if (!failure) {
  throw new Error("Expected the owner change to fail");
}

const immutableOwnerExtensionState = (
  unwrapOption(token.data.extensions) ?? []
).find((item) => isExtension("ImmutableOwner", item));

console.log("Mint Address:", mint.address);
console.log("Token Account:", ata[0]);
console.log("ImmutableOwner Extension:", immutableOwnerExtensionState);
console.log("SetAuthority Failure:", failure);
