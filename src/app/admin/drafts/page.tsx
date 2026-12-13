import { redirect } from "next/navigation";

/** Folded into the Stories page. */
export default function CmsDraftsRedirect() {
  redirect("/admin/stories?show=drafts");
}
