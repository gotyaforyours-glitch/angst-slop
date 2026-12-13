import { CmsWorkspace, type StoriesFilter } from "@/components/cms/cms-workspace";

type Props = { searchParams: Promise<{ show?: string }> };

export default async function CmsStoriesPage({ searchParams }: Props) {
  const { show } = await searchParams;
  const filter: StoriesFilter =
    show === "drafts" || show === "scheduled" ? show : "all";
  return <CmsWorkspace view="stories" show={filter} />;
}
