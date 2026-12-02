import React, { useCallback, useEffect, useState } from "react";
import { useSelector } from "react-redux";
import MarkdownIt from "markdown-it";
import MdEditor from "react-markdown-editor-lite";
import Lightbox from "react-image-lightbox";
import { toast } from "react-toastify";
import { CommonUtils } from "../../../utils";
import { getHospital, saveHospital } from "../../../services/userServices";
import "./ManageHospital.scss";

const mdParser = new MarkdownIt();
const EMPTY = { name: "", address: "", phoneNumber: "", contentHTML: "", contentMarkdown: "", image: "" };

/**
 * Thông tin bệnh viện (v3 pha 6b): hệ thống chỉ có một bệnh viện nên không còn chọn/thêm phòng khám.
 * Nội dung theo từng ngôn ngữ (vi/en); chưa có bản dịch thì ô nhập khởi đầu bằng bản tiếng Việt.
 */
export default function ManageHospital() {
  const appLang = useSelector((state) => state.app.language);
  const [lang, setLang] = useState(appLang === "en" ? "en" : "vi");
  const [form, setForm] = useState(EMPTY);
  const [newImage, setNewImage] = useState(""); // base64 ảnh mới chọn (rỗng = giữ ảnh cũ)
  const [fallback, setFallback] = useState(false);
  const [editorKey, setEditorKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [lightbox, setLightbox] = useState(false);

  const load = useCallback(async () => {
    setNewImage("");
    try {
      const res = await getHospital({ lang });
      if (res && res.errCode === 0) {
        const d = res.data;
        setForm({
          name: d.name || "",
          address: d.address || "",
          phoneNumber: d.phoneNumber || "",
          contentHTML: d.contentHTML || "",
          contentMarkdown: d.contentMarkdown || "",
          image: d.image || "",
        });
        setFallback(!!d.lang && d.lang !== lang);
      } else {
        setForm(EMPTY);
        setFallback(false);
      }
    } catch (e) {
      toast.error("Không tải được thông tin bệnh viện");
    }
    setEditorKey((k) => k + 1);
  }, [lang]);
  useEffect(() => {
    load();
  }, [load]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const pickImage = async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const base64 = await CommonUtils.getBase64(file);
    setNewImage(base64);
    setForm((f) => ({ ...f, image: base64 }));
  };

  const save = async (e) => {
    e.preventDefault();
    if (busy) return;
    if (!form.name.trim()) {
      toast.error("Vui lòng nhập tên bệnh viện");
      return;
    }
    setBusy(true);
    try {
      const res = await saveHospital({
        lang,
        name: form.name,
        address: form.address,
        phoneNumber: form.phoneNumber,
        contentHTML: form.contentHTML,
        contentMarkdown: form.contentMarkdown,
        ...(newImage ? { imageBase64: newImage } : {}),
      });
      if (res && res.errCode === 0) {
        toast.success("Đã lưu thông tin bệnh viện");
        load();
      } else toast.error((res && res.errMessage) || "Lưu không thành công");
    } catch (err) {
      toast.error((err && err.response && err.response.data && err.response.data.errMessage) || "Không kết nối được máy chủ");
    }
    setBusy(false);
  };

  return (
    <div className="manage-hospital-container">
      <div className="container-fluid">
        <div className="text-center mb-4">
          <h3 className="fw-bold">Thông tin bệnh viện</h3>
          <p className="text-muted">Nội dung hiển thị ở trang chủ và trang giới thiệu bệnh viện</p>
        </div>
        <div className="card">
          <div className="card-body">
            <div className="btn-group mb-3" role="group" aria-label="Ngôn ngữ">
              {["vi", "en"].map((l) => (
                <button
                  key={l}
                  type="button"
                  data-lang={l}
                  className={`btn ${lang === l ? "btn-primary" : "btn-outline-primary"}`}
                  onClick={() => setLang(l)}
                >
                  {l === "vi" ? "Tiếng Việt" : "English"}
                </button>
              ))}
            </div>
            {fallback && (
              <div className="alert alert-warning py-2">
                Chưa có bản dịch cho ngôn ngữ này, đang hiện bản tiếng Việt. Lưu để tạo bản dịch mới.
              </div>
            )}
            <form onSubmit={save}>
              <div className="form-group mb-3">
                <label className="form-label fw-bold">
                  <i className="fas fa-hospital me-2"></i>Tên bệnh viện <span className="text-danger">*</span>
                </label>
                <input className="form-control" name="name" value={form.name} onChange={set("name")} maxLength={255} />
              </div>
              <div className="form-group mb-3">
                <label className="form-label fw-bold">
                  <i className="fas fa-map-marker-alt me-2"></i>Địa chỉ
                </label>
                <input className="form-control" name="address" value={form.address} onChange={set("address")} maxLength={255} />
              </div>
              <div className="form-group mb-3">
                <label className="form-label fw-bold">
                  <i className="fas fa-phone me-2"></i>Số điện thoại (dùng chung mọi ngôn ngữ)
                </label>
                <input className="form-control" name="phoneNumber" value={form.phoneNumber} onChange={set("phoneNumber")} maxLength={32} />
              </div>
              <div className="form-group mb-3">
                <label className="form-label fw-bold">
                  <i className="fas fa-image me-2"></i>Ảnh đại diện (dùng chung mọi ngôn ngữ)
                </label>
                <input className="form-control" type="file" accept="image/*" onChange={pickImage} />
                {form.image && (
                  <div className="previewImage" style={{ backgroundImage: `url(${form.image})` }} onClick={() => setLightbox(true)} />
                )}
              </div>
              <div className="form-group mb-3">
                <label className="form-label fw-bold">
                  <i className="fas fa-edit me-2"></i>Giới thiệu
                </label>
                <MdEditor
                  key={editorKey}
                  style={{ height: "300px" }}
                  renderHTML={(text) => mdParser.render(text)}
                  onChange={({ html, text }) => setForm((f) => ({ ...f, contentHTML: html, contentMarkdown: text }))}
                  value={form.contentMarkdown}
                  placeholder="Nhập giới thiệu bệnh viện (Markdown)..."
                />
                <small className="form-text text-muted">Dùng Markdown; tiêu đề cấp 2 (##) tạo mục lục ở trang giới thiệu.</small>
              </div>
              <div className="d-flex justify-content-end gap-2">
                <button type="button" className="btn btn-secondary" onClick={load} disabled={busy}>
                  <i className="fas fa-undo me-2"></i>Hoàn tác
                </button>
                <button type="submit" className="btn btn-primary" disabled={busy}>
                  {busy ? "Đang lưu..." : "Lưu thông tin"}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
      {lightbox && <Lightbox mainSrc={form.image} onCloseRequest={() => setLightbox(false)} />}
    </div>
  );
}
