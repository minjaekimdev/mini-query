// lib/Query.ts
type QueryStatus = "pending" | "error" | "success";

interface QueryState<T> {
  status: QueryStatus;
  data: T | undefined;
  error: unknown;
  isFetching: boolean;
  dataUpdatedAt: number;
}

export class Query<T = unknown> {
  queryKey: QueryKey;
  queryHash: string;
  state: QueryState<T>;
  private observers: Array<() => void> = []; // listener(콜백) 목록
  private queryFn: () => Promise<T>;

  constructor(config: { queryKey: QueryKey; queryHash: string; queryFn: () => Promise<T> }) {
    // 초기 state는 status: "pending", isFetching: false 로 시작
  }

  subscribe(listener: () => void): () => void {
    // observers에 추가하고, 제거하는 cleanup 함수를 반환
  }

  private setState(updater: (prev: QueryState<T>) => QueryState<T>): void {
    // 1) 새 state로 교체 (불변!)
    // 2) notify()
  }

  private notify(): void {
    // 모든 listener 호출
  }

  async fetch(): Promise<T> {
    // 1) isFetching = true 로 setState
    // 2) queryFn() 실행
    // 3) 성공: status="success", data, dataUpdatedAt 갱신, isFetching=false
    // 4) 실패: status="error", error, isFetching=false
    // (dedup/레이스 컨디션은 Step 3에서 다루니 지금은 단순하게)
  }
}