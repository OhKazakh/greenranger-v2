import { z } from "zod";

// Same rule as the backend: 8 to 72 characters, with a letter and a digit.
// Not used on login, so people with older passwords can still sign in.
// The checklist under the field and the form check both read this one list.
export const PASSWORD_CHECKS = [
  { key: "length", test: (v: string) => v.length >= 8 && v.length <= 72 },
  { key: "letter", test: (v: string) => /\p{L}/u.test(v) },
  { key: "digit", test: (v: string) => /\d/u.test(v) },
] as const;

export const passwordRule = (message: string) =>
  z.string().refine((v) => PASSWORD_CHECKS.every((c) => c.test(v)), message);
