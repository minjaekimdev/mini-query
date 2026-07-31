import { describe, it, expect } from "vitest"; // Jest 사용 시 'vitest' 대신 '@jest/globals'
import { hashKey } from "./utils"; // 실제 파일 경로로 수정해주세요.

describe("hashKey 함수 단위 테스트", () => {
  it("1. 순서가 다른 동일한 객체가 주어져도 같은 해시 문자열을 반환한다 (Determinism)", () => {
    const key1 = ["todos", "list", { page: 1, status: "active" }];
    const key2 = ["todos", "list", { status: "active", page: 1 }];

    expect(hashKey(key1)).toBe(hashKey(key2));
    expect(hashKey(key1)).toBe('["todos","list",{"page":1,"status":"active"}]');
  });

  it("2. 객체 안의 undefined, function, symbol은 키 자체가 제외되어 동일하게 취급된다", () => {
    const keyWithInvalid = [
      "user",
      {
        id: 10,
        temp: undefined,
        fn: () => {},
        sym: Symbol("key"),
      },
    ];
    const keyClean = ["user", { id: 10 }];

    expect(hashKey(keyWithInvalid)).toBe(hashKey(keyClean));
    expect(hashKey(keyWithInvalid)).toBe('["user",{"id":10}]');
  });

  it("3. 배열 내부의 undefined나 function은 JSON 규격에 따라 null로 변환되어 해싱된다", () => {
    const key = ["items", undefined, () => {}, "filter"];

    expect(hashKey(key)).toBe('["items",null,null,"filter"]');
  });

  it("4. 배열 요소의 순서가 다르면 다른 해시 문자열을 반환한다", () => {
    const key1 = ["todos", 1, 2];
    const key2 = ["todos", 2, 1];

    expect(hashKey(key1)).not.toBe(hashKey(key2));
  });

  it("5. 복잡한 깊은 중첩 구조(Deeply Nested)도 완벽하게 정렬 및 직렬화한다", () => {
    const complexKey = [
      "analytics",
      {
        filter: {
          category: ["tech", "design"],
          tags: { z: 10, a: 1 },
        },
        range: { start: "2026-01-01", end: "2026-07-31" },
      },
    ];

    const expectedJSON =
      '["analytics",{"filter":{"category":["tech","design"],"tags":{"a":1,"z":10}},"range":{"end":"2026-07-31","start":"2026-01-01"}}]';

    expect(hashKey(complexKey)).toBe(expectedJSON);
  });

  it("6. 빈 배열이나 빈 객체가 인자로 들어와도 정상적으로 직렬화한다", () => {
    expect(hashKey([])).toBe("[]");
    expect(hashKey(["todos", {}])).toBe('["todos",{}]');
  });

  it("7. 최상위 배열 바로 아래에 undefined, function, symbol이 직접 들어올 경우 null로 변환한다", () => {
    // [undefined, 'a', () => {}, Symbol('test')]
    const key = [undefined, "a", () => {}, Symbol("test")];

    // 직렬화 결과가 [null, "a", null, null] 이 되어야 함
    expect(hashKey(key)).toBe('[null,"a",null,null]');
  });

  it("8. 중첩된 배열 내부의 undefined나 함수도 모두 null로 올바르게 변환한다", () => {
    // ['todos', [undefined, 'nested', () => {}]]
    const key = ["todos", [undefined, "nested", () => {}]];

    expect(hashKey(key)).toBe('["todos",[null,"nested",null]]');
  });

  it("9. 배열 내부 객체 값에 존재하는 undefined는 삭제되고, 배열에 직접 들어간 undefined는 null이 된다", () => {
    // 두 처리 방식(객체 속성은 삭제, 배열 요소는 null 변환)이 혼합된 경우
    const key = [undefined, { id: 1, filter: undefined }, () => {}];

    // undefined(배열) -> null
    // { id: 1, filter: undefined }(객체) -> { id: 1 } (키 삭제)
    // () => {}(배열) -> null
    expect(hashKey(key)).toBe('[null,{"id":1},null]');
  });
});
