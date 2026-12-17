import React, { useState, useEffect, useRef } from "react";
import { useSelector } from "react-redux";
import { useHistory } from "react-router-dom";
import {
  Activity,
  AlertTriangle,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  HeartPulse,
  Home,
  Loader2,
  Printer,
  RotateCcw,
  ShieldAlert,
  Stethoscope,
} from "lucide-react";
import { submitAssessment } from "../../../services/questionService";
import { LANGUAGE } from "../../../utils";

const SEVERITY_STYLES = {
  low: {
    bg: "#dcfce7",
    color: "#15803d",
    bar: "#16a34a",
    icon: CheckCircle2,
  },
  mild: {
    bg: "#d8f4ed",
    color: "#0f766e",
    bar: "#0f766e",
    icon: Activity,
  },
  moderate: {
    bg: "#fef3c7",
    color: "#b45309",
    bar: "#d97706",
    icon: AlertTriangle,
  },
  high: {
    bg: "#fee2e2",
    color: "#b91c1c",
    bar: "#dc2626",
    icon: ShieldAlert,
  },
};

const TestResult = ({
  testId,
  testKey,
  testTitle,
  recommendedSpecialty,
  answers,
  result,
  setResult,
  onRestart,
  onBackToHome,
}) => {
  const history = useHistory();
  const language = useSelector((state) => state.app.language);
  const patientInfo = useSelector((state) => state.patient.patientInfo);
  const isVi = language !== LANGUAGE.EN;
  const lang = isVi ? "vi" : "en";

  const [loading, setLoading] = useState(!result);
  const [errorMsg, setErrorMsg] = useState("");
  const submittedRef = useRef(false);

  useEffect(() => {
    if (!answers || answers.length === 0) {
      onBackToHome();
      return;
    }
    if (result || submittedRef.current) {
      setLoading(false);
      return;
    }
    submittedRef.current = true;

    const run = async () => {
      try {
        setLoading(true);
        const userId =
          patientInfo && patientInfo.id
            ? String(patientInfo.id)
            : "user_" + Date.now();
        const res = await submitAssessment({
          userId,
          category_question_id: testId,
          testKey,
          answers,
          lang,
        });
        if (res && res.errCode === 0) {
          setResult(res);
        } else {
          setErrorMsg(
            (res && res.errMessage) ||
              (isVi ? "Không thể xử lý kết quả." : "Unable to calculate results.")
          );
        }
      } catch (err) {
        console.error("Error submitting assessment:", err);
        setErrorMsg(
          isVi
            ? "Đã xảy ra lỗi khi gửi bài đánh giá."
            : "An error occurred while submitting your assessment."
        );
      } finally {
        setLoading(false);
      }
    };
    run();
  }, [
    answers,
    isVi,
    lang,
    onBackToHome,
    patientInfo,
    result,
    setResult,
    testId,
    testKey,
  ]);

  if (loading) {
    return (
      <div className="ht-container-narrow">
        <div className="ht-loading-wrap">
          <Loader2 size={30} className="ht-spin" />
          <p>
            {isVi
              ? "Đang phân tích kết quả & tổng hợp khuyến nghị..."
              : "Analyzing your results & preparing recommendations..."}
          </p>
        </div>
      </div>
    );
  }

  if (!result || !result.score) {
    return (
      <div className="ht-container-narrow">
        <div className="ht-state-card">
          <div className="state-icon">
            <ClipboardList size={24} />
          </div>
          <h3>{isVi ? "Không thể tải kết quả" : "Unable to Load Results"}</h3>
          <p>{errorMsg}</p>
          <button
            type="button"
            className="btn-ht-primary-pill"
            onClick={onBackToHome}
          >
            {isVi ? "Quay lại danh sách bài test" : "Back to Tests"}
          </button>
        </div>
      </div>
    );
  }

  const { score, advice } = result;
  const severity = score.severity || "mild";
  const sevStyle = SEVERITY_STYLES[severity] || SEVERITY_STYLES.mild;
  const SevIcon = sevStyle.icon || HeartPulse;
  const specialty = result.recommendedSpecialty || recommendedSpecialty;

  const cleanAdvice = String(advice || "")
    .replace(/\*\*/g, "")
    .replace(/##/g, "")
    .replace(/\\n/g, "\n");
  const paragraphs = cleanAdvice
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <div className="ht-container-narrow">
      <div className="ht-result-card">
        {/* Calm Sage Mist Result Masthead */}
        <div className="result-banner">
          <span className="result-script-tag">
            {isVi ? "Báo cáo sàng lọc Life Care" : "Life Care Screening Report"}
          </span>
          <h2>
            {isVi ? "Kết Quả Đánh Giá Sức Khỏe" : "Health Assessment Results"}
          </h2>
          <p>{testTitle}</p>
        </div>

        <div className="result-body">
          {/* Score Summary */}
          <div className="score-summary-box">
            <div className="score-left">
              <div
                className="score-icon-wrap"
                style={{ backgroundColor: sevStyle.bg, color: sevStyle.color }}
              >
                <SevIcon size={26} />
              </div>
              <div>
                <div className="score-big" style={{ color: sevStyle.color }}>
                  {score.totalScore} / {score.maxScore}{" "}
                  <span className="score-unit">
                    {isVi ? "điểm" : "pts"} ({score.percentage}%)
                  </span>
                </div>
                <div className="score-sub">
                  {isVi
                    ? "Chỉ số sàng lọc dựa trên câu trả lời của bạn"
                    : "Screening score based on your responses"}
                </div>
              </div>
            </div>

            <span
              className="severity-pill"
              style={{ backgroundColor: sevStyle.bg, color: sevStyle.color }}
            >
              {score.healthLevel}
            </span>
          </div>

          {/* Score bar */}
          <div className="ht-result-bar-track">
            <div
              className="ht-result-bar-fill"
              style={{
                width: `${Math.max(4, score.percentage)}%`,
                backgroundColor: sevStyle.bar,
              }}
            ></div>
          </div>

          {/* Structured Advice */}
          <div className="advice-panel">
            <h4>
              <Stethoscope size={18} />
              <span>
                {isVi
                  ? "Khuyến Nghị Chăm Sóc Sức Khỏe"
                  : "Personalized Health Recommendations"}
              </span>
            </h4>
            {paragraphs.map((block, idx) => (
              <p key={idx}>
                {block.split("\n").map((line, lIdx) => (
                  <React.Fragment key={lIdx}>
                    {line}
                    {lIdx < block.split("\n").length - 1 && <br />}
                  </React.Fragment>
                ))}
              </p>
            ))}
          </div>

          {/* Unified Life Care Pill Action Buttons */}
          <div className="result-actions">
            {specialty && specialty.id && (
              <button
                type="button"
                className="btn-ht-primary-pill"
                onClick={() =>
                  history.push(`/detail-specialty/${specialty.id}`)
                }
              >
                <CalendarCheck size={16} />
                <span>
                  {isVi
                    ? `Đặt khám khoa ${specialty.name}`
                    : `Book ${specialty.name}`}
                </span>
              </button>
            )}

            <button
              type="button"
              className="btn-ht-soft-pill"
              onClick={onRestart}
            >
              <RotateCcw size={15} />
              <span>{isVi ? "Làm lại bài test" : "Retake Test"}</span>
            </button>

            <button
              type="button"
              className="btn-ht-outline-pill"
              onClick={onBackToHome}
            >
              <Home size={15} />
              <span>{isVi ? "Chọn bài test khác" : "Other Tests"}</span>
            </button>

            <button
              type="button"
              className="btn-ht-outline-pill"
              onClick={() => window.print()}
            >
              <Printer size={15} />
              <span>{isVi ? "In kết quả" : "Print"}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TestResult;
