import { createHash } from "node:crypto";

export const UNKNOWN_COMMENT_SOURCE_HASH =
  "sha256:0000000000000000000000000000000000000000000000000000000000000000";

export function firstForwardedAddress(value: string | null | undefined) {
  return value?.split(",")[0]?.trim() ?? "";
}

export function hashCommentSource({
  address,
  userAgent,
}: {
  address?: string | null;
  userAgent?: string | null;
}) {
  const sourceAddress = address?.trim() || "unknown-address";
  const agent = userAgent?.trim().slice(0, 300) || "unknown-agent";
  const digest = createHash("sha256")
    .update(`${sourceAddress}\n${agent}`)
    .digest("hex");
  return `sha256:${digest}`;
}
