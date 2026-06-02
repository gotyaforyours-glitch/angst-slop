import { CmsWorkspace } from "@/components/cms/cms-workspace";

type Params = { params: Promise<{ tagSlug: string }> };

export default async function EditTagPage({ params }: Params) {
  const { tagSlug } = await params;
  return <CmsWorkspace view="tagForm" tagSlug={tagSlug} />;
}
