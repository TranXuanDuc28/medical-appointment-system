# Báo cáo: mô phỏng luồng bệnh nhân – cân bằng tải bằng ước lượng thời gian chờ (C6)

> Sinh tự động bởi `python -m ai_service simulate-flow` – mô hình thời lượng `20261112-1d315e5e`, 200 buổi khám/kịch bản, hạt giống 42.

> ⚠️ **MÔ PHỎNG theo các giả định trong `reports/duration_model.md`, không phải bệnh viện thật.** Kết quả cho biết *nếu* thời lượng khám đúng như giả định thì cách chọn bác sĩ nào làm bệnh nhân chờ ít hơn; nó không thay thế đo đạc thực tế.

## 1. Câu hỏi và cách làm

Bệnh nhân vãng lai được hệ thống chọn bác sĩ trong một khoa (4 bác sĩ); bệnh nhân đã đặt lịch giữ bác sĩ mong muốn (gán ngẫu nhiên, không cân bằng). Mỗi chính sách chọn bác sĩ cho ca vãng lai theo một ước lượng thời gian chờ khác nhau; mọi chính sách dùng **cùng bệnh nhân, cùng nhiễu, cùng bác sĩ được chỉ định**, nên so sánh là ghép cặp. Chỉ số: thời gian chờ thật (từ lúc đến tới lúc bắt đầu khám), P90, tỉ lệ chờ > 30 phút, thời gian làm thêm sau khi đóng cửa nhận bệnh nhân.

