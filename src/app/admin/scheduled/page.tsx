import { redirect } from "next/navigation";

/** Folded into the Stories page. */
export default function CmsScheduledRedirect() {
  redirect("/admin/stories?show=scheduled");
}
