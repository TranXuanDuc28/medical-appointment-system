import React, { useState, useEffect, useCallback } from "react";
import { useSelector } from "react-redux";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Home,
  Loader2,
} from "lucide-react";
import { getQuestionsByCategory } from "../../../services/questionService";
import { LANGUAGE } from "../../../utils";

const TestRunner = ({ testId, initialTitle, onComplete, onBack }) => {
  const language = useSelector((state) => state.app.language);
  const isVi = language !== LANGUAGE.EN;
  const lang = isVi ? "vi" : "en";

  const [testTitle, setTestTitle] = useState(initialTitle || "");
  const [questions, setQuestions] = useState([]);
  const [current, setCurrent] = useState(0);
  const [answersById, setAnswersById] = useState({});
  const [loading, setLoading] = useState(true);

  const fetchTestQuestions = useCallback(async () => {
    try {
      setLoading(true);
      const res = await getQuestionsByCategory(testId, lang);
      if (res && res.errCode === 0) {
        if (res.meta && res.meta.title) {
          setTestTitle(res.meta.title);
        }
        const list = Array.isArray(res.data) ? res.data : [];
        setQuestions(
          list.map((q) => ({
            id: q.id,
            question_text: q.question_text,
            options: Array.isArray(q.options)
              ? q.options.map((opt) => ({
                  id: opt.id,
                  option_text: opt.option_text,
                  score: opt.score,
                }))
              : [],
          }))
        );
      } else {
        setQuestions([]);
      }
      setLoading(false);
    } catch (error) {
      console.error("Error fetching questions:", error);
      setLoading(false);
    }
  }, [testId, lang]);

  useEffect(() => {
    fetchTestQuestions();
  }, [fetchTestQuestions]);

  // Khi chuyển bài test mới thì reset vị trí và đáp án
  useEffect(() => {
    setCurrent(0);
    setAnswersById({});
  }, [testId]);

  if (loading) {
    return (
      <div className="ht-container-narrow">
        <div className="ht-loading-wrap">
          <Loader2 size={28} className="ht-spin" />
          <p>{isVi ? "Đang tải bộ câu hỏi..." : "Loading questions..."}</p>
        </div>
      </div>
    );
  }

  if (!questions.length) {
    return (
      <div className="ht-container-narrow">
        <div className="ht-state-card">
          <div className="state-icon">
            <ClipboardList size={24} />
          </div>
          <h3>
            {isVi
              ? "Không tìm thấy câu hỏi cho bài test này"
              : "No questions found for this test"}
          </h3>
          <button
            type="button"
            className="btn-ht-primary-pill"
            onClick={onBack}
          >
            {isVi ? "Quay lại danh sách" : "Back to Tests"}
          </button>
        </div>
      </div>
    );
  }

  const currentQuestion = questions[current];
  const selectedAnswer = answersById[currentQuestion.id];
  const answeredCount = Object.keys(answersById).length;
  const progress = Math.round(((current + 1) / questions.length) * 100);

  const handleSelect = (option) => {
    setAnswersById((prev) => ({
      ...prev,
      [currentQuestion.id]: {
        question_id: currentQuestion.id,
        option_id: option.id,
        option_text: option.option_text,
        score: option.score,
      },
    }));
  };

  const handleNext = () => {
    if (current < questions.length - 1) {
      setCurrent(current + 1);
    } else {
      const orderedAnswers = questions
        .map((q) => {
          const picked = answersById[q.id];
          if (!picked) return null;
          // Đồng bộ nhãn đáp án theo ngôn ngữ hiện tại nếu user đổi VI/EN giữa chừng
          const freshOpt = q.options.find((o) => o.id === picked.option_id);
          return freshOpt
            ? {
                question_id: q.id,
                option_id: freshOpt.id,
                option_text: freshOpt.option_text,
                score: freshOpt.score,
              }
            : picked;
        })
        .filter(Boolean);
      onComplete(orderedAnswers);
    }
  };

  const handlePrevious = () => {
    if (current > 0) setCurrent(current - 1);
  };

  return (
    <div className="ht-container-narrow">
      {/* Progress Header */}
      <div className="ht-runner-header">
        <div className="runner-top-row">
          <div>
            <span className="runner-script-label">
              {isVi ? "Bài sàng lọc Life Care" : "Life Care Screening"}
            </span>
            <h2>{testTitle}</h2>
          </div>
          <span className="step-pill">
            {isVi
              ? `Câu ${current + 1} / ${questions.length}`
              : `Question ${current + 1} / ${questions.length}`}
          </span>
        </div>
        <div className="ht-progress-track">
          <div
            className="ht-progress-fill"
            style={{ width: `${progress}%` }}
          ></div>
        </div>
        <div className="ht-progress-meta">
          <span>
            {isVi ? `Tiến độ: ${progress}%` : `Progress: ${progress}%`}
          </span>
          <span>
            {isVi
              ? `Đã trả lời: ${answeredCount}/${questions.length}`
              : `Answered: ${answeredCount}/${questions.length}`}
          </span>
        </div>
      </div>

      {/* Question Card */}
      <div className="ht-question-card">
        <div className="q-title">
          <span className="q-num">
            {String(current + 1).padStart(2, "0")}
          </span>
          <span>{currentQuestion.question_text}</span>
        </div>

        <div className="ht-options-list">
          {currentQuestion.options.map((option) => {
            const isSelected = selectedAnswer?.option_id === option.id;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => handleSelect(option)}
                className={`ht-option-btn ${isSelected ? "selected" : ""}`}
              >
                <span className="opt-left">
                  <span className="opt-radio" aria-hidden="true" />
                  <span className="opt-text">{option.option_text}</span>
                </span>
                {isSelected && <CheckCircle2 size={19} className="opt-check" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Navigation */}
      <div className="ht-runner-actions">
        <button
          type="button"
          onClick={current === 0 ? onBack : handlePrevious}
          className="btn-ht-secondary"
        >
          {current === 0 ? (
            <>
              <Home size={15} />
              <span>{isVi ? "Danh sách bài test" : "All Tests"}</span>
            </>
          ) : (
            <>
              <ArrowLeft size={15} />
              <span>{isVi ? "Câu trước" : "Previous"}</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={handleNext}
          disabled={!selectedAnswer}
          className="btn-ht-primary"
        >
          {current < questions.length - 1 ? (
            <>
              <span>{isVi ? "Câu tiếp theo" : "Next Question"}</span>
              <ArrowRight size={15} />
            </>
          ) : (
            <>
              <span>{isVi ? "Xem kết quả" : "Submit & View Results"}</span>
              <CheckCircle2 size={15} />
            </>
          )}
        </button>
      </div>
    </div>
  );
};

export default TestRunner;
