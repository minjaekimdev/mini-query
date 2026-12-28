// lib/step6-optimization.test.ts
// 출처: steps/step6-optimization.md — "1단계: structural sharing" 스켈레톤 + "3단계: 측정" 시나리오 + 완료 기준
import { describe, it, expect, vi, afterEach } from "vitest";
import { QueryClient } from "./QueryClient";
import { QueryObserver } from "./QueryObserver";
import { hashKey, replaceEqualDeep } from "./utils";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

afterEach(() => {
  vi.useRealTimers();
});

describe("Step 6: 참조 안정성(structural sharing) & 리렌더 최적화", () => {
  // 완료 기준: replaceEqualDeep가 내용이 같은 부분의 참조를 유지한다 (단위 테스트로 증명)
  it("replaceEqualDeep — 이전 값과 새 값이 깊게 같으면 이전 참조를 반환한다", () => {
    const prev = [{ id: 1, title: "a" }, { id: 2, title: "b" }];
    const next = [{ id: 1, title: "a" }, { id: 2, title: "b" }];

    expect(replaceEqualDeep(prev, next)).toBe(prev);
  });

  // 문서 예시: 이전 [A, B, C] / 새 응답 [A, B', C]
  //   → structural sharing 적용 후: [A(이전참조), B'(새참조), C(이전참조)]
  it("replaceEqualDeep — 바뀌지 않은 부분은 이전 참조를 유지하고 바뀐 부분만 새 참조다", () => {
    const a = { id: 1, title: "a" };
    const b = { id: 2, title: "b" };
    const c = { id: 3, title: "c" };
    const bPrime = { id: 2, title: "b!!" };

    const merged = replaceEqualDeep([a, b, c], [a, bPrime, c]);

    expect(merged[0]).toBe(a); // A 이전 참조 유지
    expect(merged[2]).toBe(c); // C 이전 참조 유지
    expect(merged[1]).not.toBe(b); // B만 새 참조
    expect(merged[1]).toEqual(bPrime);
  });

  it("replaceEqualDeep — 원시값은 next를 그대로 반환한다", () => {
    expect(replaceEqualDeep("a", "b")).toBe("b");
    expect(replaceEqualDeep(1, 2)).toBe(2);
  });

  // 측정 시나리오: 같은 데이터로 background refetch가 일어났을 때 data 참조가 유지되나요?
  // (queryFn은 fetch().json()처럼 매번 새 참조를 반환하지만, 내용이 같으면 참조가 유지돼야 한다)
  it("동일 내용의 refetch 후에도 state.data의 참조가 유지된다", async () => {
    vi.useFakeTimers();

    const payload = [{ id: 1, title: "hello" }];
    const queryFn = vi.fn(async () => JSON.parse(JSON.stringify(payload))); // 매번 새 참조 반환

    const client = new QueryClient();
    const query = client
      .getQueryCache()
      .build(client, { queryKey: ["posts"], queryFn });

    await query.fetch();
    const first = query.state.data;

    await query.fetch(); // in-flight가 비워진 뒤 새 요청 → 새 참조의 동일 내용 응답

    expect(query.state.data).toEqual(first); // 내용은 같고
    expect(query.state.data).toBe(first); // ← structural sharing: 참조도 유지된다
  });

  // 완료 기준: getResult()가 state 미변경 시 동일 참조를 반환한다 (무한 렌더링 없음)
  it("getResult()는 state가 바뀌지 않으면 동일 참조를 반환한다", async () => {
    const client = new QueryClient();
    const queryFn = vi.fn(async () => [{ id: 1 }]);
    const observer = new QueryObserver(client, { queryKey: ["posts"], queryFn });
    observer.subscribe(() => {});

    await vi.waitFor(() => {
      expect(observer.getResult().status).toBe("success");
    });

    const r1 = observer.getResult();
    await sleep(30); // state 변화 없는 시간 경과
    const r2 = observer.getResult();

    expect(r2).toBe(r1);
  });

  // 측정 시나리오: select로 가공한 값이 이전과 같으면(length 그대로) 리렌더되지 않는다
  // → 목록 내용이 바뀌어도 select 결과가 같으면 결과 객체의 참조가 유지돼야 한다
  it("select 결과가 이전과 같으면 getResult()의 참조도 유지된다", async () => {
    vi.useFakeTimers();

    let version = 0;
    const queryFn = vi.fn(async () => [{ id: ++version }]); // 내용은 바뀌지만 length는 항상 1

    const client = new QueryClient();
    const observer = new QueryObserver(client, {
      queryKey: ["posts"],
      queryFn,
      select: (data: Array<{ id: number }>) => data.length,
    });
    observer.subscribe(() => {});

    await vi.advanceTimersByTimeAsync(10);
    const r1 = observer.getResult();

    // 같은 키의 Query를 다시 fetch → data 내용은 바뀌지만 select 결과(1)는 동일
    const query = client.getQueryCache().get(hashKey(["posts"]));
    await query!.fetch();

    const r2 = observer.getResult();

    expect(r2).toBe(r1);
  });
});
