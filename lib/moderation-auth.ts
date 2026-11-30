import { timingSafeEqual } from "node:crypto";

export function isAuthorizedModerationRequest(request: Request): boolean {
  const configuredKey = process.env.MODERATION_API_KEY;

  if (!configuredKey) {
    return false;
  }

  const authorization = request.headers.get("authorization");
  const suppliedKey = authorization?.startsWith("Bearer ")
    ? authorization.slice("Bearer ".length)
    : "";

  const expected = Buffer.from(configuredKey);
  const supplied = Buffer.from(suppliedKey);

  return (
    supplied.length === expected.length &&
    timingSafeEqual(supplied, expected)
  );
}
