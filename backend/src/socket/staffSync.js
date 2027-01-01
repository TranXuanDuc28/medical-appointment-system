/**
 * Báo cho màn hình nhân viên "dữ liệu vừa đổi" để tự tải lại (lễ tân, thu ngân, quản lý bệnh nhân).
 * Tín hiệu không kèm dữ liệu nào: mỗi màn gọi lại API của mình nên vẫn đi qua kiểm tra quyền.
 * Lệnh SQL thô không qua hook -> màn hình vẫn tải lại định kỳ để dự phòng.
 */
const STAFF_ROOM = "staff:data";
const EVENT = "STAFF_DATA_CHANGED";
const WATCHED = new Set(["Appointment", "Visit", "Invoice", "Payment"]);
const STAFF_PERMISSIONS = ["queue:checkin", "queue:walkin:create", "queue:call", "payment:read"];

const joinStaffRoom = (socket) => {
  const perms = socket.user && socket.user.permissions;
  if (perms && STAFF_PERMISSIONS.some((p) => perms.has(p))) socket.join(STAFF_ROOM);
};

const registerStaffSync = (io, sequelize, delayMs = 400) => {
  let timer = null;
  // Gom nhiều thay đổi liên tiếp thành một tín hiệu
  const schedule = () => {
    if (timer) return;
    timer = setTimeout(() => {
      timer = null;
      io.to(STAFF_ROOM).emit(EVENT);
    }, delayMs);
    if (timer.unref) timer.unref();
  };
  const changed = (modelName, options) => {
    if (!WATCHED.has(modelName)) return;
    const tx = options && options.transaction;
    if (tx && tx.afterCommit) tx.afterCommit(schedule);
    else schedule();
  };
  ["afterCreate", "afterUpdate", "afterDestroy"].forEach((hook) =>
    sequelize.addHook(hook, "staffSync", (instance, options) => changed(instance.constructor.name, options))
  );
  ["afterBulkCreate", "afterBulkUpdate", "afterBulkDestroy"].forEach((hook) =>
    sequelize.addHook(hook, "staffSync", (a, b) => {
      // bulkCreate truyền (instances, options); bulkUpdate/Destroy chỉ truyền options
      const options = b || a;
      const model = (b && a[0] && a[0].constructor) || options.model;
      changed(model && model.name, options);
    })
  );
};

module.exports = { registerStaffSync, joinStaffRoom, STAFF_ROOM, EVENT };
