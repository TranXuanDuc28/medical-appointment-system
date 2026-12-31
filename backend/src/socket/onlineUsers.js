// Người đang trực tuyến. Một người có thể mở nhiều tab/thiết bị: chỉ offline khi kết nối cuối cùng đóng.
const users = new Map(); // id -> { info, sockets }

const addUser = (user, socketId) => {
  const key = Number(user.id);
  const entry = users.get(key) || { info: {}, sockets: new Set() };
  entry.info = { ...entry.info, ...user };
  entry.sockets.add(socketId);
  users.set(key, entry);
  return getOnlineUsers();
};

/** Trả về id người vừa offline hẳn (không còn kết nối nào), ngược lại null. */
const removeUser = (socketId) => {
  for (const [key, entry] of users) {
    if (!entry.sockets.delete(socketId)) continue;
    if (entry.sockets.size) return null;
    users.delete(key);
    return key;
  }
  return null;
};

const getOnlineUsers = () => [...users.values()].map((e) => e.info);

module.exports = {
  addUser,
  removeUser,
  getOnlineUsers,
};
