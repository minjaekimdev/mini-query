import type { QueryKey } from "./utils";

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

  constructor(config: {
    queryKey: QueryKey;
    queryHash: string;
    queryFn: () => Promise<T>;
  }) {
    // 초기 state는 status: "pending", isFetching: false 로 시작
    this.queryKey = config.queryKey;
    this.queryHash = config.queryHash;
    this.queryFn = config.queryFn;
    this.state = {
      status: "pending",
      data: undefined,
      error: undefined,
      isFetching: false,
      dataUpdatedAt: Date.now(),
    };
  }

  // fetch로 가져오고, setState로 기억하고, notify로 알리고, subscribe로 알림을 신청받는다
  // 구독자를 명단에 올리는 함수
  subscribe(listener: () => void): () => void {
    // observers에 추가하고, 제거하는 cleanup 함수를 반환
    this.observers.push(listener);
    return () => {
      this.observers.forEach((item, idx) => {
        if (item === listener) {
          this.observers.splice(idx, 1);
        }
      });
    }
  }

  // fetch가 데이터를 가져오고 난 다음, Query의 state를 이에 맞춰 업데이트하는 함수
  private setState(updater: (prev: QueryState<T>) => QueryState<T>): void {
    // 1) 새 state로 교체 (불변!)
    this.state = updater(this.state);
    // 2) notify()
    this.notify();
  }

  // state가 바뀌었음을 모든 구독자에게 알리는 함수
  private notify(): void {
    // 모든 listener 호출
    this.observers.forEach((func) => func());
  }

  async fetch(): Promise<T> {
    // 1) isFetching = true 로 setState
    this.setState((prev) => prev.isFetching = true);
    // 2) queryFn() 실행
    const res = await this.queryFn();
    
    // 3) 성공: status="success", data, dataUpdatedAt 갱신, isFetching=false
    this.status = "success"
    
    // 4) 실패: status="error", error, isFetching=false
    // (dedup/레이스 컨디션은 Step 3에서 다루니 지금은 단순하게)
  }
}
