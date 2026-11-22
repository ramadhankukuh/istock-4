export async function getJson<T>(
  url: string,
  opts: { signal?: AbortSignal; errorMessage: string },
): Promise<T> {
  const response = await fetch(url, {
    signal: opts.signal,
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(opts.errorMessage);
  }

  return (await response.json()) as T;
}
