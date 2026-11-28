import Link from "next/link";

export function SignInPrompt({ action, returnTo }: { action: string; returnTo: string }) {
  const query = `?next=${encodeURIComponent(returnTo)}`;
  return (
    <p className="text-sm text-zinc-500">
      <Link href={`/sign-in${query}`} className="font-medium text-foreground underline underline-offset-4">
        Sign in
      </Link>{" "}
      or{" "}
      <Link href={`/sign-up${query}`} className="font-medium text-foreground underline underline-offset-4">
        create an account
      </Link>{" "}
      to {action}.
    </p>
  );
}
