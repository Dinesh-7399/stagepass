import { redirect } from "next/navigation";

type ResetPasswordAliasPageProps = {
  searchParams?: Promise<{ token?: string }>;
};

export default async function ResetPasswordAliasPage({
  searchParams,
}: ResetPasswordAliasPageProps) {
  const params = (await searchParams) ?? {};
  const token = typeof params.token === "string" ? params.token : "";

  if (token) {
    redirect(`/auth/reset-password?token=${encodeURIComponent(token)}`);
  }

  redirect("/auth/reset-password");
}
