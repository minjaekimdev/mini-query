// lib/utils.ts
export type QueryKey = readonly unknown[];

const INVALID_TYPES = ["undefined", "function"];

// 재귀적으로 객체 키를 정렬하고 유효하지 않은 값을 정리한다.
function sortAndFilter(el: unknown): unknown {
  // key값으로 undefined나 function이 들어오면 제외시킨다.
  if (INVALID_TYPES.includes(typeof el)) {
    return null;
  }

  if (el === null || typeof el !== "object") {
    return el;
  }

  // el이 배열인 경우
  if (Array.isArray(el)) {
    return el.map((item) => {
      if (INVALID_TYPES.includes(typeof item)) {
        return null;
      }
      return sortAndFilter(item);
    });
  }

  // el이 객체인 경우
  // 키를 정렬한뒤, 각 값을 재귀로 다시 검사해서 새 객체를 생성한다.
  const keys = Object.keys(el);
  const sortedKeys = keys.sort((a, b) => a.localeCompare(b));
  const result: Record<string, unknown> = {};

  sortedKeys.forEach((key) => {
    const value = (el as Record<string, unknown>)[key];

    if (!INVALID_TYPES.includes(typeof value)) {
      result[key] = sortAndFilter(value);
    }
  });

  return result;
}

// 배열 queryKey를 결정적 문자열로 변환
// 힌트: JSON.stringify의 replacer로 객체 키를 정렬하면 순서 무관해져요
export function hashKey(queryKey: QueryKey): string {
  // TODO
  // 배열을 재귀적으로 순회하며 queryFn이나 undefined가 키에 섞여 있다면 해당 값을 제외시켜야 한다.
  // 객체 키의 순서만 다른 경우 정렬하여 같은 값으로 취급되어야 한다.
  return JSON.stringify(sortAndFilter(queryKey));
}
