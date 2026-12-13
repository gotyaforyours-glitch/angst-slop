import { redirect } from "next/navigation";

type Params = { params: Promise<{ storySlug: string }> };

/** Chapters now live on the story's own page. */
export default async function StoryChaptersRedirect({ params }: Params) {
  const { storySlug } = await params;
  redirect(`/admin/stories/${storySlug}`);
}
