/** Runs `fn` for every value, at most `concurrency` at a time. A slow value holds up only its own slot. */
export async function mapConcurrent<T>(
  values: T[],
  concurrency: number,
  fn: (value: T, index: number) => Promise<void>,
): Promise<void> {
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(concurrency, values.length) }, async () => {
      while (next < values.length) {
        const index = next++;
        await fn(values[index], index);
      }
    }),
  );
}
