import { CmsWorkspace } from "@/components/cms/cms-workspace";

type Params = { params: Promise<{ seriesSlug: string }> };

export default async function EditSeriesPage({ params }: Params) {
  const { seriesSlug } = await params;
  return <CmsWorkspace view="seriesForm" seriesSlug={seriesSlug} />;
}
