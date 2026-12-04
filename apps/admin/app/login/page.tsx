import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SITE_NAME } from "@tk/db/pure";
import { getAdminSession } from "@/lib/auth";
import { LoginForm } from "./LoginForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Login" };

export default async function LoginPage() {
  if (await getAdminSession()) redirect("/");
  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow">
        <h1 className="text-xl font-bold">{SITE_NAME}</h1>
        <p className="mb-6 text-sm text-gray-500">Admin sign in</p>
        <LoginForm />
      </div>
    </div>
  );
}
