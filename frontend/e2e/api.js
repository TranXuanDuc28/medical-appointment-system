/**
 * E2E tầng API + socket: mô phỏng đúng cách các màn hình frontend gọi backend
 * (đăng nhập bằng cookie + Origin của web, socket riêng, các API hàng đợi) và kiểm tra dạng dữ liệu giao diện đọc.
 * Chạy: npm run e2e:api   (cần stack đang chạy và đã seed demo)
 */
const L = require("./lib");
const { ok, skip, section, sleep, WEB, state } = L;

(async () => {
  const sockets = [];
  let walk = null;
  try {
    await L.cleanQueue();

    section("[1] Đăng nhập + CORS (cookie qua Origin của web)");
    const roles = {};
    const accounts = { admin: "admin@demo.local", doctor: "bacsi1@demo.local", patient: "benhnhan1@demo.local", reception: "letan@demo.local", coord: "dieuphoi@demo.local", tv: "tv@demo.local", nurse: "yta@demo.local", cashier: "thungan@demo.local" };
    for (const [k, e] of Object.entries(accounts)) {
      roles[k] = await L.login(e);
      ok(roles[k].body.errCode === 0 && roles[k].cookie.includes("jwt"), `${k}: đăng nhập, nhận cookie jwt`, roles[k].body);
      ok(roles[k].acao === WEB && roles[k].acac === "true", `${k}: CORS cho phép Origin web + credentials`, [roles[k].acao, roles[k].acac]);
    }
    ok(roles.reception.user.roleId === "R5", "lễ tân roleId=R5 (Home chuyển /reception)");
    ok(roles.coord.user.roleId === "R7", "điều phối roleId=R7");
    ok(roles.tv.user.roleId === "R8", "TV roleId=R8 (Home chuyển /tv)");
    ok(!!roles.doctor.user.id, "bác sĩ có userInfo.id (DoctorQueue dùng làm doctorId)");
    const H = Object.fromEntries(Object.entries(roles).map(([k, v]) => [k, L.http(v.cookie)]));

    section("[2] Bệnh nhân: lịch hẹn + my-tickets (MyQueue)");
    const ap = await H.patient("GET", `/api/get-patient-appointments?patientId=${roles.patient.user.id}`);
    ok(ap.json && ap.json.errCode === 0 && Array.isArray(ap.json.data), "get-patient-appointments trả mảng", ap.json);
    const sample = (ap.json.data || [])[0];
    if (sample) ok(["id", "code", "doctorName", "specialty", "time", "timeType", "status"].every((k) => k in sample), "lịch hẹn có đủ trường MyQueue đọc", Object.keys(sample));
    const my0 = await H.patient("GET", "/api/queue/my-tickets");
    ok(my0.status === 200 && my0.json.errCode === 0 && Array.isArray(my0.json.data), "my-tickets trả mảng", my0.json);

    section("[3] Lễ tân: chuyên khoa + gợi ý + đăng ký vãng lai (Reception)");
    const sp = await H.reception("GET", "/api/get-specialty?lang=vi");
    ok(sp.json && sp.json.errCode === 0 && sp.json.data.length > 0, "get-specialty (lễ tân đọc được)");
    ok(typeof sp.json.data[0].name === "string", "chuyên khoa có trường name", Object.keys(sp.json.data[0]));
    const sg = await H.reception("GET", `/api/queue/walk-in/suggest?specialtyId=${sp.json.data[0].id}&priority=NORMAL`);
    ok(sg.status === 200 && Array.isArray(sg.json.data.candidates), "suggest trả candidates[]", sg.json);
    if (sg.json.data.candidates.length) {
      ok(["doctorId", "doctorName", "room", "waitingCount", "inServiceCount", "waitMin"].every((k) => k in sg.json.data.candidates[0]), "ứng viên có đủ trường bảng gợi ý", sg.json.data.candidates[0]);
    }
    walk = await L.createWalkIn(H.reception);
    ok(!!walk, "đăng ký vãng lai (tự chọn bác sĩ)");
    if (!walk) throw new Error("Không đăng ký được vé vãng lai — kiểm tra seed demo/lịch trực hôm nay");
    const needed = ["id", "displayNo", "status", "priority", "room", "doctor", "checkInAt", "aheadCount", "estimatedWaitMin", "estimatedStartAt", "etaBasis", "callCount", "postponedCount"];
    ok(needed.every((k) => k in walk), "vé có đủ trường MyQueue/Reception đọc", needed.filter((k) => !(k in walk)));
    ok(walk.room.name && walk.doctor.name && walk.patientName === "Khach Kiem Thu", "phiếu vãng lai đủ trường để in");
    const badName = await H.reception("POST", "/api/queue/walk-in", { fullName: "A", specialtyId: sp.json.data[0].id });
    ok(badName.status >= 400 && badName.json.errCode !== 0, "tên quá ngắn bị từ chối", badName.json);
    const ciMissing = await H.reception("POST", "/api/queue/check-in", { bookingId: 999999 });
    ok(ciMissing.status === 404, "check-in mã không tồn tại → 404 kèm thông báo", ciMissing.json);
    // Pha 1 v3: bệnh nhân vãng lai là một người thật (patients)
    ok(Number.isInteger(walk.patientId), "vé vãng lai gắn một bệnh nhân (patientId)", walk.patientId);
    const srch = await H.reception("GET", "/api/queue/patients/search?q=" + encodeURIComponent("Khach Kiem Thu"));
    ok(srch.status === 200 && srch.json.data.some((p) => p.id === walk.patientId && "visitCount" in p && "lastVisit" in p), "lễ tân tìm được bệnh nhân vãng lai theo tên (kèm số lần khám)", srch.json);
    ok((await H.reception("GET", "/api/queue/patients/search?q=0900000000")).json.data.length > 0, "tìm theo số điện thoại");
    ok((await H.reception("GET", "/api/queue/patients/search?q=a")).json.data.length === 0, "từ khoá quá ngắn → không có kết quả");
    ok((await H.nurse("GET", "/api/queue/patients/search?q=Khach")).status === 403, "điều dưỡng không tìm được bệnh nhân (403 — dữ liệu cá nhân)");
    ok((await H.patient("GET", "/api/queue/patients/search?q=Khach")).status === 403, "bệnh nhân không tìm được người khác (403)");
    const again = await H.reception("POST", "/api/queue/walk-in", { patientId: walk.patientId, specialtyId: sp.json.data[0].id });
    ok(again.status === 200 && again.json.data.patientId === walk.patientId && again.json.data.patientName === "Khach Kiem Thu", "chọn lại bệnh nhân đã có (patientId) → tái khám, không tạo người mới", again.json);
    const old = await H.reception("POST", "/api/queue/walk-in", { fullName: "Cu Gia E2E", dateOfBirth: "1940-01-01", specialtyId: sp.json.data[0].id });
    ok(old.status === 200 && old.json.data.priority === "PRIORITY" && old.json.data.priorityReason === "ELDERLY", "có ngày sinh từ 65 tuổi → tự ưu tiên", old.json);
    ok((await H.reception("POST", "/api/queue/walk-in", { fullName: "Sai Ngay", dateOfBirth: "2999-01-01", specialtyId: sp.json.data[0].id })).status === 400, "ngày sinh ở tương lai bị từ chối (400)");
    // Hai vé phụ vừa tạo (một vé ưu tiên cao tuổi sẽ được gọi trước) không được làm nhiễu bước gọi số bên dưới
    for (const extra of [again.json.data, old.json.data]) await H.reception("POST", "/api/queue/tickets/" + extra.id + "/cancel");
    const ciCodeMissing = await H.reception("POST", "/api/queue/check-in", { code: "ZZZZZZZZ" });
    ok(ciCodeMissing.status === 404, "check-in bằng mã vé không tồn tại → 404", ciCodeMissing.json);
    ok((await H.reception("POST", "/api/queue/check-in", { code: "ab" })).status === 400, "mã vé sai định dạng → 400");
    ok((await H.reception("POST", "/api/queue/check-in", {})).status === 400, "thiếu cả bookingId lẫn mã vé → 400");
    ok((await H.patient("POST", "/api/queue/check-in", { code: "ZZZZZZZZ" })).status !== 200, "bệnh nhân tra mã không phải của mình → 404 (không dò được mã người khác)");

    section("[4] Check-in lịch hẹn qua bệnh nhân (chỉ khi còn lịch hôm nay chưa check-in)");
    const fresh = await L.findUncheckedBooking("benhnhan1@demo.local");
    const sPatient = await L.sock(roles.patient.cookie); sockets.push(sPatient);
    ok(sPatient.connected, "socket bệnh nhân kết nối bằng cookie");
    if (!fresh) skip("benhnhan1 không còn lịch hôm nay chưa check-in (chạy lại seed bằng `npm run db:reset` ở backend để làm mới)");
    else {
      const bookingId = Number(fresh.booking.id);
      const t0 = Date.now();
      // Bệnh nhân tự check-in cần giấy thông hành từ mã QR tại sảnh
      const qr = await H.reception("GET", "/api/queue/checkin-qr");
      const sitePass = ((await H.patient("POST", "/api/queue/site-pass", { code: qr.json?.data?.code })).json?.data || {}).pass;
      let ci = await H.patient("POST", "/api/queue/check-in", { bookingId, sitePass });
      if (ci.status === 409 && ci.json.reason === "TOO_EARLY") {
        // Quy tắc mới: bệnh nhân tự check-in chỉ được từ 60 phút trước giờ hẹn; lễ tân thì check-in tại quầy bất kỳ lúc nào
        ok(/dd:dd/.test(ci.json.errMessage || ""), "tự check-in quá sớm → TOO_EARLY kèm giờ được phép", ci.json);
        ci = await H.reception("POST", "/api/queue/check-in", { bookingId });
        ok(ci.status === 200 && ci.json.errCode === 0, "lễ tân check-in tại quầy vẫn được dù còn sớm", ci.json);
      } else ok(ci.status === 200 && ci.json.errCode === 0, "bệnh nhân tự check-in (trong cửa sổ 60 phút)", ci.json);
      const tk = ci.json.data;
      ok(tk.booking && Number(tk.booking.id) === bookingId, "vé gắn booking.id (QR MAS:CHECKIN:id)", tk.booking);
      const ev = await L.waitEvent(sPatient, "QUEUE_TICKET_UPDATED", t0, 4000);
      ok(!!ev && ev.p.ticket.displayNo === tk.displayNo, "bệnh nhân nhận QUEUE_TICKET_UPDATED sau check-in", ev && ev.p);
      const again = await H.patient("POST", "/api/queue/check-in", { bookingId, sitePass });
      const byCode = await H.patient("POST", "/api/queue/check-in", { code: String(fresh.booking.code).toLowerCase(), sitePass });
      ok(byCode.status === 200 && byCode.json.data.id === tk.id, "check-in bằng mã vé (viết thường) trả đúng vé đã có (idempotent)", byCode.json);
      ok(again.json.errCode === 0 && again.json.data.id === tk.id, "check-in lần 2 idempotent (không tạo vé trùng)", again.json);
    }

    section("[5] TV: join phòng + dự phòng REST + phân quyền");
    const roomId = walk.room.id;
    const sTv = await L.sock(roles.tv.cookie); sockets.push(sTv);
    const ack = await new Promise((res) => { sTv.emit("QUEUE_JOIN_ROOM", { roomId }, res); setTimeout(() => res(null), 4000); });
    ok(ack && ack.errCode === 0 && ack.data && ack.data.room && Array.isArray(ack.data.serving) && Array.isArray(ack.data.next), "TV join phòng: ack {errCode:0,data:{room,serving,next}}", ack);
    ok(ack && ack.data.next.some((n) => n.displayNo === walk.displayNo), "snapshot TV có số vừa đăng ký", ack && ack.data.next);
    ok(ack && !JSON.stringify(ack).includes("Khach Kiem Thu"), "snapshot TV không lộ tên bệnh nhân");
    const tvApi = await H.tv("GET", `/api/queue/rooms/${roomId}/display`);
    ok(tvApi.status === 200 && tvApi.json.data.room && tvApi.json.data.next, "TV gọi REST display được (dự phòng khi mất socket)");
    const tvRooms = await H.tv("GET", "/api/queue/rooms");
    ok(tvRooms.status === 200 && Array.isArray(tvRooms.json.data) && tvRooms.json.data.some((r) => Number(r.id) === Number(roomId)), "TV (R8) đọc được danh sách phòng để chọn màn hình");
    ok((await H.tv("POST", "/api/queue/rooms", { code: "X", name: "x" })).status === 403, "TV (R8) không tạo được phòng (403)");
    ok((await H.tv("POST", "/api/queue/doctor/call-next")).status === 403, "TV bị chặn gọi API bác sĩ (403)");

    section("[6] Bác sĩ: bảng + gọi số → TV (độ trễ)");
    let doc = null;
    for (const e of L.DOCTORS) { const l = await L.login(e); if (String(l.user.id) === String(walk.doctor.id)) { doc = l; break; } }
    ok(!!doc, "xác định bác sĩ phụ trách vé", walk.doctor);
    const HD = L.http(doc.cookie);
    const board = (await HD("GET", "/api/queue/doctor/board")).json.data;
    ok(Array.isArray(board.current) && Array.isArray(board.waiting) && Array.isArray(board.done) && board.stats, "doctor/board: current/waiting/done/stats");
    ok(board.waiting.some((t) => t.id === walk.id), "hàng chờ bác sĩ có vé vừa đăng ký", board.waiting.map((t) => t.displayNo));
    ok(board.waiting.every((t) => "aheadCount" in t && "estimatedStartAt" in t), "mỗi vé chờ có ETA (aheadCount, estimatedStartAt)");
    const sDoc = await L.sock(doc.cookie); sockets.push(sDoc);
    sDoc.emit("QUEUE_JOIN_DOCTOR", { doctorId: doc.user.id });
    await sleep(300);

    const tCall = Date.now();
    const call = await HD("POST", "/api/queue/doctor/call-next");
    ok(call.status === 200 && call.json.errCode === 0, "gọi số tiếp theo", call.json);
    const called = call.json.data;
    ok(called.id === walk.id, "hàng trống nên người được gọi đúng là vé vừa đăng ký", called);
    const evTv = await L.waitEvent(sTv, "TICKET_CALLED", tCall, 4000);
    const evDoc = await L.waitEvent(sDoc, "DOCTOR_QUEUE_UPDATED", tCall, 4000);
    ok(!!evTv, `TV nhận TICKET_CALLED (${evTv ? evTv.t - tCall : "-"} ms)`);
    ok(!!evTv && evTv.t - tCall < 1000, "độ trễ gọi số → TV dưới 1 giây");
    ok(evTv && ["displayNo", "roomName", "doctorName", "callCount", "announce"].every((k) => k in evTv.p) && /Xin mời/.test(evTv.p.announce), "TICKET_CALLED có đủ trường + câu đọc tiếng Việt", evTv && evTv.p);
    ok(evTv && !/Khach Kiem Thu/.test(JSON.stringify(evTv.p)), "câu đọc không chứa tên bệnh nhân");
    ok(!!evDoc, "bảng bác sĩ nhận DOCTOR_QUEUE_UPDATED (tự tải lại)");
    const evUpd = sTv.events.find((x) => x.n === "QUEUE_UPDATED" && x.t >= tCall);
    ok(!!evUpd && evUpd.p.serving.length > 0, "TV nhận QUEUE_UPDATED có serving[]");
    ok((await HD("POST", `/api/queue/tickets/${called.id}/call`)).status === 200, "gọi lại cùng số được");
    const st = await HD("POST", `/api/queue/tickets/${called.id}/start`);
    ok(st.status === 200 && st.json.data.status === "IN_PROGRESS", "bắt đầu khám", st.json);
    // Cần có người đang chờ ở CHÍNH bác sĩ này thì mới thấy DOCTOR_BUSY (hàng trống sẽ trả QUEUE_EMPTY) → đăng ký thêm vé vãng lai tới khi có
    let extra = null;
    for (let i = 0; i < 6 && !extra; i++) {
      const w = await L.createWalkIn(H.reception, "Khach Cho Them");
      if (w && String(w.doctor.id) === String(doc.user.id)) extra = w;
    }
    if (!extra) skip("không xếp được vé chờ vào đúng bác sĩ này → bỏ qua kiểm tra DOCTOR_BUSY");
    else {
      const busy = await HD("POST", "/api/queue/doctor/call-next");
      ok(busy.status === 409 && busy.json.reason === "DOCTOR_BUSY", "gọi tiếp khi đang khám → DOCTOR_BUSY", busy.json);
    }
    const fin = await HD("POST", `/api/queue/tickets/${called.id}/finish`);
    ok(fin.status === 200 && fin.json.data.status === "COMPLETED", "hoàn thành", fin.json);

    section("[7] Khẩn cấp + ưu tiên người cao tuổi");
    const w2 = await L.createWalkIn(H.reception, "Khach Thu Hai");
    ok(!!w2, "đăng ký vé thứ hai");
    const emgReception = await H.reception("POST", `/api/queue/tickets/${w2.id}/emergency`, { reason: "đau ngực cấp" });
    ok(emgReception.status === 403, "lễ tân không có quyền nâng khẩn cấp (403)", emgReception.status);
    const emgWalk = await H.reception("POST", "/api/queue/walk-in", { fullName: "Khach Cap Cuu", specialtyId: sp.json.data[0].id, priority: "EMERGENCY" });
    ok(emgWalk.status === 403, "lễ tân không đăng ký vãng lai ở mức khẩn cấp (403)", emgWalk.status);
    const emgBad = await HD("POST", `/api/queue/tickets/${w2.id}/emergency`, { reason: "" });
    ok(emgBad.status >= 400, "khẩn cấp không có lý do bị từ chối", emgBad.json);

    section("[7b] Điều dưỡng (R6): danh sách phân loại + nâng khẩn cấp");
    ok(roles.nurse.user.roleId === "R6", "điều dưỡng roleId=R6 (Home chuyển /triage)");
    const tri = await H.nurse("GET", "/api/queue/triage");
    ok(tri.status === 200 && Array.isArray(tri.json.data.rooms) && typeof tri.json.data.total === "number", "triage: rooms[] + total", tri.json);
    const triRoom = tri.json.data.rooms.find((r) => r.room.id === w2.room.id);
    const triTicket = triRoom && triRoom.tickets.find((t) => t.id === w2.id);
    ok(!!triTicket, "vé đang chờ hiện trong danh sách phân loại của đúng phòng", triRoom && triRoom.tickets.map((t) => t.displayNo));
    ok(triTicket && triTicket.patientName === "Khach Thu Hai" && "estimatedStartAt" in triTicket, "có tên bệnh nhân và ETA để nhận diện");
    ok((await H.reception("GET", "/api/queue/triage")).status === 403, "lễ tân không xem được danh sách phân loại (403)");
    ok((await H.patient("GET", "/api/queue/triage")).status === 403, "bệnh nhân không xem được danh sách phân loại (403)");
    ok((await H.nurse("POST", `/api/queue/tickets/${w2.id}/emergency`, { reason: "" })).status >= 400, "điều dưỡng nâng khẩn cấp không có lý do bị từ chối");
    const emgNurse = await H.nurse("POST", `/api/queue/tickets/${w2.id}/emergency`, { reason: "đau ngực cấp" });
    ok(emgNurse.status === 200 && emgNurse.json.data.priority === "EMERGENCY", "điều dưỡng nâng khẩn cấp có lý do → thành công", emgNurse.json);
    ok(emgNurse.json.data.priorityReason === "CRITICAL", "vé khẩn cấp mang lý do CRITICAL (ghi người phân loại ở CSDL)", emgNurse.json.data.priorityReason);
    const tri2 = await H.nurse("GET", "/api/queue/triage");
    const first = tri2.json.data.rooms.find((r) => r.room.id === w2.room.id).tickets[0];
    ok(first.id === w2.id && first.priority === "EMERGENCY", "sau khi nâng, vé đứng đầu danh sách phòng");

    section("[8] Điều phối: heatmap + thống kê + chuyển vé (Coordinator)");
    const hm = await H.coord("GET", "/api/queue/heatmap");
    const hd = hm.json.data;
    ok(hm.status === 200 && hd.live === true && hd.summary && hd.thresholds && Array.isArray(hd.rooms), "heatmap: live/summary/thresholds/rooms", hm.json);
    ok(hd.rooms.length > 0 && hd.rooms.every((r) => ["roomId", "name", "level", "waitMin", "doctors", "waiting", "inService", "done", "noShow", "total", "walkIn", "emergency", "avgWaitMin", "avgExamMin", "specialtyId"].every((k) => k in r)), "mỗi phòng có đủ trường Coordinator đọc", hd.rooms[0]);
    ok(hd.rooms.every((r) => r.doctors.every((d) => ["doctorId", "name", "waitMin", "waiting"].every((k) => k in d))), "doctors[] có doctorId/name/waitMin/waiting");
    ok((await H.admin("GET", "/api/queue/heatmap")).status === 200, "admin xem heatmap được");
    const yday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    const hmPast = await H.coord("GET", `/api/queue/heatmap?date=${yday}`);
    ok(hmPast.status === 200 && hmPast.json.data.live === false && hmPast.json.data.rooms.every((r) => r.level === null), "ngày đã qua: live=false, level=null (không màu)");
    const today = new Date().toISOString().slice(0, 10);
    const stt = await H.coord("GET", `/api/queue/stats?from=${yday}&to=${today}`);
    const sd = stt.json.data;
    ok(stt.status === 200 && sd.totals && Array.isArray(sd.byDay) && Array.isArray(sd.byDoctor), "stats: totals/byDay/byDoctor");
    ok(["total", "done", "noShow", "noShowRate", "avgWaitMin", "avgExamMin", "booked", "walkIn", "emergency", "elderly"].every((k) => k in sd.totals), "totals đủ trường tile", sd.totals);
    ok((await H.coord("GET", "/api/queue/stats?from=2026-01-01&to=2026-12-01")).status === 400, "khoảng > 92 ngày → 400");
    const rd = await H.coord("GET", `/api/queue/rooms/${w2.room.id}/display`);
    ok(rd.status === 200 && rd.json.data.next.every((n) => "ticketId" in n && "displayNo" in n), "điều phối đọc được display phòng (danh sách vé để chuyển)");
    const tr = await H.coord("POST", `/api/queue/tickets/${w2.id}/transfer`, { reason: "kiem thu e2e" });
    ok(tr.status === 200 || ["NO_BETTER_ROOM", "TARGET_UNAVAILABLE", "NO_DOCTOR_AVAILABLE"].includes(tr.json.reason), `chuyển vé vãng lai: ${tr.status} ${tr.json.reason || "OK"}`, tr.json);
    ok((await H.coord("POST", `/api/queue/tickets/${w2.id}/transfer`, {})).status === 400, "chuyển vé không có lý do → 400");
    ok((await H.admin("POST", `/api/queue/tickets/${w2.id}/transfer`, { reason: "thu quyen admin" })).status === 403, "admin không có quyền chuyển vé (nút chỉ hiện cho R7)");

    section("[8b] RBAC: vai trò, quyền, nhật ký (giao diện quản trị)");
    const rl = await H.admin("GET", "/api/rbac/roles");
    ok(rl.status === 200 && rl.json.roles.length >= 8, "admin xem được danh sách vai trò (R1–R8)", rl.status);
    ok(rl.json.roles.every((r) => ["code", "name", "isSystem", "userCount", "permissions"].every((k) => k in r)), "mỗi vai trò có code/name/isSystem/userCount/permissions[]");
    const r5 = rl.json.roles.find((r) => r.code === "R5");
    ok(r5 && !r5.permissions.includes("queue:emergency") && r5.permissions.includes("queue:checkin"), "lễ tân: có check-in, không có khẩn cấp (sau migration)");
    const pl = await H.admin("GET", "/api/rbac/permissions");
    ok(pl.status === 200 && pl.json.permissions.every((p) => p.code && p.group && p.description), "danh mục quyền có code/group/description");
    const r1 = rl.json.roles.find((r) => r.code === "R1");
    const lockedGone = await H.admin("PUT", "/api/rbac/roles/R1/permissions", { permissions: r1.permissions.filter((p) => p !== "role:manage") });
    ok(lockedGone.status === 400, "không gỡ được quyền bắt buộc của ADMIN (400)", lockedGone.json);
    const al = await H.admin("GET", "/api/rbac/audit-logs?limit=5");
    ok(al.status === 200 && Array.isArray(al.json.items) && typeof al.json.total === "number", "nhật ký: items[] + total", al.status);
    ok((await H.doctor("GET", "/api/rbac/roles")).status === 403, "bác sĩ không xem được vai trò (403)");
    ok((await H.reception("GET", "/api/rbac/audit-logs")).status === 403, "lễ tân không xem được nhật ký (403)");
    ok((await H.coord("PUT", "/api/rbac/roles/R5/permissions", { permissions: [] })).status === 403, "điều phối không sửa được quyền (403)");

    section("[8b2] Cấu hình vận hành (app_settings)");
    const sl = await H.admin("GET", "/api/settings");
    ok(sl.status === 200 && sl.json.data.settings.length >= 11 && sl.json.data.settings.every((s) => s.key && s.label && "value" in s && "default" in s && "min" in s && "max" in s), "admin xem được danh sách tham số (11 khoá, có khoảng + mặc định)", sl.status);
    ok((await H.reception("GET", "/api/settings")).status === 403 && (await H.doctor("PUT", "/api/settings", { changes: { GRACE_MIN: 20 } })).status === 403, "lễ tân/bác sĩ không xem/sửa được cấu hình (403)");
    ok((await H.admin("PUT", "/api/settings", { changes: { MAX_CALLS: 99 } })).status === 400, "giá trị ngoài khoảng → 400");
    const put = await H.admin("PUT", "/api/settings", { changes: { GRACE_MIN: 20 } });
    ok(put.status === 200 && put.json.data.settings.find((s) => s.key === "GRACE_MIN").value === 20 && put.json.data.settings.find((s) => s.key === "GRACE_MIN").overridden, "admin đổi GRACE_MIN=20 → có hiệu lực, đánh dấu ghi đè", put.json);
    const back = await H.admin("PUT", "/api/settings", { changes: { GRACE_MIN: null } });
    ok(back.status === 200 && !back.json.data.settings.find((s) => s.key === "GRACE_MIN").overridden, "đưa về mặc định");
    await sleep(400); // nhật ký ghi bất đồng bộ
    const log = await H.admin("GET", "/api/rbac/audit-logs?action=SETTINGS_UPDATE&limit=5");
    ok(log.status === 200 && log.json.items.length >= 1, "thay đổi cấu hình có trong nhật ký (SETTINGS_UPDATE)", log.json && log.json.total);

    section("[8b3] Bệnh viện duy nhất (hospital_profile)");
    const anon = L.http("");
    const hv = await anon("GET", "/api/hospital?lang=vi");
    ok(hv.status === 200 && hv.json.errCode === 0 && !!hv.json.data.name && Array.isArray(hv.json.data.doctors) && hv.json.data.doctors.length >= 3, "công khai xem được thông tin bệnh viện kèm danh sách bác sĩ", hv.json && hv.json.errCode);
    const oldName = hv.json.data.name;
    ok((await H.reception("PUT", "/api/hospital", { lang: "vi", name: "Tên lạ" })).status === 403 && (await anon("PUT", "/api/hospital", { lang: "vi", name: "Tên lạ" })).status === 401, "lễ tân không sửa được (403), khách chưa đăng nhập 401");
    const badLang = await H.admin("PUT", "/api/hospital", { lang: "fr", name: "x" });
    ok(badLang.status === 200 && badLang.json.errCode === 1, "ngôn ngữ lạ bị từ chối (errCode 1)");
    const upd = await H.admin("PUT", "/api/hospital", { lang: "vi", name: oldName + " (E2E)" });
    ok(upd.status === 200 && upd.json.errCode === 0, "admin sửa tên bệnh viện");
    ok((await anon("GET", "/api/hospital?lang=vi")).json.data.name === oldName + " (E2E)", "tên mới hiện ngay cho khách (cache đã được xoá)");
    await H.admin("PUT", "/api/hospital", { lang: "vi", name: oldName });
    ok((await anon("GET", "/api/hospital?lang=vi")).json.data.name === oldName, "khôi phục tên cũ");
    const gone = [(await anon("GET", "/api/get-clinic")).status, (await H.admin("POST", "/api/create-new-clinic", {})).status];
    ok(gone.every((c) => c === 403 || c === 404), "API danh sách phòng khám cũ đã bỏ (từ chối mặc định 403/404)", gone.join(","));

    section("[8b4] Danh sách lịch hẹn của bác sĩ / thu ngân: trạng thái chữ + hoá đơn thật (không còn mã S1–S6, bookingData)");
    const meDoc = roles.doctor.user.id;
    // Tạo một ca THẬT: vé của lịch hẹn benhnhan1 (check-in ở mục [4]) được bác sĩ khám xong → lịch FULFILLED + hoá đơn UNPAID tự tạo
    const mine = await H.patient("GET", "/api/queue/my-tickets");
    const apptTicket = ((mine.json && mine.json.data) || []).find((t) => t.booking && ["WAITING", "CALLED"].includes(t.status));
    if (!apptTicket) skip("benhnhan1 không có vé lịch hẹn đang chờ để khám xong tạo hoá đơn");
    else {
      const c1 = await H.doctor("POST", `/api/queue/tickets/${apptTicket.id}/call`);
      const s1 = c1.status === 200 ? await H.doctor("POST", `/api/queue/tickets/${apptTicket.id}/start`) : c1;
      const f1 = s1.status === 200 ? await H.doctor("POST", `/api/queue/tickets/${apptTicket.id}/finish`, { encounter: { examFee: 250000, exam: { diagnosis: "E2E" } } }) : s1;
      ok(f1.status === 200 && f1.json.data.status === "COMPLETED", "bác sĩ khám xong vé của lịch hẹn → COMPLETED", f1.json);
    }
    const docRows = await H.doctor("GET", `/api/get-list-patient-for-doctor?doctorId=${meDoc}&roleId=R2&date=${Date.now()}&lang=vi`);
    ok(docRows.status === 200 && docRows.json.errCode === 0 && docRows.json.data.length >= 1, "bác sĩ thấy lịch hẹn hôm nay của mình", docRows.status);
    ok(docRows.json.data.every((r) => ["CONFIRMED", "FULFILLED"].includes(r.status) && !("statusId" in r) && !("statusDataPatient" in r)), "mỗi dòng có status chữ (CONFIRMED/FULFILLED), không còn statusId/statusDataPatient");
    const cashRows = await H.cashier("GET", `/api/get-list-patient-for-doctor?doctorId=${meDoc}&roleId=R4&date=ALL&lang=vi`);
    ok(cashRows.status === 200 && cashRows.json.errCode === 0, "thu ngân xem được danh sách có hoá đơn", cashRows.status);
    const withInv = cashRows.json.data.filter((r) => r.invoice);
    ok(cashRows.json.data.every((r) => r.invoice && !("bookingData" in r) && !("statusId" in r)), "mỗi dòng của thu ngân có invoice, không còn bookingData/statusId", cashRows.json.data.length);
    if (apptTicket) {
      const mineInv = withInv.find((r) => Number(r.id) === Number(apptTicket.booking.id));
      ok(!!mineInv && mineInv.status === "FULFILLED" && mineInv.invoice.status === "UNPAID" && mineInv.invoice.total === 250000 && mineInv.invoice.examinationFee === 250000 && mineInv.invoice.paidAt === null, "ca vừa khám xong: lịch FULFILLED, hoá đơn UNPAID 250.000 (số), chưa thu", mineInv && JSON.stringify(mineInv.invoice));
    }
    if (!withInv.length) skip("chưa có lịch hẹn nào đã khám xong có hoá đơn để kiểm tra số tiền");
    else ok(withInv.every((r) => ["UNPAID", "PAID", "VOID"].includes(r.invoice.status) && typeof r.invoice.total === "number" && typeof r.invoice.examinationFee === "number" && r.invoice.total >= 0), "invoice: trạng thái UNPAID/PAID/VOID, số tiền là SỐ", JSON.stringify(withInv[0].invoice));

    section("[8c] Thu tiền vãng lai (thu ngân)");
    const bl = await H.cashier("GET", "/api/queue/billing/walk-in");
    ok(bl.status === 200 && Array.isArray(bl.json.data.items) && typeof bl.json.data.unpaid === "number", "thu ngân xem được danh sách vãng lai đã khám", bl.json);
    const wRow = bl.json.data.items.find((x) => x.ticketId === walk.id);
    ok(wRow && wRow.paid === false && wRow.patientName === "Khach Kiem Thu", "vé vãng lai vừa khám xong nằm trong danh sách, chưa thu", wRow);
    ok(wRow && "suggestedAmount" in wRow, "có số tiền gợi ý (giá khám)");
    ok((await H.reception("GET", "/api/queue/billing/walk-in")).status === 403, "lễ tân không xem được danh sách thu tiền (403)");
    ok((await H.reception("POST", "/api/queue/tickets/" + walk.id + "/bill", { amount: 100000 })).status === 403, "lễ tân không thu tiền được (403)");
    ok((await H.cashier("POST", "/api/queue/tickets/" + walk.id + "/bill", { amount: 0 })).status === 400, "số tiền 0 bị từ chối (400)");
    const billed = await H.cashier("POST", "/api/queue/tickets/" + walk.id + "/bill", { amount: 150000, method: "CASH" });
    ok(billed.status === 200 && billed.json.data.amount === 150000, "thu tiền thành công", billed.json);
    ok((await H.cashier("POST", "/api/queue/tickets/" + walk.id + "/bill", { amount: 150000 })).status === 409, "thu lần hai bị chặn (409 ALREADY)");
    const bl2 = await H.cashier("GET", "/api/queue/billing/walk-in");
    ok(bl2.json.data.items.find((x) => x.ticketId === walk.id).paid === true, "danh sách ghi nhận đã thu");
    ok((await H.cashier("POST", "/api/queue/tickets/" + w2.id + "/bill", { amount: 150000 })).status === 409, "vé chưa khám xong không thu được (409)");

    section("[9] Phân quyền màn hình");
    ok((await H.patient("GET", "/api/queue/heatmap")).status === 403, "bệnh nhân không xem được heatmap");
    ok((await H.reception("POST", "/api/queue/doctor/call-next")).status === 403, "lễ tân không gọi số được");
  } catch (e) {
    state.fail++; console.log("  ✗ LỖI KỊCH BẢN:", (e && e.stack) || e);
  } finally {
    sockets.forEach((s) => s.close());
    try { await L.cleanQueue(); } catch (e) { console.log("  (dọn hàng đợi lỗi:", e.message, ")"); }
    L.finish();
  }
})();
