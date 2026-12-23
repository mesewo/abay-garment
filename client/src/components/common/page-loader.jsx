import { useEffect, useState } from "react";

/**
 * Full-page loader shown while the first auth check runs. On free hosting the
 * API can need up to a minute to wake up, so a hint appears after a few seconds.
 */
export default function PageLoader() {
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 6000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-screen flex-col items-center justify-center gap-5 bg-background px-6 text-center"
    >
      <p className="font-display text-5xl text-primary">አባይ</p>
      <div className="tilet w-40 animate-pulse motion-reduce:animate-none" />
      <p className="max-w-xs text-sm text-muted-foreground">
        {slow
          ? "Waking up the server. The first visit can take up to a minute, please wait."
          : "Loading..."}
      </p>
    </div>
  );
}
