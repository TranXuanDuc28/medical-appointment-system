const test = require("node:test");
const assert = require("node:assert");
const { registerStaffSync, joinStaffRoom, STAFF_ROOM } = require("../src/socket/staffSync");

test("chỉ nhân viên vào phòng nhận tín hiệu", () => {
  const joined = [];
  const socket = (perms) => ({ user: { permissions: new Set(perms) }, join: (r) => joined.push(r) });
  joinStaffRoom(socket(["booking:read:own"]));
  joinStaffRoom({ join: (r) => joined.push(r) });
  joinStaffRoom(socket(["payment:read"]));
  assert.deepStrictEqual(joined, [STAFF_ROOM]);
});

test("gom thay đổi, đợi commit, bỏ qua bảng không liên quan", async () => {
  const hooks = {};
  const sent = [];
  registerStaffSync({ to: () => ({ emit: (e) => sent.push(e) }) }, { addHook: (h, _n, fn) => { hooks[h] = fn; } }, 5);
  const wait = () => new Promise((r) => setTimeout(r, 20));
  class Medicine {}
  class Visit {}
  hooks.afterCreate(new Medicine(), {});
  await wait();
  assert.strictEqual(sent.length, 0);

  let commit;
  hooks.afterUpdate(new Visit(), { transaction: { afterCommit: (fn) => { commit = fn; } } });
  await wait();
  assert.strictEqual(sent.length, 0);
  commit();
  hooks.afterBulkUpdate({ model: { name: "Appointment" } });
  await wait();
  assert.strictEqual(sent.length, 1);
});
