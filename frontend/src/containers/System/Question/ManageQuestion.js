import { showConfirm } from "../../../components/dialog/dialog";
import { connect } from "react-redux";
import React, { Component } from "react";
import { toast } from "react-toastify";
import {
  ClipboardList,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  X,
} from "lucide-react";
import {
  createNewQuestion,
  editQuestion,
  getAllQuestions,
  getQuestionById,
  getAllCategoryQuestions,
  createNewCategoryQuestion,
  deleteQuestion,
} from "../../../services/questionService";
import CreatableSelect from "react-select/creatable";
import { LANGUAGE } from "../../../utils";
import "./ManageQuestion.scss";
import DraftNotice from "../../../components/draft/DraftNotice";
import { FormDraft, pickFields } from "../../../utils/formDraft";
import { tr } from "../../../utils/tr";

const LIFECARE_SELECT_THEME = (theme) => ({
  ...theme,
  borderRadius: 10,
  colors: {
    ...theme.colors,
    primary: "#0f766e",
    primary75: "#0d9488",
    primary50: "#ccfbf1",
    primary25: "#e8f7f3",
  },
});

const DRAFT_FIELDS = ["question_text", "is_active", "optionInputs"];

class ManageQuestion extends Component {
  draft = new FormDraft("question");

  state = {
    questions: [],
    options: [],
    selectedQuestion: null,
    question_text: "",
    is_active: true,
    optionInputs: [{ option_text: "", score: 0 }],
    isEditing: false,
    arrCategoryQuestion: [],
    selectedCategory: null,
    newCategoryTitle: "",
  };

  openDraft = (id) => {
    const restored = this.draft.start(id, pickFields(this.state, DRAFT_FIELDS));
    this.setState({ ...(restored ? restored.data : {}), draftAt: restored ? restored.at : null });
  };

  discardDraft = () => this.setState({ ...this.draft.discard(), draftAt: null });

  componentDidUpdate() {
    this.draft.keep(pickFields(this.state, DRAFT_FIELDS));
  }

  componentDidMount() {
    this.fetchCategories();
  }

  fetchCategories = async () => {
    let res = await getAllCategoryQuestions();
    if (res && res.errCode === 0) {
      let dataSelect = this.buildDataInputSelect(res.data);
      const firstCat = dataSelect[0] || null;
      this.setState(
        {
          arrCategoryQuestion: dataSelect,
          selectedCategory: firstCat,
          questions: [],
        },
        () => {
          if (firstCat && firstCat.value) {
            this.fetchQuestionsByCategory(firstCat.value);
          }
        }
      );
    }
  };

  buildDataInputSelect = (inputData) => {
    let result = [];
    let language = this.props.language;
    if (inputData && inputData.length > 0) {
      inputData.forEach((item) => {
        let object = {};
        object.value = item.id;
        object.label = language === LANGUAGE.VI ? item.title : item.title;
        result.push(object);
      });
    }
    return result;
  };

  fetchQuestionsByCategory = async (categoryId) => {
    try {
      const res = await getAllQuestions({ category_question_id: categoryId });
      this.draft.stop(); // form được làm trống ngay dưới đây: khôi phục nháp sau đó
      this.setState({
        questions: res.data || [],
        selectedQuestion: null,
        isEditing: false,
        question_text: "",
        optionInputs: [{ option_text: "", score: 0 }],
      }, () => this.openDraft("new"));
    } catch (err) {
      console.error("Error fetching questions:", err);
    }
  };

  handleCategoryChange = (selectedCategory) => {
    this.setState({ selectedCategory, newCategoryTitle: "" });
    if (selectedCategory && selectedCategory.value) {
      this.fetchQuestionsByCategory(selectedCategory.value);
    } else {
      this.setState({ questions: [] });
    }
  };

  handleCreateCategory = async (inputValue) => {
    let res = await createNewCategoryQuestion({ title: inputValue });
    if (res && res.errCode === 0) {
      const newOption = { value: res.data.id, label: res.data.title };
      toast.success(tr(`Đã tạo bài test "${res.data.title}"`, `Quiz "${res.data.title}" created`));
      this.setState(
        (prev) => ({
          arrCategoryQuestion: [...prev.arrCategoryQuestion, newOption],
          selectedCategory: newOption,
          newCategoryTitle: "",
        }),
        () => this.fetchQuestionsByCategory(newOption.value)
      );
    }
  };

  handleInputChange = (e) => {
    this.setState({ [e.target.name]: e.target.value });
  };

  handleOptionChange = (idx, field, value) => {
    const optionInputs = [...this.state.optionInputs];
    optionInputs[idx][field] = value;
    this.setState({ optionInputs });
  };

  handleAddOption = () => {
    this.setState((prev) => ({
      optionInputs: [...prev.optionInputs, { option_text: "", score: 0 }],
    }));
  };

  handleRemoveOption = (idx) => {
    const optionInputs = [...this.state.optionInputs];
    optionInputs.splice(idx, 1);
    this.setState({ optionInputs });
  };

