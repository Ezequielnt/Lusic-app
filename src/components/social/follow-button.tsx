"use client";

import { useOptimistic, useState, useTransition } from "react";
import { setFollowing } from "@/lib/actions/social";
import { Button } from "@/components/ui/button";

export function FollowButton({ userId, initialFollowing }: { userId: string; initialFollowing: boolean }) {
  const [following, setOptimisticFollowing] = useOptimistic(initialFollowing);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function toggle() {
    const next = !following;
    setError(null);
    startTransition(async () => {
      setOptimisticFollowing(next);
      const result = await setFollowing(userId, next);
      if (!result.ok) setError(result.error);
    });
  }

  return (
    <div className="flex flex-col items-center gap-1 sm:items-start">
      <Button
        variant={following ? "secondary" : "primary"}
        className="h-9 min-w-28 px-4"
        onClick={toggle}
        disabled={pending}
        aria-pressed={following}
      >
        {following ? "Following" : "Follow"}
      </Button>
      {error && (
        <p role="alert" className="text-xs text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
