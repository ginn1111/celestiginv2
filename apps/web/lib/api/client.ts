import createClient from "openapi-fetch";
import type { paths } from "./schema";

// Same-origin /api/*; types come from the generated schema, never by hand.
export const api = createClient<paths>();
