"use strict";
require("@babel/register");
const test = require("node:test");
const assert = require("node:assert/strict");
const { addUser, removeUser, getOnlineUsers } = require("../src/socket/onlineUsers");

test("trực tuyến: nhiều tab, chỉ offline khi đóng tab cuối", () => {
  addUser({ id: 7, roleId: "R2" }, "a");
  addUser({ id: 7, firstName: "Hòe" }, "b");
  assert.deepEqual(getOnlineUsers(), [{ id: 7, roleId: "R2", firstName: "Hòe" }]);
  assert.equal(removeUser("b"), null);
  assert.equal(getOnlineUsers().length, 1);
  assert.equal(removeUser("a"), 7);
  assert.equal(removeUser("a"), null);
  assert.equal(getOnlineUsers().length, 0);
});
