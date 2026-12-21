import React, { useState, useEffect, useCallback } from "react";
import { useSelector } from "react-redux";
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
  Stethoscope,
  Wind,
} from "lucide-react";
import {
  getAllCategoryQuestions,
  getAssessmentHistoryByUserId,
} from "../../../services/questionService";
import { LANGUAGE } from "../../../utils";
import LoginModal from "../../Auth/LoginModal";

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

const TestList = ({ onStartTest }) => {
  const language = useSelector((state) => state.app.language);
  const patientInfo = useSelector((state) => state.patient.patientInfo);
  const isVi = language !== LANGUAGE.EN;
  const lang = isVi ? "vi" : "en";

  const [tests, setTests] = useState([]);
  const [pastHistory, setPastHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [authRequired, setAuthRequired] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);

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
        const histRes = await getAssessmentHistoryByUserId(
          patientInfo.id,
          6
        ).catch(() => null);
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
      {/* Calm Daylight Editorial Masthead (Sage Mist #e6efed — zero dark gradients) */}
      <section className="ht-hero">
        <div className="ht-hero-inner">
          <div className="ht-hero-left">
            <span className="ht-script-tagline">
              {isVi
                ? "Chủ động lắng nghe sức khỏe mỗi ngày"
                : "Proactive clinical self-screening"}
            </span>
            <h1>
              {isVi ? (
                <>
                  Trung Tâm <span>Đánh Giá Sức Khỏe</span> Trực Tuyến
                </>
              ) : (
                <>
                  Online <span>Health Self-Assessment</span> Center
                </>
              )}
            </h1>
            <p>
              {isVi
                ? "Thực hiện các bộ câu hỏi sàng lọc tiêu chuẩn quốc tế (PHQ-9, GAD-7, ISI, Tim mạch...) để nhận điểm đánh giá nhanh, khuyến nghị cá nhân hóa và gợi ý chuyên khoa phù hợp tại Life Care."
                : "Complete clinically structured screening scales (PHQ-9, GAD-7, ISI, Cardiovascular Risk) for instant scoring, personalized advice, and Life Care specialty referrals."}
            </p>
            <div className="ht-hero-pills">
              <span className="pill">
                <CheckCircle2 size={14} />
                <span>{isVi ? "Hoàn toàn miễn phí" : "100% Free"}</span>
              </span>
              <span className="pill">
                <Clock size={14} />
                <span>{isVi ? "Chỉ mất 2–4 phút" : "Takes 2–4 mins"}</span>
              </span>
              <span className="pill">
                <ShieldCheck size={14} />
                <span>
                  {isVi ? "Bảo mật kết quả cá nhân" : "Private & confidential"}
                </span>
              </span>
            </div>
          </div>

          <div className="ht-hero-summary-card">
            <div className="summary-card-head">
              <span className="summary-eyebrow">
                {isVi ? "CHUẨN SÀNG LỌC Y KHOA" : "CLINICAL SCREENING"}
              </span>
              <strong>
                {isVi
                  ? "Nhanh gọn, khoa học & dễ hiểu"
                  : "Fast, structured & actionable"}
              </strong>
            </div>
            <div className="summary-metrics-row">
              <div className="summary-metric">
                <strong>{tests.length || 8}</strong>
                <span>{isVi ? "Bộ sàng lọc" : "Assessments"}</span>
              </div>
              <div className="summary-metric-sep" aria-hidden="true" />
              <div className="summary-metric">
                <strong>2–4′</strong>
                <span>{isVi ? "Thực hiện" : "Duration"}</span>
              </div>
              <div className="summary-metric-sep" aria-hidden="true" />
              <div className="summary-metric">
                <strong>24/7</strong>
                <span>{isVi ? "Tức thì" : "Instant"}</span>
              </div>
            </div>
            <div className="summary-card-note">
              <Stethoscope size={15} />
              <span>
                {isVi
                  ? "Gợi ý trực tiếp chuyên khoa & bác sĩ phù hợp ngay sau khi chấm điểm."
                  : "Automatically recommends the matching Life Care specialty right after scoring."}
              </span>
            </div>
          </div>
        </div>
      </section>

      <div className="ht-container">
        {loading ? (
          <div className="ht-loading-wrap">
            <Loader2 size={28} className="ht-spin" />
            <p>
              {isVi
                ? "Đang tải danh sách bài đánh giá..."
                : "Loading health assessments..."}
            </p>
          </div>
        ) : authRequired ? (
          <div className="ht-state-card">
            <div className="state-icon">
              <Lock size={24} />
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
              className="btn-ht-primary-pill"
              onClick={() => setShowLoginModal(true)}
            >
              {isVi ? "Đăng nhập ngay" : "Sign In Now"}
            </button>
          </div>
        ) : tests.length === 0 ? (
          <div className="ht-state-card">
            <div className="state-icon">
              <ClipboardList size={24} />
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
                <span className="ht-section-script">
                  {isVi ? "Bộ câu hỏi chuẩn hóa" : "Standardized screenings"}
                </span>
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
              {tests.map((test) => {
                const IconComp = ICON_MAP[test.icon] || HeartPulse;
                const qCount = Array.isArray(test.questions)
                  ? test.questions.length
                  : 0;
                const estMins = Math.max(2, Math.ceil(qCount * 0.4));

                return (
                  <article key={test.id} className="ht-card">
                    <div className="ht-card-top">
                      <div className="ht-icon-box">
                        <IconComp size={21} strokeWidth={1.9} />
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
                        <ClipboardList size={14} />
                        {isVi
                          ? `${qCount} câu hỏi`
                          : `${qCount} questions`}
                      </span>
                      <span>
                        <Clock size={14} />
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
                        {isVi ? "Bắt đầu làm bài test" : "Start Assessment"}
                      </span>
                      <ArrowRight size={15} />
                    </button>
                  </article>
                );
              })}
            </div>

            {pastHistory.length > 0 && (
              <div className="ht-history-card">
                <div className="ht-history-head">
                  <span className="history-ic-wrap">
                    <History size={18} />
                  </span>
                  <div>
                    <h3>
                      {isVi
                        ? "Lịch Sử Đánh Giá Gần Đây Của Bạn"
                        : "Your Recent Assessment History"}
                    </h3>
                    <span>
                      {isVi
                        ? "Lưu trữ riêng tư theo tài khoản bệnh nhân Life Care"
                        : "Stored privately in your Life Care patient record"}
                    </span>
                  </div>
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
                          <td
                            className="col-date"
                            data-label={isVi ? "Thời gian" : "Date"}
                          >
                            {formatDate(item.completed_at || item.createdAt)}
                          </td>
                          <td
                            className="col-score"
                            data-label={isVi ? "Điểm số" : "Score"}
                          >
                            <strong>
                              {item.total_score}/{item.max_score}
                            </strong>
                          </td>
                          <td
                            className="col-rate"
                            data-label={isVi ? "Tỷ lệ" : "Rate"}
                          >
                            {Math.round(item.percentage)}%
                          </td>
                          <td
                            className="col-level"
                            data-label={isVi ? "Mức đánh giá" : "Assessment"}
                          >
                            <span className="history-level-pill">
                              {item.health_level}
                            </span>
                          </td>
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

      {showLoginModal && (
        <LoginModal
          onClose={() => setShowLoginModal(false)}
          onLoginSuccess={() => {
            setShowLoginModal(false);
            fetchTests();
          }}
        />
      )}
    </>
  );
};

export default TestList;
