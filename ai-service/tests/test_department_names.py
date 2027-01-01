from ai_service.duration.schema import normalize_department


def test_ten_khoa_day_du_cua_benh_vien_duoc_nhan_ra():
    assert normalize_department("Cơ xương khớp & Cột sống") == "musculoskeletal"
    assert normalize_department("Thần kinh & Đột quỵ") == "neurology"
    assert normalize_department("Tiêu hóa & Gan mật") == "digestive"
    assert normalize_department("Hô hấp & Bệnh phổi") == "respiratory"
    assert normalize_department("Nhi khoa") is None
