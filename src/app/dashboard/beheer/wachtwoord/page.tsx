import { BEHEER_ICON_PATHS } from "../icons";
import BeheerSubpageHeader from "../BeheerSubpageHeader";
import ChangePasswordForm from "../ChangePasswordForm";

export const metadata = { title: "Instellingen: wachtwoord" };

export default function BeheerWachtwoordPage() {
  return (
    <div className="flex flex-col gap-8">
      <BeheerSubpageHeader
        icon={BEHEER_ICON_PATHS.wachtwoord}
        color="blue"
        title="Wachtwoord"
        subtitle="Het wachtwoord waarmee je inlogt."
      />
      <ChangePasswordForm />
    </div>
  );
}
