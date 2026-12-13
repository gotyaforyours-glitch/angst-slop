import { CmsWorkspace } from "@/components/cms/cms-workspace";

type Params = { params: Promise<{ storySlug: string }> };

export default async function StoryCommentsPage({ params }: Params) {
  const { storySlug } = await params;
  return <CmsWorkspace view="storyComments" storySlug={storySlug} />;
}
