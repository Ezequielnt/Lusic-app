"use client";

import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";

/**
 * Renders the first `pageSize` items of an already-loaded list and a
 * "Show more" button that reveals the next `pageSize` each time.
 */
export function ShowMore({
  items,
  pageSize = 10,
  className,
}: {
  /** List items (`<li>` elements with keys). */
  items: ReactNode[];
  pageSize?: number;
  className?: string;
}) {
  const [visible, setVisible] = useState(pageSize);
  const remaining = items.length - visible;

  return (
    <div className="flex flex-col gap-6">
      <ul className={className}>{items.slice(0, visible)}</ul>
      {remaining > 0 && (
        <Button
          variant="secondary"
          className="self-center px-6"
          onClick={() => setVisible((count) => count + pageSize)}
        >
          Show more ({Math.min(remaining, pageSize)} of {remaining} left)
        </Button>
      )}
    </div>
  );
}
