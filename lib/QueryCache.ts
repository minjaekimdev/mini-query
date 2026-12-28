import type { QueryClient } from "./QueryClient";
import { Query } from "./Query";
import { hashKey, QueryKey } from "./utils";

// lib/QueryCache.ts
export class QueryCache {
  private queries = new Map<string, Query<any>>();

  // queryHash로 기존 Query를 찾고, 없으면 만들어서 등록한 뒤 반환
  build<T>(
    client: QueryClient,
    options: { queryKey: QueryKey; queryFn: () => Promise<T> },
  ): Query<T> {
    // TODO: get-or-create 패턴
    const { queryKey, queryFn } = options;

    const queryHash = hashKey(queryKey);

    const existing = this.queries.get(queryHash);
    if (existing) {
      return existing;
    }

    const query = new Query({ queryKey, queryHash, queryFn });
    this.queries.set(queryHash, query);

    return query;
  }

  get(queryHash: string): Query | undefined {
    // TODO
    return this.queries.get(queryHash);
  }

  getAll(): Query[] {
    // TODO (디버깅/검증용)
    return Array.from(this.queries.values());
  }
}
