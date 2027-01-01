const catalog = require("../services/catalogService");
const logger = require("../utils/logger");

const handle = (fn) => async (req, res) => {
  try {
    return res.status(200).json(await fn(req));
  } catch (e) {
    logger.error("[Catalog]", e);
    return res.status(200).json({ errCode: -1, errMessage: "Lỗi từ server!" });
  }
};

module.exports = {
  activeCodes: handle(() => catalog.listCodes({ activeOnly: true })),
  listCodes: handle(() => catalog.listCodes()),
  createCode: handle((req) => catalog.saveCode(null, req.body)),
  updateCode: handle((req) => catalog.saveCode(req.params.code, req.body)),
  listMedicines: handle(() => catalog.listMedicines()),
  createMedicine: handle((req) => catalog.saveMedicine(null, req.body)),
  updateMedicine: handle((req) => catalog.saveMedicine(req.params.id, req.body)),
};
