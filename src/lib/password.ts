import { z } from "zod";

// Same rule as the backend: 8 to 72 characters, with a letter and a digit.
// Not used on login, so people with older passwords can still sign in.
export const passwordRule = (message: string) =>
  z.string().min(8, message).max(72, message).regex(/\p{L}/u, message).regex(/\d/u, message);
