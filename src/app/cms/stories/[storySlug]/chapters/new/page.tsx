import { CmsWorkspace } from "@/components/cms/cms-workspace";

type Params = { params: Promise<{ storySlug: string }> };

export default async function NewChapterPage({ params }: Params) {
  const { storySlug } = await params;
  return <CmsWorkspace view="chapterForm" storySlug={storySlug} />;
}
