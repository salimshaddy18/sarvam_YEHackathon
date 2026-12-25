/** Asks one of our own Reading Space routes, which then asks Sarvam. */
export async function ask<T>(path: string, body: object): Promise<T> {
  const response = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.problem);
  return result as T;
}
