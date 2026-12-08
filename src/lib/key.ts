import { validKey } from "./cmc";
/** The visitor's own CMC key, if they pasted one. Sent per request, never stored on the server. */
export const keyOf = (req: Request) => validKey(req.headers.get("x-cmc-key"));
