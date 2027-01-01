"use strict";
require("@babel/register");
const test = require("node:test");
const assert = require("node:assert");
const { buildQuickReplies, rankCitations, howToReply } = require("../src/services/ai/lifecareCopilotService");

const plain = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");

test("gợi ý theo tình huống, tối đa 3, không lặp câu vừa hỏi", () => {
  assert.deepStrictEqual(buildQuickReplies({ topic: "doctor" }), ["Đi khám cần chuẩn bị gì?", "Khám có dùng BHYT được không?", "Khi nào cần đi khám gấp?"]);
  const after = buildQuickReplies({ topic: "info", asked: "Đặt lịch như thế nào?" });
  assert.ok(!after.includes("Đặt lịch như thế nào?"));
});

test("câu trong ô gợi ý có câu trả lời soạn sẵn đúng", () => {
  for (const q of ["Đi khám cần chuẩn bị gì?", "Khi nào cần đi khám gấp?", "Đặt lịch như thế nào?", "Cách hủy hoặc dời lịch?"]) {
    assert.ok(howToReply(plain(q), false), q);
  }
});

test("bài nguồn: chỉ bài khớp triệu chứng trong tiêu đề", () => {
  const books = [
    { id: 1, title: "Dấu Hiệu Sớm Cong Vẹo Cột Sống Học Đường", category: "Cơ xương khớp" },
    { id: 2, title: "Thoái hóa khớp gối ở người cao tuổi", category: "Cơ xương khớp" },
    { id: 3, title: "Đau đầu kéo dài", category: "Thần kinh" },
  ];
  assert.deepStrictEqual(rankCitations(books, "toi bi dau dau goi 1 nam roi").map((x) => x.id), [2]);
  assert.deepStrictEqual(rankCitations(books.slice(0, 1), "dau dau goi"), []);
});
