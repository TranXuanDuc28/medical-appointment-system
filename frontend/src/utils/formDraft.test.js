import { FormDraft, bindDraftOwner, clearAllDrafts, DRAFT_TTL_MS } from "./formDraft";

let owner;
beforeEach(() => { localStorage.clear(); sessionStorage.clear(); owner = 5; bindDraftOwner(() => owner); });

const open = (values = { a: "" }, id = 1) => { const d = new FormDraft("exam"); return { d, restored: d.start(id, values) }; };

test("keeps typed content and gives it back on reopen", () => {
  open().d.keep({ a: "Đau gối" });
  expect(open().restored.data).toEqual({ a: "Đau gối" });
});

test("is not shared with another account or another record", () => {
  open().d.keep({ a: "x" });
  expect(open({ a: "" }, 2).restored).toBeNull();
  owner = 6;
  expect(open().restored).toBeNull();
});

test("drops the draft when content returns to the start, is discarded, saved or logged out", () => {
  open().d.keep({ a: "x" });
  open().d.keep({ a: "" });
  expect(localStorage.length).toBe(0);
  const first = open();
  first.d.keep({ a: "y" });
  expect(first.d.discard()).toEqual({ a: "" });
  first.d.keep({ a: "z" });
  first.d.clear();
  first.d.keep({ a: "ignored after clear" });
  expect(localStorage.length).toBe(0);
  open().d.keep({ a: "x" });
  clearAllDrafts();
  expect(localStorage.length).toBe(0);
});

test("expires, and guests only use the tab storage", () => {
  open().d.keep({ a: "x" });
  const now = Date.now();
  const spy = jest.spyOn(Date, "now").mockReturnValue(now + DRAFT_TTL_MS + 1000);
  expect(open().restored).toBeNull();
  spy.mockRestore();
  owner = null;
  open().d.keep({ a: "khách" });
  expect(localStorage.length).toBe(0);
  expect(sessionStorage.length).toBe(1);
});
