// lib/step1-observer.test.ts
// 출처: steps/step1-observer.md — "6단계: React 없이 검증하기" 예시 코드 + 검증 포인트
import { describe, it, expect, vi } from "vitest";
import { QueryClient } from "./QueryClient";
import { QueryObserver } from "./QueryObserver";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe("Step 1: 옵저버 골격 — React 없이 동작하는 코어", () => {
  // playground.ts의 기대 동작:
  // 🌐 실제 fetch 실행!
  // 🔔 알림: { isFetching: true, status: "pending", ... }
  // 🔔 알림: { status: "success", data: [...], isFetching: false }
  it("subscribe하면 fetch가 진행되고, 상태 변화마다 listener가 호출된다", async () => {
    const client = new QueryClient();
    const queryFn = vi.fn(async () => {
      await sleep(20);
      return [{ id: 1, title: "hello" }];
    });
    const observer = new QueryObserver(client, { queryKey: ["posts"], queryFn });

    const states: Array<ReturnType<typeof observer.getResult>> = [];
    const unsubscribe = observer.subscribe(() => {
      states.push(observer.getResult());
    });

    await vi.waitFor(() => {
      expect(observer.getResult().status).toBe("success");
    });

    // 첫 알림: fetch 시작
    expect(states[0]).toMatchObject({ isFetching: true, status: "pending" });
    // 마지막 알림: 성공
    expect(states[states.length - 1]).toMatchObject({
      status: "success",
      isFetching: false,
      data: [{ id: 1, title: "hello" }],
    });

    unsubscribe();
  });

  // 검증 포인트: 같은 queryKey를 쓰는 두 Observer가 같은 Query 인스턴스를 공유하나요?
  //
  // 검증 포인트(관찰 과제): 같은 키로 Observer를 2개 만들면 queryFn(🌐)이 몇 번 찍히나요?
  //   → 지금 단순 구현에서는 2번 찍힐 수 있어요. 이 관찰이 Step 3(dedup)의 출발점이며,
  //     Step 3 이후에는 step3-dedup.test.ts에서 "1번"을 검증해요.
  it("같은 키로 만든 두 Observer는 같은 Query 인스턴스를 공유한다 (getAll().length === 1)", async () => {
    const client = new QueryClient();
    const queryFn = vi.fn(async () => [{ id: 1 }]);

    const observerA = new QueryObserver(client, { queryKey: ["posts"], queryFn });
    const observerB = new QueryObserver(client, { queryKey: ["posts"], queryFn });

    const unsubA = observerA.subscribe(() => {});
    const unsubB = observerB.subscribe(() => {});

    await vi.waitFor(() => {
      expect(observerA.getResult().status).toBe("success");
    });

    expect(client.getQueryCache().getAll().length).toBe(1);

    unsubA();
    unsubB();
  });

  // 검증 포인트: unsubscribe() 후에는 알림이 더 이상 안 오나요?
  it("unsubscribe() 호출 후에는 listener가 더 이상 호출되지 않는다", async () => {
    const client = new QueryClient();
    const queryFn = vi.fn(async () => "data");
    const observer = new QueryObserver(client, { queryKey: ["posts"], queryFn });

    const listener = vi.fn();
    const unsubscribe = observer.subscribe(listener);
    unsubscribe();

    const callsAfterUnsubscribe = listener.mock.calls.length;
    await sleep(50);

    expect(listener).toHaveBeenCalledTimes(callsAfterUnsubscribe);
  });
});
