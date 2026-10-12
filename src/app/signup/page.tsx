import { getSiteContent } from "@/lib/siteContent";
import SignupForm from "./SignupForm";

export default async function SignupPage() {
  const { signupsOpen } = await getSiteContent();
  return <SignupForm inviteOnly={!signupsOpen} />;
}
