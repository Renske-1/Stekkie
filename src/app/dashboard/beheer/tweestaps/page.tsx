import { redirect } from "next/navigation";

/** Deze instelling staat nu samen met andere op één pagina; oude links komen daar uit. */
export default function Page() {
  redirect("/dashboard/beheer/beveiliging");
}
