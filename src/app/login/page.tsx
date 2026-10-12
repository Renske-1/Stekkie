import { getSiteContent } from "@/lib/siteContent";
import LoginForm from "./LoginForm";

export default async function LoginPage() {
  const { signupsOpen } = await getSiteContent();
  return <LoginForm signupsOpen={signupsOpen} />;
}