| Chính sách | Cách ước lượng thời gian chờ của từng bác sĩ |
|---|---|
| Ngẫu nhiên | không ước lượng |
| **Hiện tại** (đếm người × 15') | số người đứng trước × 15 phút + phần còn lại của ca đang khám tính theo 15 phút |
| Trung bình lịch sử | như trên nhưng dùng thời lượng trung bình riêng của từng bác sĩ |
| ML | tổng thời lượng dự đoán từng ca đang chờ + phần còn lại của ca đang khám (dự đoán − đã khám) |
| Biết trước thời lượng thật | giới hạn trên, không làm được trong thực tế |

## A. Cơ sở (tải 90%, 35% vãng lai)

200 buổi, trung bình 41.9 bệnh nhân/buổi; 4 bác sĩ; tải 90%; vãng lai 35%; độ chênh tốc độ bác sĩ σ=0.08.

| Chính sách | Chờ TB (phút) | P90 (phút) | Chờ >30' | Làm thêm (phút) | Giảm so với HIỆN TẠI (95% CI) | Tốt hơn trong |
|---|---|---|---|---|---|---|
| Ngẫu nhiên (không cân bằng) | 31.86 | 81.4 | 38.4% | 107.7 | -12.02 [-13.19; -10.94] | 4% buổi |
| HIỆN TẠI: đếm người × 15' | 19.84 | 49.67 | 25.3% | 67.8 | — | — |
| Trung bình lịch sử bác sĩ | 19.81 | 49.99 | 25.0% | 67.5 | +0.02 [-0.11; +0.16] | 29% buổi |
| ML: tổng thời lượng dự đoán | 19.47 | 48.77 | 24.9% | 65.6 | +0.36 [+0.18; +0.56] | 56% buổi |
| Biết trước thời lượng thật (giới hạn trên) | 19.29 | 47.37 | 24.5% | 63.7 | +0.55 [+0.33; +0.76] | 60% buổi |

## B. Tải cao (95%, 60% vãng lai)

200 buổi, trung bình 44.0 bệnh nhân/buổi; 4 bác sĩ; tải 95%; vãng lai 60%; độ chênh tốc độ bác sĩ σ=0.08.

| Chính sách | Chờ TB (phút) | P90 (phút) | Chờ >30' | Làm thêm (phút) | Giảm so với HIỆN TẠI (95% CI) | Tốt hơn trong |
|---|---|---|---|---|---|---|
| Ngẫu nhiên (không cân bằng) | 37.04 | 89.45 | 44.7% | 119.1 | -16.29 [-17.54; -15.08] | 0% buổi |
| HIỆN TẠI: đếm người × 15' | 20.75 | 47.06 | 27.1% | 68.2 | — | — |
| Trung bình lịch sử bác sĩ | 20.62 | 46.31 | 26.9% | 65.8 | +0.13 [-0.03; +0.29] | 48% buổi |
| ML: tổng thời lượng dự đoán | 20.24 | 44.43 | 26.1% | 65.5 | +0.51 [+0.30; +0.72] | 65% buổi |
| Biết trước thời lượng thật (giới hạn trên) | 19.93 | 43.14 | 25.8% | 62.9 | +0.82 [+0.62; +1.03] | 73% buổi |

## C. Toàn bộ vãng lai (90%)

200 buổi, trung bình 41.9 bệnh nhân/buổi; 4 bác sĩ; tải 90%; vãng lai 100%; độ chênh tốc độ bác sĩ σ=0.08.

| Chính sách | Chờ TB (phút) | P90 (phút) | Chờ >30' | Làm thêm (phút) | Giảm so với HIỆN TẠI (95% CI) | Tốt hơn trong |
|---|---|---|---|---|---|---|
| Ngẫu nhiên (không cân bằng) | 36.44 | 89.75 | 43.3% | 122.3 | -20.06 [-21.29; -18.90] | 0% buổi |
| HIỆN TẠI: đếm người × 15' | 16.38 | 36.88 | 19.7% | 58.0 | — | — |
| Trung bình lịch sử bác sĩ | 16.24 | 36.53 | 19.8% | 58.0 | +0.13 [+0.02; +0.26] | 50% buổi |
| ML: tổng thời lượng dự đoán | 15.89 | 34.71 | 19.0% | 53.8 | +0.49 [+0.36; +0.62] | 70% buổi |
| Biết trước thời lượng thật (giới hạn trên) | 15.43 | 33.12 | 17.9% | 50.4 | +0.95 [+0.81; +1.09] | 88% buổi |

## D. Bác sĩ chênh tốc độ lớn (σ=0,3; 60% vãng lai)

200 buổi, trung bình 41.9 bệnh nhân/buổi; 4 bác sĩ; tải 90%; vãng lai 60%; độ chênh tốc độ bác sĩ σ=0.3.

| Chính sách | Chờ TB (phút) | P90 (phút) | Chờ >30' | Làm thêm (phút) | Giảm so với HIỆN TẠI (95% CI) | Tốt hơn trong |
|---|---|---|---|---|---|---|
| Ngẫu nhiên (không cân bằng) | 37.93 | 101.71 | 39.1% | 145.2 | -19.89 [-21.60; -18.21] | 0% buổi |
| HIỆN TẠI: đếm người × 15' | 18.04 | 43.83 | 21.6% | 71.8 | — | — |
| Trung bình lịch sử bác sĩ | 17.16 | 40.3 | 20.8% | 63.3 | +0.89 [+0.61; +1.19] | 64% buổi |
| ML: tổng thời lượng dự đoán | 17.09 | 40.19 | 20.6% | 64.5 | +0.95 [+0.65; +1.27] | 66% buổi |
| Biết trước thời lượng thật (giới hạn trên) | 16.49 | 37.45 | 20.1% | 59.1 | +1.56 [+1.27; +1.87] | 81% buổi |

![Chờ TB kịch bản A](figures/flow_wait_A.png)
![Chờ TB kịch bản D](figures/flow_wait_D.png)

## Kết luận (đọc kỹ trước khi trích)

1. **Cân bằng tải có giá trị lớn.** Kịch bản A: xếp ngẫu nhiên chờ TB 31.86 phút; xếp theo số người (cách hiện tại) 19.84 phút, giảm 38%.
2. **Dùng ML để chọn bác sĩ chỉ thêm rất ít** so với đếm người × 15' trong giả định gốc: kịch bản A giảm +0.36 phút chờ TB (95% CI +0.18 đến +0.56); ngay cả biết trước thời lượng thật cũng chỉ giảm +0.55 phút. Lý do: số người đứng trước đã là ước lượng khá tốt khi các bác sĩ và các ca không chênh nhau nhiều.
3. **Giá trị chính của ML nằm ở ETA hiển thị cho bệnh nhân**, không phải ở giảm thời gian chờ thật: sai số ETA giảm 65,7% so với cố định 15' (`reports/duration_model.md` mục 3).
4. Kịch bản D (bác sĩ chênh tốc độ lớn): chờ TB hiện tại 18.04, trung bình lịch sử 17.16, ML 17.09, biết trước 16.49 phút. Đây là điều kiện giả định, chưa kiểm chứng ở bệnh viện thật.
5. Hạn chế: một khoa/4 bác sĩ, FIFO, không ngắt ca hay khẩn cấp, bệnh nhân không đổi ý, thời lượng theo mô phỏng; ML dự đoán với `queue_length` cố định 3. Hướng và thứ tự các kết quả đáng tin hơn độ lớn tuyệt đối.
