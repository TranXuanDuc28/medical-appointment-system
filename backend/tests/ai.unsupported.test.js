require("@babel/register");
const test = require("node:test");
const assert = require("node:assert/strict");

test("khoa mô hình chưa hỗ trợ: chỉ hỏi AI một lần, các lần sau dùng dự phòng", async () => {
  const db = require("../src/models");
  const queueAi = require("../src/services/ai/queueAi");
  const { AiRequestError } = require("../src/services/ai/aiClient");
  const real = { doctor: db.DoctorProfile.findOne, specialty: db.Specialty_Translation.findOne };
  queueAi.clearCaches();
  db.DoctorProfile.findOne = async () => ({ specialtyId: 3, yearsOfExperience: 5 });
  db.Specialty_Translation.findOne = async () => ({ name: "Nhi khoa" });
  let calls = 0;
  const client = {
    enabled: true,
    predictDuration: async () => {
      calls++;
      throw new AiRequestError(422, "Phần tử #0: Không nhận ra chuyên khoa 'Nhi khoa'.");
    },
  };
  try {
    const ticket = { id: 1, status: "WAITING", source: "WALK_IN", ticketDate: "2027-01-01" };
    assert.equal((await queueAi.predictDurations([ticket], { doctorId: 99 }, client)).size, 0);
    assert.equal((await queueAi.predictDurations([ticket], { doctorId: 99 }, client)).size, 0);
    assert.equal(calls, 1);
  } finally {
    db.DoctorProfile.findOne = real.doctor;
    db.Specialty_Translation.findOne = real.specialty;
    queueAi.clearCaches();
    await db.sequelize.close();
  }
});
