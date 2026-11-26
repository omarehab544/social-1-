import bcrypt from "bcrypt";

export const Hash = (plainText: string, saltRounds = 12) => bcrypt.hash(plainText, saltRounds);

export const CompareHash = (plainText: string, hashed: string) => bcrypt.compare(plainText, hashed);