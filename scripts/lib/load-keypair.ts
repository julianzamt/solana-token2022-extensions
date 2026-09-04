import { readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";

import { createKeyPairSignerFromBytes } from "@solana/kit";

export async function loadKeypair(path: string) {
  const resolvedPath = path === "~"
    ? homedir()
    : path.startsWith("~/")
      ? join(homedir(), path.slice(2))
      : path;

  const contents = await readFile(resolvedPath, "utf8");
  const secretKey: unknown = JSON.parse(contents);

  if (
    !Array.isArray(secretKey) ||
    secretKey.length !== 64 ||
    !secretKey.every(
      (byte) => Number.isInteger(byte) && byte >= 0 && byte <= 255,
    )
  ) {
    throw new Error(
      `Invalid Solana keypair file at ${resolvedPath}: expected an array of 64 bytes`,
    );
  }

  return createKeyPairSignerFromBytes(Uint8Array.from(secretKey));
}
