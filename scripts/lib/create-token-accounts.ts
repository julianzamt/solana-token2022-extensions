import {
  findAssociatedTokenPda,
  TOKEN_2022_PROGRAM_ADDRESS,
} from "@solana-program/token-2022";
import type { Address } from "@solana/kit";

export async function getAtasForMint(auths: Address[], mint: Address) {
  const atas = await Promise.all(
    auths.map((a) =>
      findAssociatedTokenPda({
        mint,
        owner: a,
        tokenProgram: TOKEN_2022_PROGRAM_ADDRESS,
      }),
    ),
  );

  return atas.map(([a]) => a);
}