  handleSelectQuestion = async (q) => {
    try {
      const res = await getQuestionById(q.id);
      this.draft.stop();
      this.setState({
        selectedQuestion: q,
        question_text: q.question_text,
        is_active: q.is_active,
        optionInputs: res.data.options?.length
          ? res.data.options.map((opt) => ({
              option_text: opt.option_text,
              score: opt.score,
              id: opt.id,
            }))
          : [{ option_text: "", score: 0 }],
        isEditing: true,
      }, () => this.openDraft(q.id));
    } catch (err) {
      toast.error(tr("Lỗi tải đáp án của câu hỏi!", "Could not load the answers of this question!"));
    }
  };

  handleResetForm = () => {
    this.draft.clear();
    this.setState({
      selectedQuestion: null,
      question_text: "",
      is_active: true,
      optionInputs: [{ option_text: "", score: 0 }],
      isEditing: false,
    }, () => this.openDraft("new"));
  };

  handleSubmit = async (e) => {
    e.preventDefault();
    const {
      question_text,
      is_active,
      optionInputs,
      selectedQuestion,
      isEditing,
      selectedCategory,
    } = this.state;
    if (!question_text.trim()) {
      toast.warn(tr("Vui lòng nhập nội dung câu hỏi!", "Please enter the question!"));
      return;
    }
    if (!selectedCategory || !selectedCategory.value) {
      toast.warn(tr("Vui lòng chọn bài test (category)!", "Please choose a quiz (category)!"));
      return;
    }

    try {
      let questionId = selectedQuestion?.id;
      if (isEditing) {
        await editQuestion({
          question_text,
          category_question_id: selectedCategory.value,
          is_active,
          options: optionInputs,
          id: questionId,
        });
        toast.success(tr("Đã cập nhật câu hỏi!", "Question updated!"));
      } else {
        await createNewQuestion({
          question_text,
          category_question_id: selectedCategory.value,
          is_active,
          options: optionInputs,
        });
        toast.success(tr("Đã thêm câu hỏi mới!", "New question added!"));
      }
      this.fetchQuestionsByCategory(selectedCategory.value);
      this.handleResetForm();
    } catch (err) {
      toast.error(tr("Lỗi lưu câu hỏi!", "Could not save the question!"));
    }
  };

  handleDelete = async (id) => {
    if (!(await showConfirm(tr("Bạn chắc chắn muốn xóa câu hỏi này?", "Are you sure you want to delete this question?"), { danger: true }))) return;
    try {
      await deleteQuestion(id);
      toast.success(tr("Đã xóa câu hỏi!", "Question deleted!"));
      if (this.state.selectedCategory && this.state.selectedCategory.value) {
        this.fetchQuestionsByCategory(this.state.selectedCategory.value);
      }
      this.handleResetForm();
    } catch (err) {
      toast.error(tr("Lỗi xóa câu hỏi!", "Could not delete the question!"));
    }
  };

