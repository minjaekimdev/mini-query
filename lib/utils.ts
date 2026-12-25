// lib/utils.ts
export type QueryKey = readonly unknown[];

function isNotObject(target: any): boolean {
  return typeof target !== "object" || Array.isArray(target) || !target;
}

// 배열 queryKey를 결정적 문자열로 변환
// 힌트: JSON.stringify의 replacer로 객체 키를 정렬하면 순서 무관해져요
export function hashKey(queryKey: QueryKey): string {
  // TODO
  // queryKey에는 직렬화가 불가능한 함수(queryFn)나 undefined가 들어올 수도 있다.
  return JSON.stringify(queryKey, (key, value) => {
    if (isNotObject(value)) {
      return value;
    }

    return Object.fromEntries(
      Object.entries(value).sort((a, b) => a[0].localeCompare(b[0])),
    );
  });
}
