export type PublicStoryStatus = "ongoing" | "completed";

export function readableStoryStatus(
  status: string,
  publishedChapterCount: number,
): PublicStoryStatus | undefined {
  if (status === "completed") {
    return "completed";
  }
  if (status === "ongoing") {
    return "ongoing";
  }
  if (status === "draft" && publishedChapterCount > 0) {
    return "ongoing";
  }
  return undefined;
}
