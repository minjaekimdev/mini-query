import { QueryCache } from "./QueryCache";
import { hashKey, QueryKey } from "./utils";

// lib/QueryClient.ts
export class QueryClient {
  private queryCache: QueryCache;
  private defaultOptions: {
    queries?: {
      staleTime?: number;
      gcTime?: number;
    };
  };

  constructor(config?: {
    defaultOptions?: { queries?: { staleTime?: number; gcTime?: number } };
  }) {
    // queryCache 생성, defaultOptions 저장 (옵션은 Step 4에서 본격 사용)
    this.queryCache = new QueryCache();
    this.defaultOptions = config?.defaultOptions ?? {};
  }

  getQueryCache(): QueryCache {
    // TODO
    return this.queryCache;
  }

  // 캐시에 있으면 그 데이터를, 없으면 undefined
  getQueryData<T>(queryKey: QueryKey): T | undefined {
    const query = this.queryCache.get(hashKey(queryKey));
    return query?.state.data as T | undefined;
  }
}
