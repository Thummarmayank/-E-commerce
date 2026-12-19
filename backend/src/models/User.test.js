import assert from "node:assert/strict";
import test from "node:test";
import User from "./User.js";

test("hashes passwords in the save hook", async () => {
  const user = new User({ name: "Test User", email: "test@example.invalid", password: "secret123" });

  await User.schema.s.hooks.execPre("save", user, []);

  assert.notEqual(user.password, "secret123");
  assert.equal(await user.matchPassword("secret123"), true);
  assert.equal(await user.matchPassword("incorrect"), false);
});
