import React, { useState, useEffect, useCallback } from "react";
import { useSelector } from "react-redux";
import { useHistory } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  Bone,
  Brain,
  CheckCircle2,
  ClipboardList,
  Clock,
  Droplets,
  HeartPulse,
  History,
  Loader2,
  Lock,
  Moon,
  Pill,
  ShieldCheck,
  Sparkles,
  Wind,
} from "lucide-react";
import {
  getAllCategoryQuestions,
  getAssessmentHistoryByUserId,
} from "../../../services/questionService";
import { LANGUAGE } from "../../../utils";

const ICON_MAP = {
  brain: Brain,
  activity: Activity,
  moon: Moon,
  "heart-pulse": HeartPulse,
  droplets: Droplets,
  pill: Pill,
  bone: Bone,
  wind: Wind,
};

const CARD_TONES = [
  { bg: "#ccfbf1", border: "#99f6e4", color: "#0f766e", accent: "#0d9488" },
  { bg: "#e0f2fe", border: "#bae6fd", color: "#0369a1", accent: "#0284c7" },
];

const TestList = ({ onStartTest }) => {
  const history = useHistory();
  const language = useSelector((state) => state.app.language);
  const patientInfo = useSelector((state) => state.patient.patientInfo);
  const isVi = language !== LANGUAGE.EN;
  const lang = isVi ? "vi" : "en";

  const [tests, setTests] = useState([]);
  const [pastHistory, setPastHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [authRequired, setAuthRequired] = useState(false);

  const fetchTests = useCallback(async () => {
    try {
      setLoading(true);
      setAuthRequired(false);
      const res = await getAllCategoryQuestions(lang);
      if (res && res.errCode === 0 && Array.isArray(res.data)) {
        setTests(res.data);
      } else {
        setTests([]);
      }

      if (patientInfo && patientInfo.id) {
        const histRes = await getAssessmentHistoryByUserId(patientInfo.id, 6).catch(
          () => null
        );
        if (histRes && histRes.errCode === 0 && Array.isArray(histRes.data)) {
          setPastHistory(histRes.data);
        }
      }
      setLoading(false);
    } catch (error) {
      const status = error && error.response && error.response.status;
      if (status === 401) {
        setAuthRequired(true);
      }
      console.error("Error fetching tests:", error);
      setLoading(false);
    }
  }, [lang, patientInfo]);

  useEffect(() => {
    fetchTests();
  }, [fetchTests]);

  const formatDate = (iso) => {
    if (!iso) return "—";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "—";
    return d.toLocaleString(isVi ? "vi-VN" : "en-US", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <>
      {/* Hero Banner */}
      <section className="ht-hero">
        <div className="ht-hero-inner">
          <div className="ht-badge">
            <Sparkles size={15} />
            <span>
              {isVi
                ? "TẦM SOÁT SỨC KHỎE TRỰC TUYẾN • CHUẨN Y KHOA"
                : "ONLINE HEALTH SCREENING • CLINICALLY STRUCTURED"}
            </span>
          </div>
          <h1>
            {isVi ? (
              <>
                Hệ Thống <span>Đánh Giá Sức Khỏe</span> Thông Minh
              </>
            ) : (
              <>
                Smart <span>Health Self-Assessment</span> Center
              </>
            )}
          </h1>
          <p>
            {isVi
              ? "Thực hiện các bộ câu hỏi sàng lọc tiêu chuẩn quốc tế (PHQ-9, GAD-7, ISI, Tim mạch) để nhận điểm đánh giá, khuyến nghị cá nhân hóa và gợi ý chuyên khoa phù hợp."
              : "Complete clinically structured screening questionnaires (PHQ-9, GAD-7, ISI, Cardiovascular Risk) for instant scoring, personalized advice, and specialty referrals."}
          </p>
          <div className="ht-hero-pills">
            <span className="pill">
              <CheckCircle2 size={15} />
              {isVi ? "Hoàn toàn miễn phí" : "100% Free"}
            </span>
            <span className="pill">
              <Clock size={15} />
              {isVi ? "Chỉ mất 2–4 phút" : "Takes only 2–4 mins"}
            </span>
            <span className="pill">
              <ShieldCheck size={15} />
              {isVi ? "Bảo mật kết quả cá nhân" : "Private & confidential"}
            </span>
          </div>
        </div>
      </section>

      <div className="ht-container">
        {loading ? (
          <div className="text-center py-5 text-muted">
            <Loader2 size={28} className="ht-spin mb-2" />
            <p>
              {isVi
                ? "Đang tải danh sách bài đánh giá..."
                : "Loading health assessments..."}
            </p>
          </div>
        ) : authRequired ? (
          <div className="ht-state-card">
            <div className="state-icon">
              <Lock size={26} />
            </div>
            <h3>
              {isVi
                ? "Vui lòng đăng nhập để làm bài đánh giá"
                : "Please Sign In to Take Health Assessments"}
            </h3>
            <p>
              {isVi
                ? "Kết quả bài test sức khỏe thuộc dữ liệu cá nhân được bảo mật và lưu vào hồ sơ theo dõi của riêng bạn."
                : "Your health assessment results are private medical data saved securely to your personal account history."}
            </p>
            <button
              type="button"
              className="btn btn-primary px-4 py-2 fw-bold"
              onClick={() => history.push("/login")}
            >
              {isVi ? "Đăng nhập ngay" : "Sign In Now"}
            </button>
          </div>
        ) : tests.length === 0 ? (
          <div className="ht-state-card">
            <div className="state-icon">
              <ClipboardList size={26} />
            </div>
            <h3>
              {isVi
                ? "Chưa có bài đánh giá sức khỏe nào"
                : "No Health Assessments Available"}
            </h3>
            <p>
              {isVi
                ? "Hệ thống hiện chưa kích hoạt bộ câu hỏi nào. Vui lòng quay lại sau."
                : "No active screening questionnaires are currently available. Please check back soon."}
            </p>
          </div>
        ) : (
          <>
            <div className="ht-section-head">
              <div>
                <h2>
                  {isVi
                    ? "Chọn Bài Test Đánh Giá Phù Hợp"
                    : "Choose a Screening Assessment"}
                </h2>
                <p>
                  {isVi
                    ? "Mỗi bài test gồm các câu hỏi trắc nghiệm ngắn, tự động chấm điểm và gợi ý bước chăm sóc tiếp theo."
                    : "Each assessment consists of concise multiple-choice questions with automated scoring and tailored next steps."}
                </p>
              </div>
              <span className="ht-count-pill">
                {isVi
                  ? `${tests.length} bài đánh giá`
                  : `${tests.length} assessments`}
              </span>
            </div>

            <div className="ht-grid">
              {tests.map((test, idx) => {
                const IconComp = ICON_MAP[test.icon] || HeartPulse;
                const tone = CARD_TONES[idx % CARD_TONES.length];
                const qCount = Array.isArray(test.questions)
                  ? test.questions.length
                  : 0;
                const estMins = Math.max(2, Math.ceil(qCount * 0.4));

                return (
                  <div
                    key={test.id}
                    className="ht-card"
                    style={{ borderTopColor: tone.accent }}
                  >
                    <div className="ht-card-top">
                      <div
                        className="ht-icon-box"
                        style={{
                          backgroundColor: tone.bg,
                          borderColor: tone.border,
                          color: tone.color,
                        }}
                      >
                        <IconComp size={22} />
                      </div>
                      {test.recommendedSpecialty &&
                        test.recommendedSpecialty.name && (
                          <span className="ht-spec-tag">
                            {test.recommendedSpecialty.name}
                          </span>
                        )}
                    </div>

                    <h3>{test.title}</h3>
                    <p className="ht-summary">{test.summary}</p>

                    <div className="ht-meta-row">
                      <span>
                        <ClipboardList size={15} />
                        {isVi
                          ? `${qCount} câu hỏi`
                          : `${qCount} questions`}
                      </span>
                      <span>
                        <Clock size={15} />
                        {isVi ? `~${estMins} phút` : `~${estMins} mins`}
                      </span>
                    </div>

                    <button
                      type="button"
                      className="ht-start-btn"
                      onClick={() =>
                        onStartTest({
                          id: test.id,
                          testKey: test.description || "",
                          title: test.title,
                          recommendedSpecialty:
                            test.recommendedSpecialty || null,
                        })
                      }
                    >
                      <span>
                        {isVi ? "Bắt Đầu Làm Bài Test" : "Start Assessment"}
                      </span>
                      <ArrowRight size={16} />
                    </button>
                  </div>
                );
              })}
            </div>

            {pastHistory.length > 0 && (
              <div className="ht-history-card">
                <div className="ht-history-head">
                  <History size={20} />
                  <h3>
                    {isVi
                      ? "Lịch Sử Đánh Giá Gần Đây Của Bạn"
                      : "Your Recent Assessment History"}
                  </h3>
                </div>
                <div className="table-responsive">
                  <table className="ht-history-table">
                    <thead>
                      <tr>
                        <th>{isVi ? "Thời gian" : "Date"}</th>
                        <th>{isVi ? "Điểm số" : "Score"}</th>
                        <th>{isVi ? "Tỷ lệ" : "Rate"}</th>
                        <th>{isVi ? "Mức đánh giá" : "Assessment Level"}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pastHistory.map((item) => (
                        <tr key={item.id}>
                          <td>{formatDate(item.completed_at || item.createdAt)}</td>
                          <td>
                            <strong>
                              {item.total_score}/{item.max_score}
                            </strong>
                          </td>
                          <td>{Math.round(item.percentage)}%</td>
                          <td>{item.health_level}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
};

export default TestList;
