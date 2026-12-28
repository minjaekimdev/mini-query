// @vitest-environment jsdom
// lib/step2-react.test.tsx
// 출처: steps/step2-react.md — "3단계: 데모 앱으로 검증" 예시 코드 + 검증 포인트 + 완료 기준
import React from "react";
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { QueryClient } from "./QueryClient";
import { QueryClientProvider } from "./QueryClientProvider";
import { useQuery } from "./useQuery";

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const POSTS = [{ id: 1, title: "hello" }];

// 문서의 데모 앱 예시 컴포넌트
function Posts() {
  const { data, status, isFetching } = useQuery<{ id: number; title: string }>({
    queryKey: ["posts"],
    queryFn: () => sleep(20).then(() => POSTS),
  });
  if (status === "pending") return <p>로딩…</p>;
  if (status === "error") return <p>에러</p>;
  return (
    <ul>
      {isFetching && <span>갱신중</span>}
      {data.map((p) => (
        <li key={p.id}>{p.title}</li>
      ))}
    </ul>
  );
}

afterEach(cleanup);

describe("Step 2: React 연동 — useQuery & useSyncExternalStore", () => {
  // 검증 포인트: 로딩 → 성공으로 화면이 자동 전환되나요?
  it("로딩 → 성공으로 화면이 자동 전환된다", async () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <Posts />
      </QueryClientProvider>
    );

    expect(screen.getByText("로딩…")).toBeTruthy();
    expect(await screen.findByText("hello")).toBeTruthy();
  });

  // 검증 포인트: <Posts />가 2개인데 화면 두 곳이 동시에 같은 데이터로 갱신되나요? (= 같은 Query 공유)
  it("같은 키를 쓰는 컴포넌트 2개가 같은 데이터로 동기화된다", async () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <Posts />
        <Posts />
      </QueryClientProvider>
    );

    // 두 컴포넌트 모두 데이터 도착 후 같은 내용을 렌더한다
    const items = await screen.findAllByText("hello");
    expect(items.length).toBe(2);
  });

  // 완료 기준: QueryClientProvider 없이 useQuery를 쓰면 명확한 에러가 난다
  // (문서: 에러 throw "Provider로 감싸세요" → 에러 메시지에 Provider가 언급되는지 확인)
  it("Provider 없이 useQuery를 쓰면 에러를 던진다", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});

    expect(() => render(<Posts />)).toThrow(/Provider/i);

    spy.mockRestore();
  });

  // 완료 기준: getSnapshot(=getResult)이 동일 참조를 반환해서 무한 렌더링이 없다
  it("state 안정화 후에는 불필요한 리렌더가 없다 (무한 렌더링 아님)", async () => {
    let renderCount = 0;

    function CountingPosts() {
      renderCount++;
      const { data, status } = useQuery<{ id: number; title: string }>({
        queryKey: ["posts"],
        queryFn: () => sleep(20).then(() => POSTS),
      });
      if (status === "pending") return <p>로딩…</p>;
      return <p>{data[0].title}</p>;
    }

    render(
      <QueryClientProvider client={new QueryClient()}>
        <CountingPosts />
      </QueryClientProvider>
    );

    await screen.findByText("hello");
    await sleep(50); // 상태 안정화 대기

    // getSnapshot이 매번 새 객체를 반환하면 무한 루프 → renderCount가 수백 번씩 늘어난다
    expect(renderCount).toBeLessThan(10);
  });
});
