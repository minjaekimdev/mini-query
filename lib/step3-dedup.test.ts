// lib/step3-dedup.test.ts
// 출처: steps/step3-dedup.md — "1단계: in-flight Promise로 dedup" 검증 + 완료 기준 + "레이스 컨디션 재현 데모 힌트"
import { describe, it, expect, vi, afterEach } from "vitest";
import { QueryClient } from "./QueryClient";
import { QueryObserver } from "./QueryObserver";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

afterEach(() => {
  vi.useRealTimers();
});

describe("Step 3: 요청 중복 제거(dedup) & 레이스 컨디션 방지", () => {
  // 검증: 같은 키를 쓰는 <Posts />를 2개 띄우고 Network 탭에서 요청이 1번만 나가는지 확인
  it("같은 키를 쓰는 컴포넌트가 동시에 마운트돼도 queryFn은 1번만 실행된다", async () => {
    const client = new QueryClient();
    const queryFn = vi.fn(async () => {
      await sleep(20);
      return "data";
    });

    const observerA = new QueryObserver(client, { queryKey: ["posts"], queryFn });
    const observerB = new QueryObserver(client, { queryKey: ["posts"], queryFn });

    observerA.subscribe(() => {});
    observerB.subscribe(() => {});

    await vi.waitFor(() => {
      expect(observerA.getResult().status).toBe("success");
    });

    expect(queryFn).toHaveBeenCalledTimes(1);
    expect(observerA.getResult().data).toBe("data");
    expect(observerB.getResult().data).toBe("data");
  });

  // 완료 기준: in-flight Promise가 끝나면 비워져서, 이후 새 요청이 정상적으로 나간다
  it("in-flight 중에는 같은 Promise를 반환하고, 끝나면 새 요청이 나간다", async () => {
    const client = new QueryClient();
    const queryFn = vi.fn(async () => {
      await sleep(20);
      return "data";
    });
    const query = client
      .getQueryCache()
      .build(client, { queryKey: ["posts"], queryFn });

    const p1 = query.fetch();
    const p2 = query.fetch(); // in-flight 중 재호출 → 새 요청 없이 같은 Promise

    expect(await p1).toBe("data");
    expect(await p2).toBe("data");
    expect(queryFn).toHaveBeenCalledTimes(1);

    const p3 = query.fetch(); // in-flight가 비워진 뒤 → 새 요청
    expect(await p3).toBe("data");
    expect(queryFn).toHaveBeenCalledTimes(2);
  });

  // 레이스 컨디션 재현 데모 힌트: "queryFn에 인위적 지연을 주입해서 순서를 뒤집어보세요"
  // 완료 기준: 느린 이전 응답이 빠른 최신 응답을 덮어쓰지 않는다 (세대 카운터로 방어)
  //
  // 가정: 문서 힌트("명시적 refetch/키 변경은 새 세대로 봐야 할 때가 많아요")에 따라
  //       in-flight 중 fetch() 재호출은 새 세대의 요청을 만든다. 본인의 규칙이 다르면 이 테스트를
  //       그 규칙에 맞게 조정하세요 (예: force 옵션 사용).
  it("느린 이전 응답이 빠른 최신 응답을 덮어쓰지 않는다", async () => {
    vi.useFakeTimers();

    // 첫 요청은 느리게(1000ms), 다음 요청은 빠르게(100ms) → 순서 역전 유도
    const delays = [1000, 100];
    const queryFn = vi.fn(async () => {
      const n = queryFn.mock.calls.length; // 호출 순번 (1-based)
      await sleep(delays[n - 1]);
      return `result-${n}`;
    });

    const client = new QueryClient();
    const query = client
      .getQueryCache()
      .build(client, { queryKey: ["search"], queryFn });

    const first = query.fetch(); // 느린 이전 요청 (1000ms)
    await vi.advanceTimersByTimeAsync(50);
    const second = query.fetch(); // 빠른 최신 요청 (100ms)

    await vi.advanceTimersByTimeAsync(100); // 최신 응답 도착 (t=150ms)
    expect(query.state.data).toBe("result-2");

    await vi.advanceTimersByTimeAsync(1000); // 느린 이전 응답이 나중에 도착 (t=1050ms)
    expect(query.state.data).toBe("result-2"); // 덮어쓰면 안 된다

    await Promise.all([first.catch(() => {}), second.catch(() => {})]);
  });
});
