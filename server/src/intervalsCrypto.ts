import {
  randomBytes,
  createCipheriv,
  createDecipheriv
} from "node:crypto";

function getKey(): Buffer {
  const key = Buffer.from(
    process.env.INTERVALS_ENCRYPTION_KEY ?? "",
    "base64"
  );

  if (key.length !== 32) {
    throw new Error("Invalid Intervals encryption key");
  }

  return key;
}

export function encryptIntervalsToken(token: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", getKey(), iv);

  const encrypted = Buffer.concat([
    cipher.update(token, "utf8"),
    cipher.final()
  ]);

  return [
    iv.toString("base64"),
    cipher.getAuthTag().toString("base64"),
    encrypted.toString("base64")
  ].join(".");
}

export function decryptIntervalsToken(value: string): string {
  const parts = value.split(".");

  if (parts.length !== 3) {
    throw new Error("Invalid encrypted token");
  }

  const [iv, tag, encrypted] = parts;

  const decipher = createDecipheriv(
    "aes-256-gcm",
    getKey(),
    Buffer.from(iv, "base64")
  );

  decipher.setAuthTag(Buffer.from(tag, "base64"));

  return Buffer.concat([
    decipher.update(Buffer.from(encrypted, "base64")),
    decipher.final()
  ]).toString("utf8");
}