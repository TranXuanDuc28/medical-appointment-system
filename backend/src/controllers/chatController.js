const logger = require("../utils/logger");
const chatServices = require("../services/chatServices");

// let saveMsg = async (req, res) => {
//   try {
//     let infor = await chatServices.saveMsg(req.body);
//     return res.status(200).json(infor);
//   } catch (e) {
//     return res.status(200).json({
//       errCode: -1,
//       errMessage: "Error from the server",
//     });
//   }
// };
let getMsg = async (req, res) => {
  try {
    let infor = await chatServices.getMsg(
      req.params.receiverId,
      req.user.id, // lấy từ token, không tin query.userId (tránh đọc tin nhắn của người khác)
      parseInt(req.query.offset) || 0
    );
    return res.status(200).json(infor);
  } catch (e) {
    return res.status(200).json({
      errCode: -1,
      errMessage: "Error from the server",
    });
  }
};
let delMsg = async (req, res) => {
  try {
    let infor = await chatServices.delMsg({
      msgId: req.params.id,
      userId: req.user.id,
    });
    return res.status(200).json(infor);
  } catch (e) {
    return res.status(200).json({
      errCode: -1,
      errMessage: "Error from the server",
    });
  }
};

let getContacts = async (req, res) => {
  try {
    let infor = await chatServices.getChatContacts(req.user.id, req.user.roleId);
    return res.status(200).json(infor);
  } catch (e) {
    logger.error("getContacts error:", e);
    return res.status(200).json({
      errCode: -1,
      errMessage: "Error from the server",
    });
  }
};

const reply = (fn, label) => async (req, res) => {
  try {
    return res.status(200).json(await fn(req));
  } catch (e) {
    logger.error(`${label} error:`, e.message);
    return res.status(200).json({ errCode: -1, errMessage: "Error from the server" });
  }
};
const markRead = reply((req) => chatServices.markRead(req.user.id, req.params.peerId), "markRead");
const getUnread = reply((req) => chatServices.getUnreadCount(req.user.id), "getUnread");

module.exports = {
  markRead,
  getUnread,
  // saveMsg: saveMsg,
  getMsg: getMsg,
  getContacts: getContacts,
  delMsg: delMsg,
};