  render() {
    const {
      questions,
      question_text,
      is_active,
      optionInputs,
      isEditing,
      selectedQuestion,
      arrCategoryQuestion,
      selectedCategory,
    } = this.state;

    return (
      <div className="manage-question-page">
        <div className="mq-admin-shell">
          {/* Unified Header Card + Category Selector */}
          <div className="mq-header-card">
            <div className="mq-header-left">
              <div className="mq-header-icon">
                <ClipboardList size={22} />
              </div>
              <div>
                <h2>{tr("Quản lý Câu hỏi Trắc nghiệm", "Quiz question management")}</h2>
                <p>
                  {tr("Chọn bài kiểm tra sức khỏe để xem, thêm mới hoặc chỉnh sửa bộ câu hỏi và thang điểm đánh giá.", "Choose a health quiz to view, add or edit its questions and scoring.")}
                </p>
              </div>
            </div>

            <div className="mq-category-picker">
              <label>{tr("Chọn hoặc tạo bài test (category)", "Choose or create a quiz (category)")}</label>
              <CreatableSelect
                value={selectedCategory}
                onChange={this.handleCategoryChange}
                options={arrCategoryQuestion}
                placeholder={tr("Chọn hoặc nhập tên bài kiểm tra...", "Choose or type a quiz name...")}
                onCreateOption={this.handleCreateCategory}
                theme={LIFECARE_SELECT_THEME}
              />
            </div>
          </div>

          <div className="mq-workspace-grid">
            {/* Left: Question List */}
            <section className="mq-list-card">
              <div className="mq-card-head">
                <h4>{tr("Danh sách câu hỏi", "Questions")}</h4>
                <span className="mq-count-pill">
                  {questions.length}{" "}{tr("câu hỏi", "questions")}
                </span>
              </div>

              {questions.length === 0 ? (
                <div className="mq-empty-box">
                  {selectedCategory
                    ? tr("Bài test này chưa có câu hỏi nào. Hãy thêm câu hỏi mới ở khung bên phải.", "This quiz has no questions yet. Add one in the panel on the right.")
                    : tr("Vui lòng chọn một bài test phía trên để xem danh sách câu hỏi.", "Choose a quiz above to see its questions.")}
                </div>
              ) : (
                <ul className="mq-question-list">
                  {questions.map((q, index) => {
                    const isSelected = selectedQuestion?.id === q.id;
                    return (
                      <li
                        key={q.id}
                        className={`mq-question-item ${
                          isSelected ? "is-selected" : ""
                        }`}
                        onClick={() => this.handleSelectQuestion(q)}
                      >
                        <span className="mq-q-index">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <div className="mq-q-content">
                          <div className="mq-q-text">{q.question_text}</div>
                          <span
                            className={`mq-status-badge ${
                              q.is_active ? "is-active" : "is-hidden"
                            }`}
                          >
                            {q.is_active ? tr("Đang hiện", "Shown") : tr("Đang ẩn", "Hidden")}
                          </span>
                        </div>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger mq-del-btn"
                          title={tr("Xóa câu hỏi", "Delete question")}
                          onClick={(e) => {
                            e.stopPropagation();
                            this.handleDelete(q.id);
                          }}
                        >
                          <Trash2 size={14} />
                          <span>{tr("Xóa", "Delete")}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            {/* Right: Sticky Add / Edit Question Form */}
            <aside className="mq-form-col">
              <form onSubmit={this.handleSubmit} className="mq-form-card">
                <DraftNotice at={this.state.draftAt} onDiscard={this.discardDraft} />
                <div className="mq-card-head">
                  <h4>{isEditing ? tr("Chỉnh sửa câu hỏi", "Edit question") : tr("Thêm câu hỏi mới", "Add new question")}</h4>
                  {isEditing && (
                    <span className="mq-edit-badge">{tr("Đang chỉnh sửa", "Editing")}</span>
                  )}
                </div>

                <div className="mb-3">
                  <label className="form-label fw-bold">{tr("Nội dung câu hỏi", "Question text")}</label>
                  <textarea
                    name="question_text"
                    value={question_text}
                    onChange={this.handleInputChange}
                    className="form-control"
                    rows={3}
                    placeholder={tr("Nhập câu hỏi sàng lọc cho bệnh nhân...", "Enter a screening question for patients...")}
                    required
                  />
                </div>

                <div className="mb-3">
                  <label className="form-label fw-bold">{tr("Trạng thái hiển thị", "Visibility")}</label>
                  <select
                    name="is_active"
                    value={is_active ? "true" : "false"}
                    onChange={(e) =>
                      this.setState({ is_active: e.target.value === "true" })
                    }
                    className="form-select"
                  >
                    <option value="true">{tr("Hiện", "Show")}</option>
                    <option value="false">{tr("Ẩn", "Hide")}</option>
                  </select>
                </div>

                <div className="mb-3">
                  <div className="mq-opt-header">
                    <label className="form-label fw-bold mb-0">
                      {tr("Nội dung đáp án", "Answers")}
                    </label>
                    <span className="mq-score-lbl">{tr("Điểm", "Score")}</span>
                  </div>

                  <div className="mq-opt-list">
                    {optionInputs.map((opt, idx) => (
                      <div key={idx} className="mq-opt-row">
                        <input
                          type="text"
                          placeholder={tr(`Đáp án ${idx + 1}`, `Answer ${idx + 1}`)}
                          value={opt.option_text}
                          onChange={(e) =>
                            this.handleOptionChange(
                              idx,
                              "option_text",
                              e.target.value
                            )
                          }
                          className="form-control"
                          required
                        />
                        <input
                          type="number"
                          placeholder="0"
                          value={opt.score}
                          onChange={(e) =>
                            this.handleOptionChange(idx, "score", e.target.value)
                          }
                          className="form-control mq-score-input"
                          required
                        />
                        {optionInputs.length > 1 && (
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger mq-opt-rm"
                            title={tr("Bỏ đáp án", "Remove answer")}
                            onClick={() => this.handleRemoveOption(idx)}
                          >
                            <X size={14} />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    className="mq-add-opt-btn"
                    onClick={this.handleAddOption}
                  >
                    <Plus size={14} />
                    <span>{tr("Thêm đáp án", "Add answer")}</span>
                  </button>
                </div>

                <div className="mq-form-actions">
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={this.handleResetForm}
                  >
                    <RotateCcw size={14} />
                    <span>{tr("Làm mới", "Reset")}</span>
                  </button>
                  <button type="submit" className="btn btn-primary fw-bold">
                    {isEditing ? <Save size={15} /> : <Plus size={15} />}
                    <span>{isEditing ? tr("Cập nhật câu hỏi", "Update question") : tr("Thêm câu hỏi", "Add question")}</span>
                  </button>
                </div>
              </form>
            </aside>
          </div>
        </div>
      </div>
    );
  }
}

export default connect((state) => ({ language: state.app.language }))(ManageQuestion);
