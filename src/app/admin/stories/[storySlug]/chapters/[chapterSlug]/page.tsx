import { CmsWorkspace } from "@/components/cms/cms-workspace";

type Params = { params: Promise<{ storySlug: string; chapterSlug: string }> };

export default async function EditChapterPage({ params }: Params) {
  const { storySlug, chapterSlug } = await params;
  return (
    <CmsWorkspace
      view="chapterForm"
      storySlug={storySlug}
      chapterSlug={chapterSlug}
    />
  );
}
