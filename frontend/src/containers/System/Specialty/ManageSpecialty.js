import React, { Component } from "react";
import { connect } from "react-redux";
import {
  FileText,
  Image as ImageIcon,
  Info,
  RotateCcw,
  Save,
  Stethoscope,
} from "lucide-react";
import "./ManageSpecialty.scss";
import MarkdownIt from "markdown-it";
import MdEditor from "react-markdown-editor-lite";
import { CommonUtils, LANGUAGE, CRUD_ACTION } from "../../../utils";
import {
  createNewSpecialty,
  getAllDetailSpecialtyById,
  getAllSpecialty,
} from "../../../services/userServices";
import { toast } from "react-toastify";
import Lightbox from "react-image-lightbox";
import Select from "react-select";
import DraftNotice from "../../../components/draft/DraftNotice";
import { FormDraft, pickFields } from "../../../utils/formDraft";
import { tr } from "../../../utils/tr";

const mdParser = new MarkdownIt();

const LIFECARE_SELECT_THEME = (theme) => ({
  ...theme,
  borderRadius: 8,
  colors: {
    ...theme.colors,
    primary: "#0f766e",
    primary75: "#0d9488",
    primary50: "#ccfbf1",
    primary25: "#e8f7f3",
  },
});

const DRAFT_FIELDS = ["name", "description", "contentHTML", "contentMarkdown"];

class ManageSpecialty extends Component {
  constructor(props) {
    super(props);
    this.draft = new FormDraft("specialty");
    this.state = {
      name: "",
      description: "",
      imageBase64: "",
      contentHTML: "",
      contentMarkdown: "",
      isSubmitting: false,
      previewImageUrl: "",
      isOpen: false,
      lang: "",
      hasOldData: false,
      arrAllSpecialty: [],
    };
  }
  async componentDidMount() {
    this.openDraft("new");
    await this.getAllSpecialty();
  }

  openDraft = (id) => {
    const restored = this.draft.start(id, pickFields(this.state, DRAFT_FIELDS));
    this.setState({ ...(restored ? restored.data : {}), draftAt: restored ? restored.at : null });
  };

  discardDraft = () => this.setState({ ...this.draft.discard(), draftAt: null });

  async componentDidUpdate(prevProps, prevState, snapshot) {
    this.draft.keep(pickFields(this.state, DRAFT_FIELDS));
    if (this.props.language !== prevProps.language) {
      this.draft.stop(); // đổi ngôn ngữ không được coi là bỏ nháp
      this.resetForm();
      await this.getAllSpecialty();
    }
  }
  getAllSpecialty = async () => {
    let res = await getAllSpecialty({ lang: "vi" });
    if (res && res.errCode === 0) {
      console.log("check res", res);
      let dataSelect = this.buildDataInputSelect(res.data, "SPECIALTYS");

      this.setState({
        arrAllSpecialty: dataSelect,
      });
    }
  };
  buildDataInputSelect = (inputData, type) => {
    let result = [];
    let language = this.props.language;
    if (inputData && inputData.length > 0) {
      if (type === "SPECIALTYS") {
        inputData.map((item, index) => {
          let object = {};
          let labelEn = `${item.name}`;
          let labelVi = `${item.name}`;
          object.value = item.id;
          object.label = language === LANGUAGE.VI ? labelVi : labelEn;
          result.push(object);
        });
      }
    }
    return result;
  };
  handleOnchangeInput = (event, id) => {
    let stateCopy = { ...this.state };
    stateCopy[id] = event.target.value;
    this.setState({
      ...stateCopy,
    });
  };

  handleEditorChange = ({ html, text }) => {
    this.setState({
      contentHTML: html,
      contentMarkdown: text,
    });
  };

  handleOnchangeImage = async (event) => {
    let data = event.target.files;
    let file = data[0];
    if (file) {
      let base64 = await CommonUtils.getBase64(file);
      this.setState({
        imageBase64: base64,
        previewImageUrl: URL.createObjectURL(file),
      });
    }
  };
  openPreviewImage = () => {
    if (!this.state.previewImageUrl) return;
    this.setState({
      isOpen: true,
    });
  };
  validateForm = () => {
    const { name, contentMarkdown } = this.state;
    // if (!name.trim()) {
    //   toast.error("Vui lòng nhập tên chuyên khoa");
    //   return false;
    // }
    if (!contentMarkdown) {
      toast.error(tr("Vui lòng nhập mô tả chuyên khoa", "Please enter the specialty description"));
      return false;
    }
    return true;
  };

