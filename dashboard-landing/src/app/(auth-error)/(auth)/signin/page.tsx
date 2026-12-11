import { Metadata } from "next";

import SignInForm from "@/features/auth/components/SignInForm";

export const metadata: Metadata = {
  title: "SignIn",
  description: "Signin",
};

type SignInPageProps = {
  searchParams: Promise<{ next?: string }>;
};

export default async function SignIn({ searchParams }: SignInPageProps) {
  const { next } = await searchParams;
  const nextPath = next?.startsWith("/") && !next.startsWith("//") ? next : undefined;
  return <SignInForm nextPath={nextPath} />;
}
