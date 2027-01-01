# Đánh giá mô hình AI dự đoán thời lượng khám

## 1. Mô hình làm gì

Mô hình dự đoán **mỗi ca khám kéo dài bao nhiêu phút**. Hệ thống cộng thời lượng của những người đứng trước để ra thời gian chờ hiển thị cho bệnh nhân (ETA).

- Thuật toán: XGBoost, huấn luyện trên log(thời lượng). Phiên bản đang dùng: `20261112-1d315e5e`.
- Đặc trưng: chuyên khoa, giới tính, mức nặng, khám mới hay tái khám, đặt lịch hay vãng lai, tuổi, số bệnh nền, kinh nghiệm bác sĩ, giờ trong ngày, độ dài hàng đợi, thời lượng trung bình của bác sĩ.
- Hỗ trợ 8 chuyên khoa: Cơ xương khớp, Thần kinh, Tiêu hóa, Tim mạch, Tai mũi họng, Cột sống, Hô hấp, Nha khoa.

## 2. Dữ liệu

**Dữ liệu huấn luyện và đánh giá là dữ liệu mô phỏng**, không phải số liệu bệnh viện thật. Bộ mô phỏng sinh 29.874 ca trong 3.000 buổi khám theo các giả định ghi rõ (ví dụ ca nặng lâu hơn 40%, tái khám ngắn hơn 35%), có thêm nhiễu ngẫu nhiên. Chia tập theo buổi khám: 23.889 ca huấn luyện, 5.985 ca kiểm tra.

Vì vậy các con số dưới đây cho biết mô hình học lại được các giả định đó đến đâu, **chưa chứng minh được độ chính xác ở bệnh viện thật**.

Bộ dữ liệu Kaggle (10.000 dòng) chỉ có thời gian chờ, không có thời lượng khám, nên được dùng cho một nghiên cứu riêng: MAE 7,7 phút so với 12,8 phút của cách đoán trung bình. Bộ này có dấu hiệu là dữ liệu tổng hợp.

## 3. Kết quả trên tập kiểm tra mô phỏng

| Cách ước lượng | Sai số mỗi ca (MAE, phút) | Sai số ETA của bệnh nhân (MAE, phút) |
|---|---|---|
| Cố định 15 phút | 6,47 | 22,74 |
| Trung bình theo khoa | 5,77 | 14,49 |
| Trung bình lịch sử của bác sĩ | 5,69 | 14,13 |
| **XGBoost** | **3,15** | **7,79** |

- Sai số ETA giảm 65,7% so với cách tính cố định 15 phút.
- R² = 0,68. Khoảng dự đoán p10–p90 bao phủ 80,4% ca (mục tiêu 80%).
- Mục tiêu của đề cương (MAE ≤ 2,5 phút, R² ≥ 0,85) **chưa đạt**.

## 4. Khi vận hành trong ứng dụng

Con số 3,15 phút giả định mô hình nhận đủ mọi đặc trưng. Trong ứng dụng, "khám mới hay tái khám" được suy từ lịch sử khám (đã khám cùng chuyên khoa trong 90 ngày trước đó là tái khám). Mức nặng chỉ có khi bệnh nhân có phiếu triệu chứng. Đánh giá lại trên cùng tập kiểm tra:

| Đầu vào mô hình nhận được | MAE mỗi ca (phút) |
|---|---|
| Đủ mọi đặc trưng (lịch có phiếu triệu chứng) | 3,15 |
| Thiếu mức nặng (vãng lai, lịch không có phiếu) | 4,25 |
| Đối chứng: trung bình theo khoa, không dùng AI | 5,77 |

Quy ước 90 ngày là lựa chọn của nhóm phát triển, chưa lấy từ quy định chuyên môn. Bệnh nhân mới có lịch sử khám ở nơi khác sẽ bị tính là khám mới.

## 5. Độ bền và tác động lên hàng đợi

- Thử 12 kịch bản đổi giả định (bác sĩ nhanh, chậm, nhiễu lớn hơn…): mô hình tốt hơn cách cố định 15 phút ở 12/12, tốt hơn trung bình lịch sử bác sĩ ở 9/12. Kịch bản xấu nhất kém trung bình lịch sử 39,6%.
- Mô phỏng chọn bác sĩ cho khách vãng lai: dùng AI chỉ giảm thêm 0,36 phút chờ so với đếm số người đang chờ. **Giá trị chính của AI là báo thời gian chờ chính xác hơn, không phải làm bệnh nhân chờ ít hơn.**

## 6. Hạn chế và hướng phát triển

1. Lấy mức nặng cho cả khách vãng lai, ví dụ điều dưỡng chọn khi tiếp nhận.
2. Khi có từ 200 ca thật, xuất dữ liệu và huấn luyện lại (`python -m ai_service export-real`, rồi `train-duration --source real`).
3. Bổ sung các khoa chưa hỗ trợ: Mắt, Sản Phụ khoa, Nội tổng quát, Nhi.

## Nguồn số liệu

Mục 3 và 5 lấy từ `ai-service/reports/` (`duration_model.md`, `duration_robustness.md`, `queue_simulation.md`, `wait_time_kaggle.md`). Mục 4 đo lại (bỏ bớt đặc trưng đầu vào) bằng mô hình đang triển khai trên đúng tập kiểm tra đó. Điều chỉnh so với đề cương: `docs/DIEU_CHINH_SO_VOI_DE_CUONG.md`.
