// lib/step4-cache.test.ts
// 출처: steps/step4-cache.md — "4단계: 검증 시나리오"
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { QueryClient } from "./QueryClient";
import { QueryObserver } from "./QueryObserver";

describe("Step 4: 캐싱 — staleTime & gcTime", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  // 시나리오 1: fresh 캐시 재사용 — staleTime: 5000으로 두고 unmount → 즉시 remount하면 요청이 안 나가야 함
  it("staleTime 안에서 remount하면 네트워크 요청 없이 캐시가 재사용된다", async () => {
    const client = new QueryClient();
    const queryFn = vi.fn(async () => "data");
    const options = { queryKey: ["posts"], queryFn, staleTime: 5000 };

    const first = new QueryObserver(client, options);
    const unsubFirst = first.subscribe(() => {});
    await vi.advanceTimersByTimeAsync(10);
    expect(queryFn).toHaveBeenCalledTimes(1);
    unsubFirst();

    // unmount → 즉시 remount
    const second = new QueryObserver(client, { ...options, queryFn });
    const unsubSecond = second.subscribe(() => {});
    await vi.advanceTimersByTimeAsync(10);

    expect(queryFn).toHaveBeenCalledTimes(1); // 네트워크 요청 안 나감
    expect(second.getResult()).toMatchObject({
      status: "success",
      data: "data",
    });
    unsubSecond();
  });

  // 시나리오 2: stale 백그라운드 갱신 — staleTime: 0으로 두고 remount하면 캐시가 즉시 보이면서(빈 화면 없음) 갱신됨
  // 완료 기준: 백그라운드 갱신 중 status는 success, isFetching은 true다 (둘이 분리됨)
  it("stale 상태에서 remount하면 캐시를 먼저 보여주고 백그라운드에서 갱신한다", async () => {
    const client = new QueryClient();
    let version = 0;
    const queryFn = vi.fn(async () => `v${++version}`);
    const options = { queryKey: ["posts"], queryFn, staleTime: 0 };

    const first = new QueryObserver(client, options);
    const unsubFirst = first.subscribe(() => {});
    await vi.advanceTimersByTimeAsync(10);
    expect(first.getResult()).toMatchObject({ status: "success", data: "v1" });
    unsubFirst();

    // stale 상태에서 remount
    const second = new QueryObserver(client, { ...options, queryFn });
    const unsubSecond = second.subscribe(() => {});

    // 응답을 기다리기 전에도: 빈 화면/스피너 없이 캐시 data가 즉시 보여야 한다
    // (stale이어도 data는 유지된 채 isFetching만 true — fetch()가 data를 비우지 않는다)
    expect(second.getResult()).toMatchObject({
      status: "success",
      data: "v1",
      isFetching: true,
    });

    await vi.advanceTimersByTimeAsync(10);
    expect(second.getResult()).toMatchObject({
      status: "success",
      data: "v2",
      isFetching: false,
    });
    unsubSecond();
  });

  // 시나리오 3-1: GC — gcTime: 3000으로 두고 모든 구독 해제 → 3초 후 cache.getAll()에서 사라짐
  it("마지막 구독자가 사라지고 gcTime이 지나면 Query가 캐시에서 제거된다", async () => {
    const client = new QueryClient();
    const queryFn = vi.fn(async () => "data");
    const observer = new QueryObserver(client, {
      queryKey: ["posts"],
      queryFn,
      gcTime: 3000,
    });

    const unsubscribe = observer.subscribe(() => {});
    await vi.advanceTimersByTimeAsync(10);
    expect(client.getQueryCache().getAll().length).toBe(1);

    unsubscribe();
    await vi.advanceTimersByTimeAsync(3000);

    expect(client.getQueryCache().getAll().length).toBe(0);
  });

  // 시나리오 3-2: gcTime 안에 remount하면 유지됨
  it("gcTime 안에 새 구독자가 생기면 GC 타이머가 취소되어 캐시가 유지된다", async () => {
    const client = new QueryClient();
    const queryFn = vi.fn(async () => "data");
    const options = { queryKey: ["posts"], queryFn, gcTime: 3000 };

    const first = new QueryObserver(client, options);
    const unsubFirst = first.subscribe(() => {});
    await vi.advanceTimersByTimeAsync(10);
    unsubFirst();

    await vi.advanceTimersByTimeAsync(1000); // gcTime(3000) 안에 remount
    const second = new QueryObserver(client, { ...options, queryFn });
    const unsubSecond = second.subscribe(() => {});

    await vi.advanceTimersByTimeAsync(3000); // 원래 타이머가 발화했을 시간이 지나도

    expect(client.getQueryCache().getAll().length).toBe(1);
    unsubSecond();
  });
});
