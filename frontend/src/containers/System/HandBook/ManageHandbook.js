import React, { Component } from "react";
import { connect } from "react-redux";
import {
  BookOpen,
  Calendar,
  FileText,
  Image as ImageIcon,
  RotateCcw,
  Save,
  Tag,
  User,
  UserCheck,
} from "lucide-react";
import MarkdownIt from "markdown-it";
import MdEditor from "react-markdown-editor-lite";
import { CommonUtils, CRUD_ACTION, LANGUAGE } from "../../../utils";
import {
  createNewHandBook,
  getAllDetailHandBookById,
  getAllHandBook,
} from "../../../services/userServices";
import { toast } from "react-toastify";
import "./ManageHandbook.scss";
import Lightbox from "react-image-lightbox";
import Select from "react-select";
import DraftNotice from "../../../components/draft/DraftNotice";
import { FormDraft, pickFields } from "../../../utils/formDraft";
import { tr } from "../../../utils/tr";

const mdParser = new MarkdownIt(/* Markdown-it options */);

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

const DRAFT_FIELDS = ["title", "contentHTML", "contentMarkdown", "authors", "reviewers", "published", "updated", "category"];

class ManageHandBook extends Component {
  constructor(props) {
    super(props);
    this.draft = new FormDraft("handbook");
    this.state = {
      title: "",
      imageBase64: "",
      contentHTML: "",
      contentMarkdown: "",
      authors: "Life Care Team",
      reviewers: "",
      published: "",
      updated: "",
      category: tr("Cẩm nang", "Handbook"),
      isSubmitting: false,
      selectedOption: "",
      hasOldData: false,
      previewImageUrl: "",
      isOpen: false,
      arrAllHandBook: [],
    };
  }

  async componentDidMount() {
    // Set default dates
    const today = new Date().toISOString().split("T")[0];
    this.setState({
      published: today,
      updated: today,
    }, () => this.openDraft("new"));
    await this.getAllHandBook();
  }

  openDraft = (id) => {
    const restored = this.draft.start(id, pickFields(this.state, DRAFT_FIELDS));
    this.setState({ ...(restored ? restored.data : {}), draftAt: restored ? restored.at : null });
  };

  discardDraft = () => this.setState({ ...this.draft.discard(), draftAt: null });

