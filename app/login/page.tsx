import { getLogoUrl } from "@/lib/brand";
import { LoginForm } from "@/components/LoginForm";

export default function LoginPage() {
  return <LoginForm logoUrl={getLogoUrl()} />;
}