  handleSaveNewSpecialty = async () => {
    if (!this.validateForm()) return;
    this.setState({ isSubmitting: true });
    let { hasOldData } = this.state;
    console.log("specialtyData?");
    try {
      const specialtyData = {
        specialtyId: this.state.selectedOption?.value,
        name: this.state.name,
        description: this.state.description,
        imageBase64: this.state.imageBase64,
        contentHTML: this.state.contentHTML,
        contentMarkdown: this.state.contentMarkdown,
        action: hasOldData === true ? CRUD_ACTION.UPDATE : CRUD_ACTION.CREATE,
        lang: this.props.language,
      };
      console.log("specialtyData", specialtyData);
      let res = await createNewSpecialty(specialtyData);
      console.log("check res specialty", res);
      if (res && res.errCode === 0) {
        toast.success(tr("Thêm chuyên khoa mới thành công!", "New specialty added!"));
        this.resetForm();
      } else {
        toast.error(res?.errMessage || tr("Có lỗi xảy ra khi thêm chuyên khoa", "Could not add the specialty"));
      }
    } catch (error) {
      toast.error(tr("Có lỗi xảy ra khi thêm phòng khám", "Could not add the clinic"));
    } finally {
      this.setState({ isSubmitting: false });
    }
  };
  resetForm = () => {
    this.draft.clear();
    this.setState({
      name: "",
      description: "",
      imageBase64: "",
      contentHTML: "",
      contentMarkdown: "",
      selectedOption: null, // reset option
      previewImageUrl: "", // reset ảnh
      hasOldData: false, // reset về trạng thái thêm mới
    }, () => this.openDraft("new"));

    // Nếu muốn xoá cả file input (tên file ảnh hiển thị), bạn cần clear thủ công:
    if (this.fileInputRef) {
      this.fileInputRef.value = ""; // reset tên file chọn
    }
  };
  handleChangeSelect = async (selectedOption) => {
    this.draft.stop();
    this.setState({ selectedOption });
    if (selectedOption) {
      console.log("selectedOption", selectedOption);
      let id = selectedOption.value;
      let res = await getAllDetailSpecialtyById({
        id,
        lang: this.props.language,
      });
      console.log("check res ...", res);
      if (res && res.errCode === 0 && res.data) {
        this.setState({
          name: res.data.specialtyData[0].name,
          description: res.data.specialtyMarkdown?.[0]?.description || "",
          imageBase64: res.data.image,
          contentHTML: res.data.specialtyMarkdown[0].contentHTML,
          contentMarkdown: res.data.specialtyMarkdown[0].contentMarkdown,
          previewImageUrl: res.data.image,
          hasOldData: true,
        }, () => this.openDraft(id));
        console.log("check data", res.data.specialtyMarkdown);
      } else {
        // Nếu không có dữ liệu, reset form về trạng thái tạo mới
        this.setState({
          name: "",
          imageBase64: "",
          contentHTML: "",
          contentMarkdown: "",
          hasOldData: false,
          previewImageUrl: "",
        }, () => this.openDraft(id));
      }
    }
  };
  render() {
    const { hasOldData, isSubmitting } = this.state;
    const isVi = this.props.language !== LANGUAGE.EN;
    return (
      <div className="manage-specialty-container">
        <div className="ms-admin-shell">
          <div className="ms-header-card">
            <div className="ms-header-left">
              <div className="ms-header-icon">
                <Stethoscope size={22} />
              </div>
              <div>
                <h2>
                  {isVi ? "Quản lý chuyên khoa" : "Specialty Management"}
                </h2>
                <p>
                  {isVi
                    ? "Thêm mới hoặc cập nhật thông tin, ảnh đại diện và mô tả chi tiết cho từng chuyên khoa."
                    : "Create or update clinical specialty details, cover photos, and descriptions."}
                </p>
              </div>
            </div>
            <div className="ms-header-actions">
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={this.resetForm}
                disabled={isSubmitting}
              >
                <RotateCcw size={14} />
                <span>{isVi ? "Làm mới" : "Reset"}</span>
              </button>
              <button
                type="button"
                className="btn btn-primary fw-bold"
                onClick={() => this.handleSaveNewSpecialty()}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <span
                      className="spinner-border spinner-border-sm"
                      role="status"
                      aria-hidden="true"
                    ></span>
                    <span>{isVi ? "Đang lưu..." : "Saving..."}</span>
                  </>
                ) : (
                  <>
                    <Save size={15} />
                    <span>
                      {hasOldData
                        ? isVi
                          ? "Cập nhật chuyên khoa"
                          : "Update Specialty"
                        : isVi
                        ? "Lưu chuyên khoa"
                        : "Save Specialty"}
                    </span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="card shadow-sm ms-form-card">
            <div className="card-body">
              <DraftNotice at={this.state.draftAt} onDiscard={this.discardDraft} en={!isVi} />
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  this.handleSaveNewSpecialty();
                }}
              >
                <div className="row g-3 mb-3">
                  <div className="col-md-6">
                    <label className="form-label fw-bold ms-label-ic">
                      <Stethoscope size={15} />
                      <span>
                        {isVi ? "Tên chuyên khoa" : "Specialty Name"}{" "}
                        <span className="text-danger">*</span>
                      </span>
                    </label>
                    <Select
                      value={this.state.selectedOption}
                      onChange={this.handleChangeSelect}
                      options={this.state.arrAllSpecialty}
                      placeholder={
                        isVi
                          ? "Chọn chuyên khoa có sẵn để sửa..."
                          : "Select an existing specialty..."
                      }
                      theme={LIFECARE_SELECT_THEME}
                    />
                    <input
                      className="form-control mt-2"
                      type="text"
                      placeholder={
                        isVi
                          ? "Nhập tên chuyên khoa..."
                          : "Enter specialty name..."
                      }
                      value={this.state.name}
                      onChange={(event) =>
                        this.handleOnchangeInput(event, "name")
                      }
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label fw-bold ms-label-ic">
                      <ImageIcon size={15} />
                      <span>{isVi ? "Ảnh chuyên khoa" : "Specialty Image"}</span>
                    </label>
                    <input
                      className="form-control"
                      type="file"
                      accept="image/*"
                      ref={(ref) => (this.fileInputRef = ref)}
                      onChange={this.handleOnchangeImage}
                    />
                    <small className="form-text text-muted">
                      {isVi
                        ? "Chọn ảnh đại diện cho chuyên khoa (JPG, PNG, GIF)"
                        : "Choose cover image (JPG, PNG, GIF)"}
                    </small>
                    {this.state.imageBase64 && (
                      <div
                        className="previewImage"
                        style={{
                          backgroundImage: `url(${this.state.previewImageUrl})`,
                        }}
                        onClick={() => {
                          this.openPreviewImage();
                        }}
                      ></div>
                    )}
                  </div>
                </div>
                <div className="mb-3">
                  <label className="form-label fw-bold ms-label-ic">
                    <Info size={15} />
                    <span>
                      {isVi
                        ? "Mô tả ngắn chuyên khoa (hiển thị trên thẻ card)"
                        : "Short Summary (shown on cards)"}
                    </span>
                  </label>
                  <textarea
                    className="form-control"
                    rows="2"
                    placeholder={
                      isVi
                        ? "Nhập mô tả ngắn gọn về bệnh lý điều trị của chuyên khoa..."
                        : "Enter a brief summary of treated conditions..."
                    }
                    value={this.state.description}
                    onChange={(event) =>
                      this.handleOnchangeInput(event, "description")
                    }
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label fw-bold ms-label-ic">
                    <FileText size={15} />
                    <span>
                      {isVi ? "Mô tả chuyên khoa" : "Detailed Description"}{" "}
                      <span className="text-danger">*</span>
                    </span>
                  </label>
                  <MdEditor
                    style={{ height: "340px" }}
                    renderHTML={(text) => mdParser.render(text)}
                    onChange={this.handleEditorChange}
                    value={this.state.contentMarkdown}
                    placeholder={
                      isVi
                        ? "Nhập mô tả chi tiết chuyên khoa..."
                        : "Enter detailed specialty description..."
                    }
                  />
                  <small className="form-text text-muted">
                    {isVi
                      ? "Sử dụng Markdown để định dạng nội dung."
                      : "Use Markdown to format content."}
                  </small>
                </div>
              </form>
            </div>
          </div>
        </div>
        {this.state.isOpen === true && (
          <Lightbox
            mainSrc={this.state.previewImageUrl}
            onCloseRequest={() =>
              this.setState({
                isOpen: false,
              })
            }
          />
        )}
      </div>
    );
  }
}

const mapStateToProps = (state) => ({
  language: state.app.language,
});

export default connect(mapStateToProps)(ManageSpecialty);
