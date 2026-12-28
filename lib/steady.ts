import { unstable_rethrow } from "next/navigation";

/**
 * A server action that answers `failed` when the connection drops. On its own
 * it would throw, and the whole page would make way for the error screen.
 */
export function steady<
  Args extends unknown[],
  Answer,
  const Failed extends Answer,
>(
  action: (...args: Args) => Promise<Answer>,
  failed: (...args: Args) => Failed,
) {
  return (...args: Args): Promise<Answer> =>
    action(...args).catch((error) => {
      // Going to another page also travels as an error.
      unstable_rethrow(error);
      return failed(...args);
    });
}
