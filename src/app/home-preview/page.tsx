import { redirect } from "next/navigation";

/** The preview became the real Today page. */
export default function HomePreviewPage() {
  redirect("/dashboard");
}
