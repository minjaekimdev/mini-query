/**
 * 렌더링 헬퍼 🎨 (제공 — 수정할 필요 없어요)
 *
 * "상태 → 화면"을 그려주는 함수만 모아둔 파일이에요.
 * 데이터를 어디서 어떻게 가져오는지는 전혀 몰라요 (그건 main.js의 일).
 */
(function () {
  "use strict";

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function makeSpinner() {
    const box = el("div", "state-box loading");
    box.appendChild(el("span", "spinner"));
    box.appendChild(el("span", undefined, "로딩 중…"));
    return box;
  }

  function makeErrorBox(error) {
    const box = el("div", "state-box error");
    box.appendChild(el("strong", undefined, "⚠️ 데이터를 가져오지 못했어요"));
    box.appendChild(el("code", undefined, error && error.message ? error.message : String(error)));
    return box;
  }

  function makeEmpty() {
    return el("div", "state-box empty", "아직 데이터를 가져오지 않았어요.");
  }

  function makePostItem(post, onLike) {
    const row = el("li", "post");
    row.appendChild(el("span", "post-id", "#" + post.id));
    row.appendChild(el("span", "post-title", post.title));
    const likeWrap = el("span", "post-like");
    likeWrap.appendChild(el("span", "like-count", "♥ " + post.likes));
    if (onLike) {
      const btn = el("button", "like-btn", "좋아요");
      btn.addEventListener("click", () => onLike(post.id));
      likeWrap.appendChild(btn);
    }
    row.appendChild(likeWrap);
    return row;
  }

  /**
   * container를 지우고 snapshot에 맞게 다시 그린다.
   * @param {HTMLElement} container
   * @param {{ isLoading?: boolean, error?: unknown, posts?: Array|null, onLike?: ((postId: number) => void) | null }} snapshot
   */
  window.renderList = function (container, snapshot) {
    const options = snapshot || {};
    const isLoading = options.isLoading || false;
    const error = options.error || null;
    const posts = options.posts === undefined ? null : options.posts;
    const onLike = options.onLike || null;

    container.innerHTML = "";

    if (isLoading) return container.appendChild(makeSpinner());
    if (error) return container.appendChild(makeErrorBox(error));
    if (posts === null) return container.appendChild(makeEmpty());
    if (posts.length === 0) return container.appendChild(el("div", "state-box empty", "게시글이 없어요."));

    const list = el("ul", "post-list");
    posts.forEach((p) => list.appendChild(makePostItem(p, onLike)));
    container.appendChild(list);
  };
})();
