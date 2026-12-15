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
      className="flex min-h-screen flex-col items-center justify-center gap-5 bg-gray-50 px-6 text-center dark:bg-gray-900"
    >
      <div className="h-14 w-14 animate-spin rounded-full border-4 border-gray-200 border-t-gray-900 dark:border-gray-700 dark:border-t-white" />
      <p className="text-lg font-semibold text-gray-900 dark:text-white">Abay Garment</p>
      <p className="max-w-xs text-sm text-gray-500 dark:text-gray-400">
        {slow
          ? "Waking up the server. The first visit can take up to a minute, please wait."
          : "Loading..."}
      </p>
    </div>
  );
}
