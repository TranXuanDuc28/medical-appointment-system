# Báo cáo: kiểm tra độ bền của mô hình thời lượng khi dữ liệu thật khác mô phỏng

> Sinh tự động bởi `python -m ai_service robustness` – mô hình `20261112-1d315e5e` (KHÔNG huấn luyện lại), 800 buổi/kịch bản.
> Mỗi kịch bản đổi một (hoặc nhiều) giả định của bộ mô phỏng để mô tả một "bệnh viện khác"; dữ liệu dùng seed khác dữ liệu huấn luyện.
> Cột "Tái huấn luyện" dùng chỉ 40 buổi (~400 ca) của thế giới đó, minh hoạ cơ chế cold-start.
> Đây vẫn là **mô phỏng**: kết quả cho biết mô hình *không phụ thuộc mong manh vào đúng bộ giả định gốc*, không phải kết quả lâm sàng.

## 1. Sai số ETA bệnh nhân (MAE, phút – thấp hơn = tốt hơn)

| Kịch bản | TB (phút) | Cố định 15 phút | Trung bình khoa | Lịch sử bác sĩ | Mô hình đang triển khai | Tái huấn luyện từ 40 buổi | Độ phủ p10–p90 | Mô hình vs 15' | Mô hình vs lịch sử BS |
|---|---|---|---|---|---|---|---|---|---|
| 0. Gốc (đối chứng, seed khác) | 18.0 | 23.97 | 16.45 | 14.91 | 11.13 | 13.46 | 76% | 53.6% | 25.4% |
| 1. Nhiễu từng ca lớn hơn (σ 0,20→0,30) | 18.4 | 25.89 | 18.4 | 18.25 | 15.21 | 17.49 | 60% | 41.3% | 16.7% |
| 2. Nhiễu gấp đôi + 8% ca phức tạp | 19.2 | 28.69 | 20.44 | 22.29 | 19.51 | 24.21 | 47% | 32.0% | 12.5% |
| 3. Bác sĩ chậm hơn 20% | 21.2 | 32.96 | 20.32 | 17.8 | 19.61 | 16.44 | 66% | 40.5% | -10.2% |
| 4. Bác sĩ nhanh hơn 20% | 13.7 | 20.3 | 24.44 | 14.64 | 10.46 | 8.53 | 66% | 48.5% | 28.6% |
| 5. Thời lượng nền từng khoa lệch ±30% | 18.8 | 32.03 | 21.91 | 16.85 | 17.15 | 14.37 | 67% | 46.5% | -1.8% |
| 6. Tuổi & độ nặng gần như không ảnh hưởng | 17.2 | 21.7 | 13.69 | 12.93 | 11.16 | 12.23 | 66% | 48.6% | 13.7% |
| 7. Không có hiệu ứng mệt mỏi/áp lực hàng đợi | 18.0 | 26.74 | 16.28 | 16.07 | 13.55 | 14.01 | 73% | 49.3% | 15.7% |
| 8. Tốc độ bác sĩ chênh lệch lớn (σ 0,08→0,25) | 17.1 | 26.08 | 21.54 | 14.97 | 12.02 | 13.98 | 72% | 53.9% | 19.7% |
| 9. Buổi khám dài hơn (12–20 ca) | 16.9 | 31.29 | 21.62 | 19.83 | 13.38 | 18.58 | 77% | 57.2% | 32.5% |
| 10. Chưa có lịch sử bác sĩ (cold-start) | 17.0 | 20.91 | 15.34 | 15.34 | 12.22 | 11.85 | 74% | 41.6% | 20.3% |
| 11. Tổ hợp xấu nhất (3+5+6+7, nhiễu 0,35, 6% ca phức tạp) | 23.3 | 53.01 | 37.82 | 24.55 | 34.28 | 23.53 | 44% | 35.3% | -39.6% |

Mô hình thắng "cố định 15 phút" ở **12/12** kịch bản và thắng "lịch sử bác sĩ" ở **9/12** kịch bản (theo ETA MAE).

## 2. Sai số từng ca (MAE thời lượng, phút)

| Kịch bản | Cố định 15 phút | Trung bình khoa | Lịch sử bác sĩ | Mô hình đang triển khai | Tái huấn luyện từ 40 buổi |
|---|---|---|---|---|---|
| 0. Gốc (đối chứng, seed khác) | 6.69 | 6.03 | 5.87 | 3.51 | 4.14 |
| 1. Nhiễu từng ca lớn hơn (σ 0,20→0,30) | 7.32 | 6.76 | 6.65 | 4.84 | 5.56 |
| 2. Nhiễu gấp đôi + 8% ca phức tạp | 8.71 | 8.23 | 8.17 | 6.74 | 8.07 |
| 3. Bác sĩ chậm hơn 20% | 8.38 | 6.99 | 6.85 | 4.96 | 4.98 |
| 4. Bác sĩ nhanh hơn 20% | 5.57 | 6.15 | 4.91 | 3.19 | 3.05 |
| 5. Thời lượng nền từng khoa lệch ±30% | 7.92 | 6.7 | 6.13 | 4.43 | 4.39 |
| 6. Tuổi & độ nặng gần như không ảnh hưởng | 5.79 | 4.9 | 4.84 | 4.17 | 3.89 |
| 7. Không có hiệu ứng mệt mỏi/áp lực hàng đợi | 6.65 | 5.86 | 5.72 | 3.69 | 4.12 |
| 8. Tốc độ bác sĩ chênh lệch lớn (σ 0,08→0,25) | 6.81 | 6.32 | 5.66 | 3.59 | 4.18 |
| 9. Buổi khám dài hơn (12–20 ca) | 6.29 | 5.78 | 5.63 | 3.24 | 3.9 |
| 10. Chưa có lịch sử bác sĩ (cold-start) | 6.18 | 5.77 | 5.77 | 3.5 | 3.88 |
| 11. Tổ hợp xấu nhất (3+5+6+7, nhiễu 0,35, 6% ca phức tạp) | 11.05 | 9.2 | 8.36 | 8.48 | 8.29 |
