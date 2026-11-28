"""Chạy các kịch bản mô phỏng luồng bệnh nhân (C6) và sinh `reports/queue_simulation.md` (lệnh `simulate-flow`)."""
from __future__ import annotations

import json

from ai_service.common import plots
from ai_service.common.registry import load_current
from ai_service.config import REPORTS_DIR, SEED
from ai_service.duration.queue_sim import POLICIES, Scenario, replicate

SCENARIOS = [
    Scenario("A. Cơ sở (tải 90%, 35% vãng lai)"),
    Scenario("B. Tải cao (95%, 60% vãng lai)", utilization=0.95, walkin_share=0.6),
    Scenario("C. Toàn bộ vãng lai (90%)", walkin_share=1.0),
    Scenario("D. Bác sĩ chênh tốc độ lớn (σ=0,3; 60% vãng lai)", walkin_share=0.6, speed_sigma=0.3),
]
LABEL = {
    "RANDOM": "Ngẫu nhiên (không cân bằng)",
    "COUNT_15": "HIỆN TẠI: đếm người × 15'",
    "HIST": "Trung bình lịch sử bác sĩ",
    "ML": "ML: tổng thời lượng dự đoán",
    "ORACLE": "Biết trước thời lượng thật (giới hạn trên)",
}


def run(reps: int = 200) -> dict:
    model, meta = load_current("duration")
    results = [replicate(model, sc, reps=reps) for sc in SCENARIOS]

    names = [LABEL[p] for p in POLICIES]
    fig_a = plots.bar(names, [results[0]["policies"][p]["mean_wait"] for p in POLICIES],
                      "Thời gian chờ TB – kịch bản A (phút, thấp = tốt)", "phút", "flow_wait_A.png", highlight=LABEL["COUNT_15"])
    fig_d = plots.bar(names, [results[3]["policies"][p]["mean_wait"] for p in POLICIES],
                      "Thời gian chờ TB – kịch bản D, bác sĩ chênh tốc độ (phút)", "phút", "flow_wait_D.png", highlight=LABEL["COUNT_15"])

    L = [
        "# Báo cáo: mô phỏng luồng bệnh nhân – cân bằng tải bằng ước lượng thời gian chờ (C6)", "",
        f"> Sinh tự động bởi `python -m ai_service simulate-flow` – mô hình thời lượng `{meta['version']}`, {reps} buổi khám/kịch bản, hạt giống {SEED}.", "",
        "> ⚠️ **MÔ PHỎNG theo các giả định trong `reports/duration_model.md`, không phải bệnh viện thật.** Kết quả cho biết "
        "*nếu* thời lượng khám đúng như giả định thì cách chọn bác sĩ nào làm bệnh nhân chờ ít hơn; nó không thay thế đo đạc thực tế.", "",
        "## 1. Câu hỏi và cách làm", "",
        "Bệnh nhân vãng lai được hệ thống chọn bác sĩ trong một khoa (4 bác sĩ); bệnh nhân đã đặt lịch giữ bác sĩ mong muốn (gán ngẫu nhiên, không cân bằng). "
        "Mỗi chính sách chọn bác sĩ cho ca vãng lai theo một ước lượng thời gian chờ khác nhau; mọi chính sách dùng **cùng bệnh nhân, cùng nhiễu, cùng bác sĩ được chỉ định**, "
        "nên so sánh là ghép cặp. Chỉ số: thời gian chờ thật (từ lúc đến tới lúc bắt đầu khám), P90, tỉ lệ chờ > 30 phút, thời gian làm thêm sau khi đóng cửa nhận bệnh nhân.", "",
        "| Chính sách | Cách ước lượng thời gian chờ của từng bác sĩ |", "|---|---|",
        "| Ngẫu nhiên | không ước lượng |",
        "| **Hiện tại** (đếm người × 15') | số người đứng trước × 15 phút + phần còn lại của ca đang khám tính theo 15 phút |",
        "| Trung bình lịch sử | như trên nhưng dùng thời lượng trung bình riêng của từng bác sĩ |",
        "| ML | tổng thời lượng dự đoán từng ca đang chờ + phần còn lại của ca đang khám (dự đoán − đã khám) |",
        "| Biết trước thời lượng thật | giới hạn trên, không làm được trong thực tế |", "",
    ]
    for r in results:
        sc = r["scenario"]
        L += [f"## {sc['name']}", "",
              f"{r['reps']} buổi, trung bình {r['patients_per_session']} bệnh nhân/buổi; {sc['doctors']} bác sĩ; tải {int(sc['utilization'] * 100)}%; "
              f"vãng lai {int(sc['walkin_share'] * 100)}%; độ chênh tốc độ bác sĩ σ={sc['speed_sigma']}.", "",
              "| Chính sách | Chờ TB (phút) | P90 (phút) | Chờ >30' | Làm thêm (phút) | Giảm so với HIỆN TẠI (95% CI) | Tốt hơn trong |",
              "|---|---|---|---|---|---|---|"]
        for pol in POLICIES:
            v = r["policies"][pol]
            if pol == "COUNT_15":
                ci, better = "—", "—"
            else:
                ci = f"{v['saved_vs_current_min']:+.2f} [{v['saved_ci95'][0]:+.2f}; {v['saved_ci95'][1]:+.2f}]"
                better = f"{v['better_in_pct_of_sessions']:.0f}% buổi"
            L.append(f"| {LABEL[pol]} | {v['mean_wait']} | {v['p90_wait']} | {v['over30_pct']}% | {v['overtime_min']} | {ci} | {better} |")
        L.append("")
    a, d = results[0]["policies"], results[3]["policies"]
    rand_gain = (1 - a["COUNT_15"]["mean_wait"] / a["RANDOM"]["mean_wait"]) * 100
    L += [f"![Chờ TB kịch bản A]({fig_a})", f"![Chờ TB kịch bản D]({fig_d})", "", "## Kết luận (đọc kỹ trước khi trích)", "",
          f"1. **Cân bằng tải có giá trị lớn.** Kịch bản A: xếp ngẫu nhiên chờ TB {a['RANDOM']['mean_wait']} phút; xếp theo số người (cách hiện tại) {a['COUNT_15']['mean_wait']} phút, giảm {rand_gain:.0f}%.",
          f"2. **Dùng ML để chọn bác sĩ chỉ thêm rất ít** so với đếm người × 15' trong giả định gốc: kịch bản A giảm {a['ML']['saved_vs_current_min']:+.2f} phút chờ TB "
          f"(95% CI {a['ML']['saved_ci95'][0]:+.2f} đến {a['ML']['saved_ci95'][1]:+.2f}); ngay cả biết trước thời lượng thật cũng chỉ giảm {a['ORACLE']['saved_vs_current_min']:+.2f} phút. "
          "Lý do: số người đứng trước đã là ước lượng khá tốt khi các bác sĩ và các ca không chênh nhau nhiều.",
          "3. **Giá trị chính của ML nằm ở ETA hiển thị cho bệnh nhân**, không phải ở giảm thời gian chờ thật: sai số ETA giảm 65,7% so với cố định 15' (`reports/duration_model.md` mục 3).",
          f"4. Kịch bản D (bác sĩ chênh tốc độ lớn): chờ TB hiện tại {d['COUNT_15']['mean_wait']}, trung bình lịch sử {d['HIST']['mean_wait']}, ML {d['ML']['mean_wait']}, biết trước {d['ORACLE']['mean_wait']} phút. "
          "Đây là điều kiện giả định, chưa kiểm chứng ở bệnh viện thật.",
          "5. Hạn chế: một khoa/4 bác sĩ, FIFO, không ngắt ca hay khẩn cấp, bệnh nhân không đổi ý, thời lượng theo mô phỏng; ML dự đoán với `queue_length` cố định 3. "
          "Hướng và thứ tự các kết quả đáng tin hơn độ lớn tuyệt đối.", ""]
    (REPORTS_DIR / "queue_simulation.md").write_text("\n".join(L), encoding="utf-8")
    (REPORTS_DIR / "queue_simulation.json").write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding="utf-8")
    return {"results": results}
