/**
 * Helper to safely extract string values from express request query or params.
 * Prevents type errors with string | string[] | ParsedQs | ParsedQs[] | undefined.
 */
export const qs = (v: unknown, fallback = ""): string => {
    if (typeof v === "string") return v;
    if (Array.isArray(v) && typeof v[0] === "string") return v[0];
    return fallback;
};
