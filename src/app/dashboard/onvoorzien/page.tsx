import { redirect } from "next/navigation";

/** Overige uitgaven zijn opgegaan in het Huishoudboekje; oude links en bladwijzers komen daar uit. */
export default function OnvoorzienPage() {
  redirect("/dashboard/huishoudboekje");
}
