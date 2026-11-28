'use client';

/** Shown when a page's API call fails, for example an endpoint that is not built yet. */
export default function AppError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <>
      <h1>This page could not load</h1>
      <p className="muted">{error.message}</p>
      <button onClick={() => retry()}>Try again</button>
    </>
  );
}
