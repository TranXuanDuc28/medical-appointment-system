/**
 * E2E trên trình duyệt thật (Chromium qua Playwright): đăng nhập qua giao diện, thao tác như người dùng,
 * và đo hiển thị realtime giữa nhiều trình duyệt (lễ tân, TV, bác sĩ, điều phối, bệnh nhân).
 * Chạy: npm run e2e:ui   (cần stack đang chạy, đã seed demo; ảnh chụp lưu ở e2e/screenshots/)
 * Chọn trình duyệt: biến CHROME_PATH, hoặc `npx playwright-core install chromium`, hoặc Chrome cài sẵn.
 */
const { chromium } = require("playwright-core");
const fs = require("fs");
const path = require("path");
const L = require("./lib");
const { ok, skip, section, WEB, PW, state } = L;

const SHOTS = path.join(__dirname, "screenshots");
const shot = (page, name, opts) => page.screenshot({ path: path.join(SHOTS, `${name}.png`), ...opts });

const launch = async () => {
  const args = ["--autoplay-policy=no-user-gesture-required"];
  const tries = [];
  if (process.env.CHROME_PATH) tries.push({ executablePath: process.env.CHROME_PATH });
  tries.push({}, { channel: "chrome" }, { channel: "msedge" });
  let last;
  for (const t of tries) {
    try { return await chromium.launch({ headless: true, args, ...t }); } catch (e) { last = e; }
  }
  throw new Error(`Không mở được trình duyệt (${String(last && last.message).split("\n")[0]}). Đặt CHROME_PATH hoặc chạy: npx playwright-core install chromium`);
};

async function staffLogin(page, email) {
  await page.goto(`${WEB}/login`);
  await page.fill('input[name="username"]', email);
  await page.fill('input[name="password"]', PW);
  await page.click(".btn-login");
  await page.waitForFunction(() => !location.pathname.startsWith("/login"), null, { timeout: 15000 });
}

