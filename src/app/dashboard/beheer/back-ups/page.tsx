import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/admin";
import { listBackups } from "@/lib/backup";
import { BEHEER_ICON_PATHS } from "../icons";
import BeheerSubpageHeader from "../BeheerSubpageHeader";
import BackupsPanel from "../BackupsPanel";

export const metadata = { title: "Beheer: back-ups" };

export default async function BeheerBackupsPage() {
  if (!(await isAdmin())) redirect("/dashboard/beheer");

  const backups = await listBackups();

  return (
    <div className="flex flex-col gap-8">
      <BeheerSubpageHeader
        icon={BEHEER_ICON_PATHS.backups}
        color="blue"
        title="Back-ups"
        subtitle="Een veiligheidskopie van alle gegevens, voor als er iets misgaat."
      />
      <BackupsPanel backups={backups} />
    </div>
  );
}
