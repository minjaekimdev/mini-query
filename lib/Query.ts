import { QueryKey } from "./utils";

// lib/Query.ts
type QueryStatus = "pending" | "error" | "success";

export interface QueryState<T> {
  status: QueryStatus;
  data: T | undefined; // QUESTION: 왜 T | undefined?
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
    this.queryKey = config.queryKey;
    this.queryHash = config.queryHash;
    this.queryFn = config.queryFn;

    // 초기 state는 status: "pending", isFetching: false 로 시작
    this.state = {
      status: "pending",
      data: undefined,
      error: null,
      isFetching: false,
      dataUpdatedAt: 0,
    };
  }

  // listener에는 React가 내부적으로 만들어서 제공하는 신호 함수
  subscribe(listener: () => void): () => void {
    // observers에 추가하고, 제거하는 cleanup 함수를 반환
    this.observers.push(listener);
    return () => {
      this.observers = this.observers.filter((l) => l !== listener);
    };
  }

  private setState(updater: (prev: QueryState<T>) => QueryState<T>): void {
    // 1) 새 state로 교체 (불변!)
    this.state = updater(this.state);
    // 2) notify()
    this.notify();
  }

  private notify(): void {
    // 모든 listener 호출
    this.observers.forEach((listener) => listener());
  }

  // QUESTION: 얘는 왜 private로 선언안됨?
  async fetch(): Promise<T> {
    // 1) isFetching = true 로 setState
    this.setState((prev) => ({ ...prev, isFetching: true }));
    // 2) queryFn() 실행
    return this.queryFn().then(
      (v) => {
        this.setState((prev) => ({
          ...prev,
          status: "success",
          data: v,
          dataUpdatedAt: Date.now(),
          isFetching: false,
        }));
        return v;
      },
      (e) => {
        this.setState((prev) => ({
          ...prev,
          status: "error",
          error: e,
          dataUpdatedAt: Date.now(),
          isFetching: false,
        }));

        throw new Error(e);
      },
    );

    // 3) 성공: status="success", data, dataUpdatedAt 갱신, isFetching=false

    // 4) 실패: status="error", error, isFetching=false
    // (dedup/레이스 컨디션은 Step 3에서 다루니 지금은 단순하게)
  }
}
