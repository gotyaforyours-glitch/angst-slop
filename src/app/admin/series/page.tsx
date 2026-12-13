import { redirect } from "next/navigation";

/** Folded into the Stories page. */
export default function CmsSeriesRedirect() {
  redirect("/admin/stories");
}
