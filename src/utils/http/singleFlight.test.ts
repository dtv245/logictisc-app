import { describe, expect, it } from "vitest";

import { type ActivePromiseRef, runSingleFlight } from "@/utils/http/singleFlight";

describe("singleFlight", () => {
  it("deduplicates concurrent calls and executes action only once", async () => {
    const ref: ActivePromiseRef<number> = { current: null };
    let executionCount = 0;

    const runAction = () =>
      runSingleFlight(ref, async () => {
        executionCount += 1;
        await new Promise((resolve) => setTimeout(resolve, 20));
        return 42;
      });

    const [res1, res2, res3] = await Promise.all([
      runAction(),
      runAction(),
      runAction(),
    ]);

    expect(res1).toBe(42);
    expect(res2).toBe(42);
    expect(res3).toBe(42);
    expect(executionCount).toBe(1);
    expect(ref.current).toBeNull();
  });

  it("allows subsequent executions after the previous promise finishes", async () => {
    const ref: ActivePromiseRef<string> = { current: null };
    let counter = 0;

    const runAction = () =>
      runSingleFlight(ref, async () => {
        counter += 1;
        return `result-${counter}`;
      });

    const first = await runAction();
    const second = await runAction();

    expect(first).toBe("result-1");
    expect(second).toBe("result-2");
    expect(counter).toBe(2);
  });
});
