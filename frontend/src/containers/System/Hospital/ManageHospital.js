import React, { useCallback, useEffect, useState, useRef } from "react";
import { useSelector } from "react-redux";
import {
  Building2,
  FileText,
  Image as ImageIcon,
  MapPin,
  Phone,
  RotateCcw,
  Save,
} from "lucide-react";
import MarkdownIt from "markdown-it";
import MdEditor from "react-markdown-editor-lite";
import Lightbox from "react-image-lightbox";
import { toast } from "react-toastify";
import { CommonUtils } from "../../../utils";
import { getHospital, saveHospital } from "../../../services/userServices";
import "./ManageHospital.scss";
import DraftNotice from "../../../components/draft/DraftNotice";
import { FormDraft, pickFields } from "../../../utils/formDraft";
import { tr } from "../../../utils/tr";

const mdParser = new MarkdownIt();
const DRAFT_FIELDS = ["name", "address", "phoneNumber", "contentHTML", "contentMarkdown"];
const EMPTY = {
  name: "",
  address: "",
  phoneNumber: "",
  contentHTML: "",
  contentMarkdown: "",
  image: "",
};

/**
 * Thông tin bệnh viện: quản lý nội dung hiển thị ở trang chủ và trang giới thiệu (/hospital).
 */
export default function ManageHospital() {
  const appLang = useSelector((state) => state.app.language);
  const [lang, setLang] = useState(appLang === "en" ? "en" : "vi");
  const [form, setForm] = useState(EMPTY);
  const [newImage, setNewImage] = useState("");
  const [fallback, setFallback] = useState(false);
  const [editorKey, setEditorKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [lightbox, setLightbox] = useState(false);
  const draft = useRef(new FormDraft("hospital"));
  const [draftAt, setDraftAt] = useState(null);

  useEffect(() => { draft.current.keep(pickFields(form, DRAFT_FIELDS)); }, [form]);
  const discardDraft = () => {
    const base = draft.current.discard();
    setForm((f) => ({ ...f, ...base }));
    setDraftAt(null);
    setEditorKey((k) => k + 1);
  };

  const load = useCallback(async () => {
    draft.current.stop();
    setDraftAt(null);
    setNewImage("");
    try {
      const res = await getHospital({ lang });
      if (res && res.errCode === 0) {
        const d = res.data;
        const loaded = {
          name: d.name || "",
          address: d.address || "",
          phoneNumber: d.phoneNumber || "",
          contentHTML: d.contentHTML || "",
          contentMarkdown: d.contentMarkdown || "",
          image: d.image || "",
        };
        const restored = draft.current.start(lang, pickFields(loaded, DRAFT_FIELDS));
        setForm(restored ? { ...loaded, ...restored.data } : loaded);
        setDraftAt(restored ? restored.at : null);
        setFallback(!!d.lang && d.lang !== lang);
      } else {
        setForm(EMPTY);
        setFallback(false);
      }
    } catch (e) {
      toast.error(tr("Không tải được thông tin bệnh viện", "Could not load hospital information"));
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
    if (e && e.preventDefault) e.preventDefault();
    if (busy) return;
    if (!form.name.trim()) {
      toast.error(tr("Vui lòng nhập tên bệnh viện", "Please enter the hospital name"));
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
        toast.success(tr("Đã lưu thông tin bệnh viện", "Hospital information saved"));
        draft.current.clear();
        load();
      } else toast.error((res && res.errMessage) || tr("Lưu không thành công", "Save failed"));
    } catch (err) {
      toast.error(
        (err &&
          err.response &&
          err.response.data &&
          err.response.data.errMessage) ||
          tr("Không kết nối được máy chủ", "Cannot reach the server")
      );
    }
    setBusy(false);
  };

  return (
    <div className="manage-hospital-container">
      <div className="mh-shell">
        <div className="mh-header-card">
          <div className="mh-header-left">
            <div className="mh-header-icon">
              <Building2 size={22} />
            </div>
            <div>
              <h2>{tr("Thông tin bệnh viện", "Hospital information")}</h2>
              <p>
                {tr("Nội dung hiển thị ở trang chủ và trang giới thiệu bệnh viện (/hospital).", "Content shown on the home page and the hospital page (/hospital).")}
              </p>
            </div>
          </div>

          <div className="mh-header-actions">
            <div className="mh-lang-switch" role="group" aria-label={tr("Ngôn ngữ", "Language")}>
              {["vi", "en"].map((l) => (
                <button
                  key={l}
                  type="button"
                  data-lang={l}
                  className={`mh-lang-btn ${lang === l ? "active" : ""}`}
                  onClick={() => setLang(l)}
                >
                  {l === "vi" ? "Tiếng Việt" : "English"}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="btn btn-outline-secondary"
              onClick={load}
              disabled={busy}
            >
              <RotateCcw size={14} />
              <span>{tr("Hoàn tác", "Discard")}</span>
            </button>
            <button
              type="button"
              className="btn btn-primary fw-bold"
              onClick={save}
              disabled={busy}
            >
              <Save size={15} />
              <span>{busy ? tr("Đang lưu...", "Saving...") : tr("Lưu thông tin", "Save information")}</span>
            </button>
          </div>
        </div>

        <div className="card shadow-sm mh-form-card">
          <div className="card-body">
            {fallback && (
              <div className="alert alert-warning py-2 mb-3">
                {tr("Chưa có bản dịch cho ngôn ngữ này, đang hiện bản tiếng Việt. Lưu để tạo bản dịch mới.", "No translation for this language yet, showing the Vietnamese version. Save to create the translation.")}
              </div>
            )}

            <DraftNotice at={draftAt} onDiscard={discardDraft} />
            <form onSubmit={save}>
              <div className="row g-3 mb-3">
                <div className="col-md-6">
                  <label className="form-label fw-bold mh-label-ic">
                    <Building2 size={15} />
                    <span>
                      {tr("Tên bệnh viện", "Hospital name")}{" "}<span className="text-danger">*</span>
                    </span>
                  </label>
                  <input
                    className="form-control"
                    name="name"
                    value={form.name}
                    onChange={set("name")}
                    maxLength={255}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label fw-bold mh-label-ic">
                    <MapPin size={15} />
                    <span>{tr("Địa chỉ", "Address")}</span>
                  </label>
                  <input
                    className="form-control"
                    name="address"
                    value={form.address}
                    onChange={set("address")}
                    maxLength={255}
                  />
                </div>
              </div>

              <div className="row g-3 mb-4">
                <div className="col-md-6">
                  <label className="form-label fw-bold mh-label-ic">
                    <Phone size={15} />
                    <span>{tr("Số điện thoại (dùng chung mọi ngôn ngữ)", "Phone number (shared by all languages)")}</span>
                  </label>
                  <input
                    className="form-control"
                    name="phoneNumber"
                    value={form.phoneNumber}
                    onChange={set("phoneNumber")}
                    maxLength={32}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label fw-bold mh-label-ic">
                    <ImageIcon size={15} />
                    <span>{tr("Ảnh đại diện (dùng chung mọi ngôn ngữ)", "Cover image (shared by all languages)")}</span>
                  </label>
                  <input
                    className="form-control"
                    type="file"
                    accept="image/*"
                    onChange={pickImage}
                  />
                  {form.image && (
                    <div
                      className="previewImage"
                      style={{ backgroundImage: `url(${form.image})` }}
                      onClick={() => setLightbox(true)}
                    />
                  )}
                </div>
              </div>

              <div className="mb-3">
                <label className="form-label fw-bold mh-label-ic">
                  <FileText size={15} />
                  <span>{tr("Giới thiệu chi tiết", "Detailed introduction")}</span>
                </label>
                <MdEditor
                  key={editorKey}
                  style={{ height: "360px" }}
                  renderHTML={(text) => mdParser.render(text)}
                  onChange={({ html, text }) =>
                    setForm((f) => ({
                      ...f,
                      contentHTML: html,
                      contentMarkdown: text,
                    }))
                  }
                  value={form.contentMarkdown}
                  placeholder={tr("Nhập giới thiệu bệnh viện (Markdown)...", "Enter the hospital introduction (Markdown)...")}
                />
                <small className="form-text text-muted">
                  {tr("Dùng Markdown; tiêu đề cấp 2 (##) tạo mục lục ở trang giới thiệu.", "Use Markdown; level 2 headings (##) build the table of contents on the introduction page.")}
                </small>
              </div>
            </form>
          </div>
        </div>
      </div>
      {lightbox && (
        <Lightbox
          mainSrc={form.image}
          onCloseRequest={() => setLightbox(false)}
        />
      )}
    </div>
  );
}
