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
    bg: "#e0f2fe",
    color: "#0369a1",
    bar: "#0284c7",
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
  }, [answers, isVi, lang, onBackToHome, patientInfo, result, setResult, testId, testKey]);

  if (loading) {
    return (
      <div className="ht-container-narrow text-center py-5 text-muted">
        <Loader2 size={32} className="ht-spin mb-2" />
        <p>
          {isVi
            ? "Đang phân tích kết quả & tổng hợp khuyến nghị..."
            : "Analyzing your results & preparing recommendations..."}
        </p>
      </div>
    );
  }

  if (!result || !result.score) {
    return (
      <div className="ht-container-narrow">
        <div className="ht-state-card">
          <div className="state-icon">
            <ClipboardList size={26} />
          </div>
          <h3>{isVi ? "Không thể tải kết quả" : "Unable to Load Results"}</h3>
          <p>{errorMsg}</p>
          <button
            type="button"
            className="btn btn-primary"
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
        <div className="result-banner">
          <h2>{isVi ? "Kết Quả Đánh Giá Sức Khỏe" : "Health Assessment Results"}</h2>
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
                <SevIcon size={28} />
              </div>
              <div>
                <div className="score-big" style={{ color: sevStyle.color }}>
                  {score.totalScore} / {score.maxScore}{" "}
                  <span style={{ fontSize: "16px", fontWeight: 600 }}>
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
          <div className="ht-progress-track mb-4" style={{ height: "10px" }}>
            <div
              className="ht-progress-fill"
              style={{
                width: `${Math.max(4, score.percentage)}%`,
                background: sevStyle.bar,
              }}
            ></div>
          </div>

          {/* Structured Advice */}
          <div className="advice-panel">
            <h4>
              <Stethoscope size={19} />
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

          {/* Action Buttons */}
          <div className="result-actions">
            {specialty && specialty.id && (
              <button
                type="button"
                className="btn btn-primary d-inline-flex align-items-center gap-2 px-4 py-2 fw-bold"
                onClick={() =>
                  history.push(`/detail-specialty/${specialty.id}`)
                }
              >
                <CalendarCheck size={17} />
                <span>
                  {isVi
                    ? `Đặt khám khoa ${specialty.name}`
                    : `Book ${specialty.name}`}
                </span>
              </button>
            )}

            <button
              type="button"
              className="btn btn-outline-primary d-inline-flex align-items-center gap-2 px-3 py-2 fw-semibold"
              onClick={onRestart}
            >
              <RotateCcw size={16} />
              <span>{isVi ? "Làm lại bài test" : "Retake Test"}</span>
            </button>

            <button
              type="button"
              className="btn btn-outline-secondary d-inline-flex align-items-center gap-2 px-3 py-2 fw-semibold"
              onClick={onBackToHome}
            >
              <Home size={16} />
              <span>{isVi ? "Chọn bài test khác" : "Other Tests"}</span>
            </button>

            <button
              type="button"
              className="btn btn-outline-success d-inline-flex align-items-center gap-2 px-3 py-2 fw-semibold"
              onClick={() => window.print()}
            >
              <Printer size={16} />
              <span>{isVi ? "In kết quả" : "Print"}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TestResult;