  async componentDidUpdate(prevProps, prevState, snapshot) {
    this.draft.keep(pickFields(this.state, DRAFT_FIELDS));
    if (this.props.language !== prevProps.language) {
      await this.getAllHandBook();
    }
  }
  getAllHandBook = async (lang) => {
    try {
      let res = await getAllHandBook({ lang: "vi" });
      console.log(" res AllHandBook", res);
      if (res && res.errCode === 0) {
        let dataSelect = this.buildDataInputSelect(res.data, "HANDBOOKS");
        this.setState({
          arrAllHandBook: dataSelect,
        });
        console.log("arrAllHandBook", this.state.arrAllHandBook);
      }
    } catch (error) {
      console.error("Error fetching handbooks:", error);
      toast.error(tr("Có lỗi xảy ra khi tải danh sách cẩm nang", "Could not load the handbook list"));
    }
  };
  buildDataInputSelect = (inputData, type) => {
    let result = [];
    let language = this.props.language;
    if (inputData && inputData.length > 0) {
      if (type === "HANDBOOKS") {
        inputData.map((item, index) => {
          let object = {};
          let labelEn = `${item.handbookData[0].title}`;
          let labelVi = `${item.handbookData[0].title}`;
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
    console.log("html: " + html + " text :" + text);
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
    const { title, contentMarkdown, authors, category } = this.state;

    // if (!title.trim()) {
    //   toast.error("Vui lòng nhập tiêu đề cẩm nang");
    //   return false;
    // }

    if (!contentMarkdown) {
      toast.error(tr("Vui lòng nhập nội dung cẩm nang", "Please enter the article content"));
      return false;
    }

    if (!authors) {
      toast.error(tr("Vui lòng nhập tác giả", "Please enter the author"));
      return false;
    }

    if (!category) {
      toast.error(tr("Vui lòng chọn danh mục", "Please choose a category"));
      return false;
    }

    return true;
  };

  handleSaveNewHandBook = async () => {
    if (!this.validateForm()) {
      return;
    }

    this.setState({ isSubmitting: true });
    let { hasOldData } = this.state;

    try {
      // Prepare data with new fields
      const handbookData = {
        lang: this.props.language,
        handbookId: this.state.selectedOption.value,
        title: this.state.title,
        imageBase64: this.state.imageBase64,
        contentHTML: this.state.contentHTML,
        contentMarkdown: this.state.contentMarkdown,
        authors: this.state.authors
          ? this.state.authors.split(",").map((a) => a.trim())
          : [],
        reviewers: this.state.reviewers
          ? this.state.reviewers.split(",").map((r) => r.trim())
          : [],
        published: this.state.published,
        updated: this.state.updated,
        category: this.state.category,
        action: hasOldData === true ? CRUD_ACTION.UPDATE : CRUD_ACTION.CREATE,
      };

      let res = await createNewHandBook(handbookData);

      if (res && res.errCode === 0) {
        toast.success(tr("Thêm cẩm nang mới thành công!", "New article added!"));
        this.resetForm();
      } else {
        toast.error(res?.errMessage || tr("Có lỗi xảy ra khi thêm cẩm nang", "Could not add the article"));
      }
    } catch (error) {
      console.error("Error creating handbook:", error);
      toast.error(tr("Có lỗi xảy ra khi thêm cẩm nang", "Could not add the article"));
    } finally {
      this.setState({ isSubmitting: false });
    }
  };

  resetForm = () => {
    const today = new Date().toISOString().split("T")[0];
    this.draft.clear();
    this.setState({
      title: "",
      imageBase64: "",
      contentHTML: "",
      contentMarkdown: "",
      authors: "Life Care Team",
      reviewers: "",
      published: today,
      updated: today,
      category: tr("Cẩm nang", "Handbook"),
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
      let lang = this.props.language;
      let res = await getAllDetailHandBookById({ id, lang });
      console.log("get handbook detal by id", res);
      if (res && res.errCode === 0 && res.data) {
        this.setState({
          title: res.data.handbookData.title,
          imageBase64: res.data.image,
          contentHTML: res.data.handbookMarkdown.contentHTML,
          contentMarkdown: res.data.handbookMarkdown.contentMarkdown,
          authors: Array.isArray(res.data.authors)
            ? res.data.authors.join(", ")
            : res.data.authors || "",
          reviewers: Array.isArray(res.data.reviewers)
            ? res.data.reviewers.join(", ")
            : res.data.reviewers || "",
          published: res.data.published,
          updated: res.data.updated,
          category: tr("Cẩm nang", "Handbook"),
          previewImageUrl: res.data.image,
          hasOldData: true,
        }, () => this.openDraft(id));
      } else {
        // Nếu không có dữ liệu, reset form về trạng thái tạo mới
        const today = new Date().toISOString().split("T")[0];
        this.setState({
          title: "",
          address: "",
          imageBase64: "",
          contentHTML: "",
          contentMarkdown: "",
          authors: "",
          reviewers: "",
          published: today,
          updated: today,
          category: tr("Cẩm nang", "Handbook"),
          selectedOption: null, // reset option
          hasOldData: false,
          previewImageUrl: "",
        }, () => this.openDraft("new"));
      }
    }
  };

  render() {
    let { isSubmitting, hasOldData } = this.state;
    const isVi = this.props.language !== LANGUAGE.EN;

    return (
      <div className="manage-handbook-container">
        <div className="mhb-shell">
          <div className="mhb-header-card">
            <div className="mhb-header-left">
              <div className="mhb-header-icon">
                <BookOpen size={22} />
              </div>
              <div>
                <h2>{isVi ? "Quản lý cẩm nang" : "Health Handbook Manager"}</h2>
                <p>
                  {isVi
                    ? "Soạn mới hoặc chỉnh sửa bài viết kiến thức y khoa hiển thị trên cổng Sống khỏe."
                    : "Create or update doctor-reviewed articles for the Healthy Living portal."}
                </p>
              </div>
            </div>
            <div className="mhb-header-actions">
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
                onClick={() => this.handleSaveNewHandBook()}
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
                          ? "Cập nhật cẩm nang"
                          : "Update Article"
                        : isVi
                        ? "Lưu cẩm nang"
                        : "Save Article"}
                    </span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="card shadow-sm mhb-form-card">
            <div className="card-body">
              <DraftNotice at={this.state.draftAt} onDiscard={this.discardDraft} en={!isVi} />
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  this.handleSaveNewHandBook();
                }}
              >
                {/* Row 1: Title + Category & Cover Image */}
                <div className="row g-3 mb-3">
                  <div className="col-md-7">
                    <label className="form-label fw-bold mhb-label-ic">
                      <BookOpen size={15} />
                      <span>
                        {isVi ? "Tiêu đề cẩm nang" : "Article Title"}{" "}
                        <span className="text-danger">*</span>
                      </span>
                    </label>
                    <Select
                      value={this.state.selectedOption}
                      onChange={this.handleChangeSelect}
                      options={this.state.arrAllHandBook}
                      placeholder={
                        isVi
                          ? "Chọn cẩm nang có sẵn để chỉnh sửa..."
                          : "Select existing article..."
                      }
                      theme={LIFECARE_SELECT_THEME}
                    />
                    <input
                      className="form-control mt-2"
                      type="text"
                      placeholder={
                        isVi ? "Nhập tên cẩm nang..." : "Enter article title..."
                      }
                      value={this.state.title}
                      onChange={(event) =>
                        this.handleOnchangeInput(event, "title")
                      }
                      required
                    />
                  </div>

                  <div className="col-md-5 d-flex flex-column gap-2">
                    <div>
                      <label className="form-label fw-bold mhb-label-ic">
                        <Tag size={15} />
                        <span>
                          {isVi ? "Danh mục" : "Category"}{" "}
                          <span className="text-danger">*</span>
                        </span>
                      </label>
                      <select
                        className="form-select"
                        value={this.state.category}
                        onChange={(event) =>
                          this.handleOnchangeInput(event, "category")
                        }
                      >
                        <option value="Cẩm nang">{tr("Cẩm nang", "Handbook")}</option>
                        <option value="Sức khỏe">{tr("Sức khỏe", "Health")}</option>
                        <option value="Dinh dưỡng">{tr("Dinh dưỡng", "Nutrition")}</option>
                        <option value="Thể thao">{tr("Thể thao", "Sports")}</option>
                        <option value="Tâm lý">{tr("Tâm lý", "Psychology")}</option>
                        <option value="Bệnh lý">{tr("Bệnh lý", "Conditions")}</option>
                        <option value="Thuốc">{tr("Thuốc", "Medicines")}</option>
                        <option value="Khác">{tr("Khác", "Other")}</option>
                      </select>
                    </div>

                    <div>
                      <label className="form-label fw-bold mhb-label-ic">
                        <ImageIcon size={15} />
                        <span>{isVi ? "Ảnh đại diện" : "Cover Image"}</span>
                      </label>
                      <input
                        className="form-control"
                        type="file"
                        accept="image/*"
                        ref={(ref) => (this.fileInputRef = ref)}
                        onChange={(event) => this.handleOnchangeImage(event)}
                      />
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
                </div>

                {/* Row 2: 4-column Metadata (Authors, Reviewers, Published, Updated) */}
                <div className="row g-3 mb-3">
                  <div className="col-md-3">
                    <label className="form-label fw-bold mhb-label-ic">
                      <User size={15} />
                      <span>
                        {isVi ? "Tác giả" : "Authors"}{" "}
                        <span className="text-danger">*</span>
                      </span>
                    </label>
                    <input
                      className="form-control"
                      type="text"
                      placeholder={
                        isVi ? "Nhập tên tác giả..." : "Enter authors..."
                      }
                      value={this.state.authors}
                      onChange={(event) =>
                        this.handleOnchangeInput(event, "authors")
                      }
                    />
                    <small className="form-text text-muted">
                      {isVi
                        ? "Nhiều người cách nhau dấu phẩy"
                        : "Comma-separated"}
                    </small>
                  </div>

                  <div className="col-md-3">
                    <label className="form-label fw-bold mhb-label-ic">
                      <UserCheck size={15} />
                      <span>{isVi ? "Người kiểm duyệt" : "Reviewers"}</span>
                    </label>
                    <input
                      className="form-control"
                      type="text"
                      placeholder={
                        isVi
                          ? "Nhập tên người kiểm duyệt..."
                          : "Enter reviewers..."
                      }
                      value={this.state.reviewers}
                      onChange={(event) =>
                        this.handleOnchangeInput(event, "reviewers")
                      }
                    />
                    <small className="form-text text-muted">
                      {isVi
                        ? "Nhiều người cách nhau dấu phẩy"
                        : "Comma-separated"}
                    </small>
                  </div>

                  <div className="col-md-3">
                    <label className="form-label fw-bold mhb-label-ic">
                      <Calendar size={15} />
                      <span>{isVi ? "Ngày xuất bản" : "Published Date"}</span>
                    </label>
                    <input
                      className="form-control"
                      type="date"
                      value={this.state.published}
                      onChange={(event) =>
                        this.handleOnchangeInput(event, "published")
                      }
                    />
                  </div>

                  <div className="col-md-3">
                    <label className="form-label fw-bold mhb-label-ic">
                      <Calendar size={15} />
                      <span>{isVi ? "Ngày cập nhật cuối" : "Last Updated"}</span>
                    </label>
                    <input
                      className="form-control"
                      type="date"
                      value={this.state.updated}
                      onChange={(event) =>
                        this.handleOnchangeInput(event, "updated")
                      }
                    />
                  </div>
                </div>

                {/* Row 3: Content Editor */}
                <div>
                  <label className="form-label fw-bold mhb-label-ic">
                    <FileText size={15} />
                    <span>
                      {isVi ? "Nội dung cẩm nang" : "Article Content"}{" "}
                      <span className="text-danger">*</span>
                    </span>
                  </label>
                  <MdEditor
                    style={{ height: "380px" }}
                    renderHTML={(text) => mdParser.render(text)}
                    onChange={this.handleEditorChange}
                    value={this.state.contentMarkdown}
                    placeholder={
                      isVi
                        ? "Nhập nội dung cẩm nang..."
                        : "Enter article content..."
                    }
                  />
                  <small className="form-text text-muted">
                    {isVi
                      ? "Sử dụng Markdown để định dạng nội dung. Hỗ trợ tiêu đề, danh sách, bảng, hình ảnh..."
                      : "Use Markdown for headings, lists, tables, and images."}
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

const mapStateToProps = (state) => {
  return {
    language: state.app.language,
  };
};

const mapDispatchToProps = (dispatch) => {
  return {};
};

export default connect(mapStateToProps, mapDispatchToProps)(ManageHandBook);