(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  const browser = await launch();
  const problems = [];
  const mk = async (name, viewport = { width: 1280, height: 800 }) => {
    const ctx = await browser.newContext({ viewport });
    const page = await ctx.newPage();
    page.setDefaultTimeout(15000); // máy chậm/lần tải đầu: tránh lỗi giả do chờ quá ngắn
    page.on("pageerror", (e) => problems.push(`${name} pageerror: ${e.message}`));
    page.on("console", (m) => {
      if (m.type() === "error" && !/favicon|firebase|messaging|Failed to load resource.*(401|403)|manifest|Error loading model|status of 405|facebook|google|gsi|fbcdn|compute-pressure/i.test(m.text())) problems.push(`${name} console: ${m.text().slice(0, 160)} @ ${(m.location() && m.location().url || "").slice(0, 140)}`);
    });
    return page;
  };

  try {
    await L.cleanQueue();
    const lt = await L.login("letan@demo.local");
    const HL = L.http(lt.cookie);

    // Vé dùng cho kịch bản realtime: ưu tiên vé check-in bằng QR (benhnhan2, lịch hôm nay chưa check-in); không còn thì dùng vé vãng lai
    const fresh = await L.findUncheckedBooking("benhnhan2@demo.local");
    let tk;

    section("[A] Lễ tân: đăng nhập → /reception → check-in qua ô nhập");
    const rc = await mk("reception");
    await staffLogin(rc, "letan@demo.local");
    ok(rc.url().endsWith("/reception"), "Home chuyển lễ tân vào /reception", rc.url());
    await rc.waitForSelector(".rc-input", { timeout: 8000 });
    ok(await rc.evaluate(() => document.activeElement && document.activeElement.classList.contains("rc-input")), "ô check-in tự lấy focus (sẵn sàng cho máy quét)");
    await rc.fill(".rc-input", "abc");
    await rc.keyboard.press("Enter");
    await rc.waitForSelector(".Toastify__toast", { timeout: 4000 }).catch(() => {});
    ok(/không hợp lệ/i.test(await rc.locator(".Toastify__toast").first().innerText().catch(() => "")), "mã sai → thông báo 'Mã không hợp lệ'");
    await rc.fill(".rc-input", "ZZZZZZZZ"); // đúng định dạng mã vé nhưng không tồn tại
    await rc.keyboard.press("Enter");
    await rc.waitForFunction(() => /Không tìm thấy/i.test([...document.querySelectorAll(".Toastify__toast")].map((t) => t.innerText).join(" ")), null, { timeout: 5000 }).catch(() => {});
    ok(/Không tìm thấy/i.test(await rc.locator(".Toastify__toast").allInnerTexts().then((a) => a.join(" "))), "nhập mã vé không tồn tại → 'Không tìm thấy lịch hẹn' (đã tra theo mã vé)");
    if (fresh) {
      await rc.fill(".rc-input", `MAS:CHECKIN:${fresh.booking.id}`);
      await rc.keyboard.press("Enter");
      await rc.waitForSelector(".rc-print-no", { timeout: 8000 }).catch(() => {});
      const displayNo = (await rc.locator(".rc-print-no").first().innerText().catch(() => "")).trim();
      ok(/^[A-Z0-9]+-?\d+/.test(displayNo), `check-in qua QR → phiếu số ${displayNo}`, displayNo);
      ok(/BS|Bác sĩ/.test(await rc.locator(".rc-print-area").first().innerText().catch(() => "")), "phiếu có tên bác sĩ + phòng");
      await shot(rc, "reception-checkin");
      // Nhập lại bằng MÃ VÉ 8 ký tự (viết thường như người dùng gõ): cùng một vé, không tạo thêm
      await rc.fill(".rc-input", String(fresh.booking.code).toLowerCase());
      await rc.keyboard.press("Enter");
      await rc.waitForFunction((no) => document.querySelector(".rc-print-no") && document.querySelector(".rc-print-no").innerText.trim() === no, displayNo, { timeout: 8000 }).catch(() => {});
      ok((await rc.locator(".rc-print-no").first().innerText().catch(() => "")).trim() === displayNo, "check-in bằng mã vé 8 ký tự trả đúng phiếu " + displayNo + " (idempotent)");
      const mine = ((await L.http(fresh.patient.cookie)("GET", "/api/queue/my-tickets")).json || {}).data || [];
      tk = mine[0];
    } else {
      skip("không còn lịch hôm nay chưa check-in cho benhnhan2 (chạy `npm run db:reset` ở backend để làm mới) → dùng vé vãng lai");
      tk = await L.createWalkIn(HL);
    }
    if (!tk) throw new Error("Không có vé để kiểm thử (kiểm tra seed demo)");

    section("[B] Lễ tân: tab vãng lai (bảng gợi ý bác sĩ)");
    await rc.click("text=Bệnh nhân vãng lai");
    await rc.waitForSelector(".rc-grid select", { timeout: 5000 });
    await rc.waitForFunction(() => document.querySelectorAll(".rc-grid select")[0].options.length > 1, null, { timeout: 8000 }).catch(() => {});
    const optCount = await rc.locator(".rc-grid select").first().locator("option").count();
    ok(optCount > 1, `danh sách chuyên khoa nạp được (${optCount - 1} mục)`);
    await rc.selectOption(".rc-grid select >> nth=0", { index: 1 });
    await rc.waitForSelector(".rc-suggest", { timeout: 8000 }).catch(() => {});
    await rc.waitForTimeout(1000);
    ok(await rc.locator(".rc-suggest").count() > 0, "chọn chuyên khoa → hiện khung gợi ý bác sĩ");
    // Tái khám: tìm bệnh nhân đã có, chọn, các ô khoá lại; bỏ chọn thì mở lại
    await rc.fill(".rc-find-input", "Khach");
    await rc.waitForSelector(".rc-found li", { timeout: 8000 }).catch(() => {});
    ok(await rc.locator(".rc-found li").count() > 0, "gõ tên → hiện danh sách bệnh nhân đã khám (kèm số lần khám)");
    ok(/đã khám \d+ lần|chưa có lượt khám/.test(await rc.locator(".rc-found li").first().innerText()), "mỗi kết quả có số lần khám");
    await rc.locator(".rc-found li button").first().click();
    await rc.waitForSelector(".rc-picked", { timeout: 4000 });
    ok(/Tái khám/.test(await rc.locator(".rc-picked").innerText()), "chọn bệnh nhân → hiện 'Tái khám: …'");
    ok(await rc.locator(".rc-grid input").first().isDisabled(), "họ tên bị khoá khi đã chọn bệnh nhân có sẵn");
    await rc.click(".rc-picked button:has-text('Bỏ chọn')");
    ok(!(await rc.locator(".rc-grid input").first().isDisabled()) && (await rc.locator(".rc-grid input").first().inputValue()) === "", "bỏ chọn → ô họ tên trống và mở lại");
    await shot(rc, "reception-walkin");

    section("[C] TV: đăng nhập thiết bị → nhập mã phòng → chờ gọi số");
    const tv = await mk("tv");
    await staffLogin(tv, "tv@demo.local");
    ok(tv.url().endsWith("/tv"), "Home chuyển thiết bị TV vào /tv", tv.url());
    await tv.waitForSelector(".tv-picker-form input", { timeout: 8000 });
    ok(await tv.locator(".tv-picker .tv-error").count() > 0 && await tv.locator(".tv-picker-form input").count() === 1, "TV (R8) không xem được danh sách phòng → có ô nhập mã phòng + giải thích");
    await tv.fill(".tv-picker-form input", String(tk.room.id));
    await tv.click(".tv-picker-form button");
    await tv.waitForURL(`**/tv/${tk.room.id}`, { timeout: 5000 });
    await tv.waitForSelector(".tv-room", { timeout: 8000 });
    await tv.waitForFunction(() => /Trực tiếp/.test(document.querySelector(".tv-conn").innerText), null, { timeout: 8000 }).catch(() => {});
    ok(/Trực tiếp/.test(await tv.locator(".tv-conn").innerText()), "TV hiện 'Trực tiếp' (socket nối được bằng cookie, CORS ổn)");
    ok(await tv.locator(".tv-audio-btn").count() === 1, "có nút 'Kích hoạt loa' (autoplay)");
    await tv.goto(`${WEB}/tv`);
    await tv.waitForURL(`**/tv/${tk.room.id}`, { timeout: 5000 }).catch(() => {});
    ok(tv.url().endsWith(`/tv/${tk.room.id}`), "mở lại /tv tự vào đúng phòng đã nhớ", tv.url());
    await tv.waitForSelector(".tv-room");
    await tv.goto(`${WEB}/tv?chon=1`);
    ok(await tv.locator(".tv-picker-form").count() === 1 || (await tv.waitForSelector(".tv-picker-form", { timeout: 5000 }).then(() => true).catch(() => false)), "/tv?chon=1 luôn hiện trang chọn phòng");
    await tv.goto(`${WEB}/tv/${tk.room.id}`);
    await tv.waitForSelector(".tv-room");
    await tv.click(".tv-audio-btn");
    await tv.waitForSelector(".tv-audio-on", { timeout: 5000 });
    console.log("  · trạng thái loa:", await tv.locator(".tv-audio-on").innerText());
    ok(await tv.locator(".tv-next li").filter({ hasText: tk.displayNo }).count() === 1, `TV liệt kê ${tk.displayNo} ở 'SỐ KẾ TIẾP'`);
    await shot(tv, "tv-before");

    section("[D] Bác sĩ: /doctor/queue → Gọi số tiếp theo → TV đổi số (realtime giữa 2 trình duyệt)");
    let docEmail = null;
    for (const e of L.DOCTORS) { const l = await L.login(e); if (String(l.user.id) === String(tk.doctor.id)) { docEmail = e; break; } }
    ok(!!docEmail, "xác định bác sĩ của vé", tk.doctor);
    const dr = await mk("doctor");
    await staffLogin(dr, docEmail);
    await dr.goto(`${WEB}/doctor/queue`);
    await dr.waitForSelector(".dq-page", { timeout: 8000 });
    await dr.waitForSelector(".dq-table, .dq-empty", { timeout: 8000 });
    ok(await dr.locator(".dq-table tr", { hasText: tk.displayNo }).first().waitFor({ timeout: 10000 }).then(() => true).catch(() => false), `hàng chờ của bác sĩ có ${tk.displayNo}`);
    await dr.waitForFunction(() => /Trực tiếp/.test(document.querySelector(".dq-conn").innerText), null, { timeout: 8000 }).catch(() => {});
    ok(/Trực tiếp/.test(await dr.locator(".dq-conn").innerText()), "bảng bác sĩ hiện 'Trực tiếp'");
    const t0 = Date.now();
    await dr.click("button:has-text('Gọi số tiếp theo')");
    await tv.waitForFunction((no) => document.querySelector(".tv-number").innerText.trim() === no, tk.displayNo, { timeout: 6000 }).catch(() => {});
    const ms = Date.now() - t0;
    ok((await tv.locator(".tv-number").innerText()).trim() === tk.displayNo, `TV hiện số ${tk.displayNo} sau khi bác sĩ bấm gọi (${ms} ms)`);
    ok(ms < 2000, "độ trễ nhấn gọi → TV đổi số dưới 2 giây", ms);
    ok(await tv.locator(".tv-serving.flash").count() === 1, "ô số trên TV nhấp nháy khi vừa gọi");
    await shot(tv, "tv-called");
    await dr.waitForSelector(".dq-current .dq-actions button:has-text('Bắt đầu khám')", { timeout: 6000 });
    ok(true, "bảng bác sĩ chuyển sang ca đang gọi (nút Bắt đầu khám)");
    await shot(dr, "doctor-called");
    await dr.click("button:has-text('Bắt đầu khám')");
    await dr.waitForSelector(".dq-actions button:has-text('Hoàn thành')", { timeout: 6000 });
    ok(/\d\d:\d\d/.test(await dr.locator(".dq-timer-val").innerText()), "bắt đầu khám → hiện nút Hoàn thành + đồng hồ ca khám");
    await dr.click(".dq-actions button:has-text('Hoàn thành')");
    await dr.waitForSelector(".modal-footer button:has-text('Hoàn thành ca khám')", { timeout: 4000 });
    await dr.fill(".dq-finish textarea >> nth=0", "Viêm họng (E2E)");
    await dr.fill(".dq-line input >> nth=0", "Thuốc E2E");
    await dr.fill(".dq-line input >> nth=2", "2000");
    await dr.click(".modal-footer button:has-text('Hoàn thành ca khám')");
    await dr.waitForSelector(".dq-idle", { timeout: 6000 });
    ok(true, "hoàn thành → quay về trạng thái chờ gọi");

    section("[E] TV: số dài không ngắt dòng ở các cỡ màn hình");
    for (const [w, h] of [[1920, 1080], [1366, 768], [1024, 600]]) {
      await tv.setViewportSize({ width: w, height: h });
      await tv.waitForTimeout(300);
      const lines = await tv.evaluate(() => { const el = document.querySelector(".tv-number"); return el ? Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight)) : 0; });
      ok(lines === 1, `số trên TV nằm 1 dòng ở ${w}x${h}`, lines);
      if (w === 1920) await shot(tv, "tv-1920");
    }

    section("[F] Điều phối: heatmap + thống kê");
    const co = await mk("coord");
    await staffLogin(co, "dieuphoi@demo.local");
    ok(co.url().endsWith("/coordinator"), "Home chuyển R7 vào /coordinator", co.url());
    await co.waitForSelector(".co-room", { timeout: 10000 });
    ok(await co.locator(".co-room").count() >= 1, "heatmap hiện danh sách phòng");
    ok(await co.locator(".co-chip").count() === 4, "có 4 nhãn tóm tắt (đỏ/vàng/xanh/trống) kèm chữ");
    await co.locator(".co-room").first().click();
    await co.waitForSelector(".co-detail", { timeout: 4000 });
    ok(await co.locator("button:has-text('Chuyển bệnh nhân sang phòng khác')").count() === 1, "R7 thấy nút chuyển vé");
    await shot(co, "heatmap");
    await co.click("button:has-text('Thống kê')");
    await co.waitForSelector(".co-tiles.big", { timeout: 8000 });
    ok(/\d/.test(await co.locator(".co-tiles.big").first().innerText()), "thống kê hiện số liệu");
    await shot(co, "stats");

    section("[G] Admin xem heatmap nhưng không có nút chuyển vé");
    const ad = await mk("admin");
    await staffLogin(ad, "admin@demo.local");
    await ad.goto(`${WEB}/coordinator`);
    await ad.waitForSelector(".co-room", { timeout: 10000 });
    await ad.locator(".co-room").first().click();
    await ad.waitForSelector(".co-detail");
    ok(await ad.locator("button:has-text('Chuyển bệnh nhân sang phòng khác')").count() === 0, "admin không thấy nút chuyển vé");

    section("[G2] Điều dưỡng (R6): /triage → nâng khẩn cấp bắt buộc lý do");
    const w1 = await L.createWalkIn(HL, "Khach Phan Loai A");
    const w2 = await L.createWalkIn(HL, "Khach Phan Loai B");
    ok(!!w1 && !!w2, "lễ tân đăng ký 2 vé vãng lai để phân loại");
    const nu = await mk("nurse");
    await staffLogin(nu, "yta@demo.local");
    ok(nu.url().endsWith("/triage"), "Home chuyển điều dưỡng vào /triage", nu.url());
    await nu.waitForSelector(".tr-table", { timeout: 10000 });
    ok(await nu.locator(".tr-table tr", { hasText: w2.displayNo }).count() === 1, `danh sách có ${w2.displayNo} kèm tên bệnh nhân`);
    ok(await nu.locator(".tr-table tr", { hasText: "Khach Phan Loai B" }).count() === 1, "hiện tên bệnh nhân để nhận diện đúng người");
    await nu.fill(".tr-search", "Phan Loai B");
    ok(await nu.locator(".tr-table tr", { hasText: "Khach Phan Loai A" }).count() === 0, "ô tìm kiếm lọc theo tên");
    await shot(nu, "triage");
    const rowB = nu.locator(".tr-table tr", { hasText: w2.displayNo });
    await rowB.locator("button:has-text('Nâng khẩn cấp')").click();
    await nu.waitForSelector(".modal-dialog textarea", { timeout: 4000 });
    await nu.click(".modal-footer button:has-text('Xác nhận khẩn cấp')"); // chưa nhập lý do
    await nu.waitForSelector(".Toastify__toast", { timeout: 4000 }).catch(() => {});
    ok(/lý do/i.test(await nu.locator(".Toastify__toast").first().innerText().catch(() => "")), "chưa nhập lý do → bị nhắc, chưa nâng");
    ok(await rowB.locator("button:has-text('Nâng khẩn cấp')").count() === 1, "vé vẫn chưa khẩn cấp khi thiếu lý do");
    await nu.fill(".modal-dialog textarea", "khó thở, tím tái");
    await nu.click(".modal-footer button:has-text('Xác nhận khẩn cấp')");
    await nu.waitForSelector(".tr-table tr.emg", { timeout: 8000 }).catch(() => {});
    ok(await nu.locator(".tr-table tr.emg", { hasText: w2.displayNo }).count() === 1, "vé được đánh dấu khẩn cấp trên giao diện");
    const board = (await HL("GET", "/api/queue/rooms/" + w2.room.id + "/display")).json.data;
    ok(board.next[0] && board.next[0].ticketId === w2.id, "TV/hàng đợi: vé khẩn cấp đứng đầu hàng của phòng", board.next.map((n) => n.displayNo));
    await nu.goto(`${WEB}/reception`);
    ok(await nu.locator(".rc-input").count() === 1 || (await nu.waitForSelector(".rc-input", { timeout: 5000 }).then(() => true).catch(() => false)), "điều dưỡng vẫn vào được quầy check-in qua menu");

    section("[G3] Admin: /system/rbac — vai trò, quyền, nhật ký");
        const adminApi = L.http((await L.login("admin@demo.local")).cookie);
        await adminApi("DELETE", "/api/rbac/roles/E2E_TEST"); // dọn dư lượng nếu lần trước dừng giữa chừng
        await ad.goto(WEB + "/system/rbac");
        await ad.waitForSelector(".rb-list li button", { timeout: 15000 });
        ok(await ad.locator(".rb-list li button").count() >= 8, "danh sách vai trò hiện đủ vai trò hệ thống");
        await ad.locator(".rb-list li button", { hasText: "R5" }).first().click();
        await ad.waitForSelector(".rb-detail .rb-perm", { timeout: 8000 });
        const emg = ad.locator(".rb-perm", { has: ad.locator("code", { hasText: /^queue:emergency$/ }) });
        ok(await emg.count() === 1 && !(await emg.locator("input").isChecked()), "lễ tân: quyền khẩn cấp đang TẮT");
        const chk = ad.locator(".rb-perm", { has: ad.locator("code", { hasText: /^queue:checkin$/ }) });
        ok(await chk.locator("input").isChecked(), "lễ tân: quyền check-in đang BẬT");
        await ad.locator(".rb-list li button", { hasText: "R1" }).first().click();
        await ad.waitForSelector(".rb-note", { timeout: 5000 });
        const lockedBox = ad.locator(".rb-perm", { has: ad.locator("code", { hasText: /^role:manage$/ }) }).locator("input");
        ok(await lockedBox.isDisabled() && await lockedBox.isChecked(), "ADMIN: quyền bắt buộc bị khoá, không gỡ được");
        await shot(ad, "rbac-roles");
        // Tạo vai trò thử, cấp 1 quyền, lưu, kiểm tra bằng API, rồi xoá
        await ad.click("button:has-text('Thêm vai trò')");
        await ad.click(".modal-footer button:has-text('Tạo vai trò')");
        await ad.waitForSelector(".Toastify__toast", { timeout: 4000 }).catch(() => {});
        ok(/mã và tên/i.test(await ad.locator(".Toastify__toast").first().innerText().catch(() => "")), "tạo vai trò thiếu mã/tên → bị nhắc");
        await ad.fill(".modal-body input >> nth=0", "e2e_test");
        await ad.fill(".modal-body input >> nth=1", "Vai trò kiểm thử E2E");
        await ad.click(".modal-footer button:has-text('Tạo vai trò')");
        await ad.waitForSelector(".rb-head h3:has-text('E2E_TEST')", { timeout: 8000 });
        ok(true, "tạo vai trò mới (mã tự viết HOA) và tự chọn vai trò đó");
        const med = ad.locator(".rb-perm", { has: ad.locator("code", { hasText: /^medicine:read$/ }) });
        await med.locator("input").check();
        ok(/\+1/.test(await ad.locator(".rb-save").innerText()), "chọn 1 quyền → hiện +1 thay đổi chưa lưu");
        await ad.click(".rb-save button:has-text('Lưu quyền')");
        await ad.waitForFunction(() => /Chưa có thay đổi/.test(document.querySelector(".rb-save").innerText), null, { timeout: 8000 });
        const saved = (await adminApi("GET", "/api/rbac/roles")).json.roles.find((r) => r.code === "E2E_TEST");
        ok(saved && saved.permissions.length === 1 && saved.permissions[0] === "medicine:read", "quyền đã lưu đúng vào server", saved && saved.permissions);
        await ad.click("button:has-text('Xoá vai trò')");
        await ad.click(".modal-footer button:has-text('Xoá')");
        await ad.waitForFunction(() => !document.body.innerText.includes("E2E_TEST"), null, { timeout: 8000 });
        ok(!((await adminApi("GET", "/api/rbac/roles")).json.roles.some((r) => r.code === "E2E_TEST")), "xoá vai trò thử → biến mất ở server");
        await ad.click(".rb-tabs button:has-text('Nhật ký thao tác')");
        await ad.waitForSelector(".rb-table tbody tr", { timeout: 8000 });
        await ad.selectOption(".rb-action", "ROLE_CREATE");
        await ad.waitForFunction(() => [...document.querySelectorAll(".rb-table tbody code")].length > 0 && [...document.querySelectorAll(".rb-table tbody code")].every((c) => c.innerText === "ROLE_CREATE"), null, { timeout: 8000 });
        const acts = await ad.locator(".rb-table tbody code").allInnerTexts();
        ok(acts.length > 0 && acts.every((x) => x === "ROLE_CREATE"), "lọc theo hành động chỉ còn dòng ROLE_CREATE (có vai trò vừa tạo)", acts.slice(0, 4));
    await ad.selectOption(".rb-action", "ROLE_DELETE");
    await ad.waitForFunction(() => { const c = [...document.querySelectorAll(".rb-table tbody code")]; return c.length > 0 && c.every((x) => x.innerText === "ROLE_DELETE"); }, null, { timeout: 8000 });
    ok(true, "lọc ROLE_DELETE hiện lần xoá vai trò vừa làm");
        await shot(ad, "rbac-audit");

        section("[G3b] Admin: /system/settings — cấu hình vận hành");
        await ad.goto(WEB + "/system/settings");
        await ad.waitForSelector(".st-table tbody tr", { timeout: 15000 });
        ok(await ad.locator(".st-table tbody tr").count() >= 11, "bảng hiện đủ các tham số");
        const grace = ad.locator("tr[data-key='GRACE_MIN'] input");
        const old = await grace.inputValue();
        await grace.fill("25");
        ok(/Lưu thay đổi \(1\)/.test(await ad.locator(".st-actions button").first().innerText()), "sửa 1 ô → nút Lưu hiện (1)");
        await ad.click(".st-actions button:has-text('Lưu thay đổi')");
        await ad.waitForSelector("tr[data-key='GRACE_MIN'].st-over", { timeout: 8000 });
        ok((await adminApi("GET", "/api/settings")).json.data.settings.find((s) => s.key === "GRACE_MIN").value === 25, "giá trị đã lưu đúng vào server");
        await ad.click("tr[data-key='GRACE_MIN'] button:has-text('Về mặc định')");
        await ad.waitForFunction(() => !document.querySelector("tr[data-key='GRACE_MIN'].st-over"), null, { timeout: 8000 });
        ok(old === await grace.inputValue(), "về mặc định trả lại đúng giá trị ban đầu");
        await shot(ad, "settings");
    
        section("[G3c] Bệnh viện duy nhất: quản trị sửa → trang công khai /hospital hiện đúng");
        await ad.goto(WEB + "/system/manage-hospital");
        await ad.waitForSelector("input[name='name']", { timeout: 15000 });
        await ad.waitForFunction(() => document.querySelector("input[name='name']").value.length > 0, null, { timeout: 8000 });
        const hName = await ad.inputValue("input[name='name']");
        await ad.fill("input[name='name']", hName + " (E2E)");
        await ad.click("button[type='submit']:has-text('Lưu thông tin')");
        await ad.waitForFunction((n) => !!Array.from(document.querySelectorAll(".Toastify__toast")).find((t) => /Đã lưu thông tin bệnh viện/.test(t.innerText)) && document.querySelector("input[name='name']").value === n, hName + " (E2E)", { timeout: 8000 });
        ok(true, "admin sửa tên bệnh viện và thấy thông báo đã lưu");
        const pubPg = await mk("hospital-public");
        await pubPg.goto(WEB + "/hospital");
        await pubPg.waitForSelector(".detail-clinic-container h3", { timeout: 15000 });
        ok((await pubPg.locator(".detail-clinic-container h3").first().innerText()) === hName + " (E2E)", "trang /hospital hiện tên vừa sửa");
        await pubPg.goto(WEB + "/detail-clinic/3");
        await pubPg.waitForSelector(".detail-clinic-container h3", { timeout: 15000 });
        ok(/\/hospital$/.test(pubPg.url()), "liên kết cũ /detail-clinic/:id chuyển về /hospital");
        await shot(pubPg, "hospital-public");
        await ad.fill("input[name='name']", hName);
        await ad.click("button[type='submit']:has-text('Lưu thông tin')");
        await ad.waitForFunction(() => !!Array.from(document.querySelectorAll(".Toastify__toast")).find((t) => /Đã lưu thông tin bệnh viện/.test(t.innerText)), null, { timeout: 8000 });
        ok((await adminApi("GET", "/api/hospital?lang=vi")).json.data.name === hName, "khôi phục tên bệnh viện");

        section("[G4] Thu ngân: /system/walk-in-billing — thu tiền bệnh nhân vãng lai");
    await L.cleanQueue(); // các vé từ mục trước còn chờ sẽ bị bác sĩ gọi trước
    const wb = await L.createWalkIn(HL, "Khach Thu Tien");
    ok(!!wb, "đăng ký vé vãng lai để thu tiền");
    let docLogin = null;
    for (const e of L.DOCTORS) { const l = await L.login(e); if (String(l.user.id) === String(wb.doctor.id)) { docLogin = l; break; } }
    const HDoc = L.http(docLogin.cookie);
    await HDoc("POST", "/api/queue/doctor/call-next");
    await HDoc("POST", "/api/queue/tickets/" + wb.id + "/start");
    await HDoc("POST", "/api/queue/tickets/" + wb.id + "/finish");
    const cs = await mk("cashier");
    await staffLogin(cs, "thungan@demo.local");
    await cs.goto(WEB + "/system/walk-in-billing");
    const wbRow = cs.locator(".wb-table tr", { hasText: wb.displayNo });
    await wbRow.first().waitFor({ timeout: 15000 });
    ok(/Chưa thu/.test(await wbRow.innerText()), "vé vãng lai đã khám xong hiện ở danh sách, chưa thu");
    await shot(cs, "walkin-billing");
    await wbRow.locator("button:has-text('Thu tiền')").click();
    await cs.waitForSelector(".modal-dialog .wb-amount", { timeout: 5000 });
    await cs.fill(".wb-amount", "");
    await cs.click(".modal-footer button:has-text('Xác nhận đã thu')");
    await cs.waitForSelector(".Toastify__toast", { timeout: 4000 }).catch(() => {});
    ok(/số tiền/i.test(await cs.locator(".Toastify__toast").first().innerText().catch(() => "")), "để trống số tiền → bị nhắc, chưa thu");
    await cs.fill(".wb-amount", "200000");
    await cs.selectOption(".modal-body select", "TRANSFER");
    await cs.click(".modal-footer button:has-text('Xác nhận đã thu')");
    await cs.waitForFunction((no) => [...document.querySelectorAll(".wb-table tr")].some((r) => r.innerText.includes(no) && /Đã thu/.test(r.innerText)), wb.displayNo, { timeout: 8000 });
    ok(/200\.000/.test(await wbRow.innerText()) && /Chuyển khoản/.test(await wbRow.innerText()), "dòng chuyển sang Đã thu 200.000 đ – Chuyển khoản");
    ok(await wbRow.locator("button:has-text('Thu tiền')").count() === 0, "đã thu rồi thì không còn nút Thu tiền");

    section("[G4b] Thu ngân /system/manage-payment và bác sĩ /doctor/manage-patient: dùng trạng thái hoá đơn/lịch hẹn thật");
    await cs.goto(WEB + "/system/manage-payment");
    await cs.waitForSelector(".cashier-table", { timeout: 15000 });
    ok(!/(S[56])/.test(await cs.locator(".stat-card").allInnerTexts().then((a) => a.join(" "))), "thẻ thống kê không còn nhãn mã S5/S6");
    await cs.locator(".stat-card.stat-paid").click();
    await cs.waitForSelector(".stat-card.stat-paid.card-active", { timeout: 5000 });
    ok(true, "lọc 'Đã thanh toán' (theo trạng thái hoá đơn PAID) hoạt động");
    await cs.locator(".stat-card:has-text('Chờ thanh toán')").click();
    await cs.waitForSelector(".stat-card:has-text('Chờ thanh toán').card-active", { timeout: 5000 });
    ok(true, "lọc 'Chờ thanh toán' (UNPAID) hoạt động");
    await shot(cs, "cashier-payments");
    await dr.goto(WEB + "/doctor/manage-patient");
    await dr.waitForSelector(".table-manage-patient table", { timeout: 15000 });
    ok(true, "bác sĩ mở được danh sách lịch hẹn (status CONFIRMED/FULFILLED)");

    section("[H] Bệnh nhân (khung điện thoại 420px): đăng nhập qua modal → /ve-kham → F5");
    const pt = await mk("patient", { width: 420, height: 900 });
    await pt.goto(`${WEB}/home`, { waitUntil: "domcontentloaded" });
    await pt.waitForTimeout(1500);
    if (!(await pt.getByPlaceholder("Nhập email của bạn...").count())) await pt.locator("text=/Lịch hẹn/i").first().click({ timeout: 5000 }).catch(() => {});
    await pt.getByPlaceholder("Nhập email của bạn...").fill("benhnhan1@demo.local", { timeout: 8000 });
    await pt.getByPlaceholder("Nhập mật khẩu...").fill(PW);
    await pt.getByPlaceholder("Nhập mật khẩu...").press("Enter");
    await pt.waitForTimeout(2500);
    await pt.goto(`${WEB}/ve-kham`, { waitUntil: "domcontentloaded" });
    await pt.waitForSelector(".mq-page", { timeout: 8000 }).catch(() => {});
    ok(pt.url().includes("/ve-kham"), "vào được /ve-kham sau đăng nhập", pt.url());
    const body = await pt.locator(".mq-page").innerText();
    ok(/Vé khám của tôi/.test(body), "hiện 'Vé khám của tôi'");
    ok(/Cập nhật trực tiếp/.test(await pt.locator(".mq-page").innerText()), "socket bệnh nhân nối: 'Cập nhật trực tiếp'");
    ok(!(await pt.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 2)), "không tràn ngang trên màn hình điện thoại 420px");
    await pt.reload({ waitUntil: "domcontentloaded" });
    await pt.waitForTimeout(2500);
    ok(pt.url().includes("/ve-kham"), "F5 ở /ve-kham không bị đẩy về /home (redux-persist)", pt.url());
    await shot(pt, "patient", { fullPage: true });
  } catch (e) {
    state.fail++; console.log("  ✗ LỖI KỊCH BẢN:", (e && e.stack) || e);
  } finally {
    await browser.close().catch(() => {});
    try { await L.cleanQueue(); } catch (e) { console.log("  (dọn hàng đợi lỗi:", e.message, ")"); }
    L.finish(() => {
      console.log(`\nLỗi console/trang ghi nhận: ${problems.length}`);
      problems.slice(0, 15).forEach((p) => console.log("  !", p));
    });
  }
})();
