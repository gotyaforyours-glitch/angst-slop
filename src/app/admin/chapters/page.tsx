import { redirect } from "next/navigation";

/** Folded into the Stories page. */
export default function CmsChaptersRedirect() {
  redirect("/admin/stories");
}
