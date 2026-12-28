// @vitest-environment jsdom
// lib/step5-refetch.test.ts
// 출처: steps/step5-refetch.md — "5단계: 검증" + 완료 기준
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { QueryClient } from "./QueryClient";
import { QueryObserver } from "./QueryObserver";

describe("Step 5: refetch 전략 & 무효화 & 재시도", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  // 검증: invalidateQueries({ queryKey: ["posts"] }) 호출 시 ["posts"]와 ["posts", 1]이 모두 갱신되는지
  it("invalidateQueries가 prefix 부분 일치로 여러 Query를 무효화하고 활성 구독자는 refetch한다", async () => {
    const client = new QueryClient();
    const postsFn = vi.fn(async () => "posts");
    const post1Fn = vi.fn(async () => "post-1");
    const todosFn = vi.fn(async () => "todos");

    const postsObserver = new QueryObserver(client, {
      queryKey: ["posts"],
      queryFn: postsFn,
    });
    const post1Observer = new QueryObserver(client, {
      queryKey: ["posts", 1],
      queryFn: post1Fn,
    });
    const todosObserver = new QueryObserver(client, {
      queryKey: ["todos"], // prefix가 일치하지 않는 키 → 무효화 대상 아님
      queryFn: todosFn,
    });

    postsObserver.subscribe(() => {});
    post1Observer.subscribe(() => {});
    todosObserver.subscribe(() => {});

    await vi.advanceTimersByTimeAsync(10);
    expect(postsFn).toHaveBeenCalledTimes(1);
    expect(post1Fn).toHaveBeenCalledTimes(1);
    expect(todosFn).toHaveBeenCalledTimes(1);

    // 구현이 내부 refetch를 await할 수 있으므로 여기선 await하지 않는다
    void client.invalidateQueries({ queryKey: ["posts"] });
    await vi.advanceTimersByTimeAsync(10);

    // ["posts"]와 ["posts", 1]은 prefix 일치 → 둘 다 refetch
    expect(postsFn).toHaveBeenCalledTimes(2);
    expect(post1Fn).toHaveBeenCalledTimes(2);
    // ["todos"]는 영향 없음
    expect(todosFn).toHaveBeenCalledTimes(1);
  });

  // 검증: 탭을 전환했다 돌아오면 stale Query가 refetch되는지
  // 가정: focus 리스너는 라이브러리 내부(QueryCache 또는 FocusManager)에서 자동 등록된다
  it("탭 복귀(visibilitychange) 시 stale한 활성 Query가 refetch된다", async () => {
    const client = new QueryClient();
    const queryFn = vi.fn(async () => "data");
    const observer = new QueryObserver(client, {
      queryKey: ["posts"],
      queryFn,
      staleTime: 0, // 항상 stale → focus 시 갱신 대상
      refetchOnWindowFocus: true,
    });
    observer.subscribe(() => {});

    await vi.advanceTimersByTimeAsync(10);
    expect(queryFn).toHaveBeenCalledTimes(1);

    // 탭 복귀 시뮬레이션: 문서의 setupFocusListener는 window의 visibilitychange를 듣는다
    Object.defineProperty(document, "visibilityState", {
      value: "visible",
      configurable: true,
    });
    window.dispatchEvent(new Event("visibilitychange"));

    await vi.advanceTimersByTimeAsync(10);
    expect(queryFn).toHaveBeenCalledTimes(2);
  });

  // 검증: queryFn이 2번 실패하고 3번째 성공하도록 만들어서, 1s→2s 간격으로 재시도 후 성공하는지
  it("queryFn이 2번 실패하고 3번째 성공하면 1s→2s 간격으로 재시도 후 성공한다", async () => {
    const client = new QueryClient();
    const queryFn = vi.fn()
      .mockRejectedValueOnce(new Error("fail-1"))
      .mockRejectedValueOnce(new Error("fail-2"))
      .mockResolvedValueOnce("ok");
    const observer = new QueryObserver(client, {
      queryKey: ["posts"],
      queryFn,
      retry: 3,
      retryDelay: (i) => 1000 * 2 ** i, // 문서 기본값: 1000 * 2 ** attemptIndex
    });

    observer.subscribe(() => {});

    await vi.advanceTimersByTimeAsync(0); // 첫 시도 → 실패
    expect(queryFn).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(1000); // 1s 대기 → 2번째 시도 → 실패
    expect(queryFn).toHaveBeenCalledTimes(2);
    // 완료 기준: 재시도 중에는 isFetching: true가 유지된다
    expect(observer.getResult()).toMatchObject({
      isFetching: true,
      status: "pending",
    });

    await vi.advanceTimersByTimeAsync(2000); // 2s 대기 → 3번째 시도 → 성공
    expect(queryFn).toHaveBeenCalledTimes(3);
    expect(observer.getResult()).toMatchObject({
      status: "success",
      data: "ok",
    });
  });

  // 완료 기준: 실패 시 지수 백오프로 N번 재시도하고, 다 실패해야 status: "error"가 된다
  it("모든 재시도가 실패하면 그제서야 status: 'error'가 된다", async () => {
    const client = new QueryClient();
    const queryFn = vi.fn(async () => {
      throw new Error("always-fail");
    });
    const observer = new QueryObserver(client, {
      queryKey: ["posts"],
      queryFn,
      retry: 3,
      retryDelay: (i) => 1000 * 2 ** i,
    });

    observer.subscribe(() => {});

    await vi.advanceTimersByTimeAsync(1000 + 2000 + 4000); // 1s → 2s → 4s 백오프 소진

    expect(queryFn).toHaveBeenCalledTimes(4); // 최초 시도 + 재시도 3번 (문서의 fetchWithRetry 규칙)
    expect(observer.getResult()).toMatchObject({
      status: "error",
      isFetching: false,
    });
  });
});
