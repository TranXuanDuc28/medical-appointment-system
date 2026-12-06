import React, { Component } from "react";
import { connect } from "react-redux";
import { Modal } from "react-bootstrap";
import moment from "moment";
import { toast } from "react-toastify";
import {
  AlertTriangle,
  Calendar,
  Check,
  Copy,
  FileText,
  History,
  Loader2,
  Pill,
  RefreshCw,
  Sparkles,
  Stethoscope,
  User,
  X,
} from "lucide-react";
import {
  getMedicalSummary,
  getPatientHistory,
} from "../../../services/userServices";
import { getManagePatientCopy } from "./managePatientI18n";
import "./MedicalSummaryModal.scss";

const parseRecordDescription = (raw) => {
  if (!raw) return { isStructured: false, text: "" };
  if (typeof raw === "object") return { isStructured: true, ...raw };
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object") {
      return { isStructured: true, ...parsed };
    }
  } catch (e) {
    // Plain text fallback for legacy records
  }
  return { isStructured: false, text: String(raw) };
};

class MedicalSummaryModal extends Component {
  constructor(props) {
    super(props);
    this.state = {
      history: [],
      summary: "",
      aiError: false,
      isLoadingHistory: false,
      isLoadingAi: false,
      activeTab: "ai",
      copied: false,
    };
  }

  async componentDidUpdate(prevProps) {
    if (this.props.isOpenModal && !prevProps.isOpenModal) {
      if (this.props.dataModal?.patientId) {
        await this.loadHistoryAndSummary();
      }
    }
  }

  componentWillUnmount() {
    if (this._copyTimer) clearTimeout(this._copyTimer);
  }

  loadHistoryAndSummary = async () => {
    const t = getManagePatientCopy(this.props.language);
    const patientId = this.props.dataModal?.patientId;
    if (!patientId) return;

    this.setState({
      isLoadingHistory: true,
      isLoadingAi: false,
      summary: "",
      aiError: false,
      history: [],
      activeTab: "ai",
      copied: false,
    });

    try {
      const resHistory = await getPatientHistory(patientId);
      if (resHistory && resHistory.errCode === 0) {
        const history = Array.isArray(resHistory.data) ? resHistory.data : [];
        this.setState({ history, isLoadingHistory: false });

        if (history.length > 0) {
          await this.generateAiSummary(history);
        }
      } else {
        this.setState({ isLoadingHistory: false });
        toast.error(resHistory?.errMessage || t.summaryAiUnavailable);
      }
    } catch (e) {
      console.error(e);
      this.setState({ isLoadingHistory: false, aiError: true });
      toast.error(t.summaryAiUnavailable);
    }
  };

  generateAiSummary = async (historyInput) => {
    const history = historyInput || this.state.history;
    if (!history || history.length === 0) return;

    this.setState({ isLoadingAi: true, aiError: false, summary: "" });
    try {
      const resSummary = await getMedicalSummary({ history });
      const summaryText = resSummary?.summary || resSummary?.data?.summary;
      if (summaryText) {
        this.setState({ summary: summaryText, aiError: false });
      } else {
        this.setState({ aiError: true });
      }
    } catch (e) {
      console.error(e);
      this.setState({ aiError: true });
    } finally {
      this.setState({ isLoadingAi: false });
    }
  };

  handleCopyToClipboard = () => {
    const t = getManagePatientCopy(this.props.language);
    const { summary } = this.state;
    if (!summary) return;
    const plainText = summary.replace(/\*\*/g, "").replace(/^\*\s/gm, "- ");
    navigator.clipboard.writeText(plainText).then(
      () => {
        toast.success(t.summaryCopySuccess);
        this.setState({ copied: true });
        if (this._copyTimer) clearTimeout(this._copyTimer);
        this._copyTimer = setTimeout(() => this.setState({ copied: false }), 2000);
      },
      () => toast.error(t.summaryCopyFail)
    );
  };

  renderFormattedSummary = (text) => {
    if (!text) return null;
    const lines = text.split("\n");
    return lines.map((line, idx) => {
      let trimmed = line.trim();
      if (!trimmed) {
        return <div key={idx} className="msm-spacer" />;
      }

      const isBullet = trimmed.startsWith("*") || trimmed.startsWith("-");
      if (isBullet) {
        trimmed = trimmed.replace(/^[\*\-]\s*/, "");
      }

      const parts = trimmed.split(/(\*\*.*?\*\*)/g);
      const renderedContent = parts.map((part, pIdx) => {
        if (part.startsWith("**") && part.endsWith("**")) {
          return <strong key={pIdx}>{part.slice(2, -2)}</strong>;
        }
        return part;
      });

      if (isBullet) {
        return (
          <div key={idx} className="msm-bullet">
            <span className="msm-bullet-dot" />
            <div>{renderedContent}</div>
          </div>
        );
      }

      return (
        <div key={idx} className="msm-line">
          {renderedContent}
        </div>
      );
    });
  };

  renderTimeline = (t) => {
    const { history } = this.state;
    if (!history || history.length === 0) {
      return (
        <div className="msm-empty">
          <History size={28} />
          <p>{t.summaryNoHistory}</p>
        </div>
      );
    }

    return (
      <div className="msm-timeline">
        {history.map((rec, idx) => {
          const parsed = parseRecordDescription(rec.description);
          const doctorName = rec.User
            ? `${rec.User.firstName || ""} ${rec.User.lastName || ""}`.trim()
            : "—";
          const dateStr = rec.createdAt
            ? moment(rec.createdAt).format("DD/MM/YYYY · HH:mm")
            : "—";
          const meds = Array.isArray(parsed.prescription)
            ? parsed.prescription
            : [];

          return (
            <div key={rec.id || idx} className="msm-visit-card">
              <div className="msm-visit-head">
                <div className="msm-visit-date">
                  <Calendar size={14} />
                  <span>{dateStr}</span>
                </div>
                <div className="msm-visit-doctor">
                  <Stethoscope size={14} />
                  <span>
                    {t.summaryDoctor}: <strong>{doctorName}</strong>
                  </span>
                </div>
              </div>

              {parsed.isStructured ? (
                <div className="msm-visit-body">
                  {parsed.diagnosis && (
                    <div className="msm-visit-diag">
                      <span className="msm-field-label">{t.summaryDiagnosis}:</span>{" "}
                      <strong>{parsed.diagnosis}</strong>
                    </div>
                  )}
                  {parsed.clinicalExam && (
                    <div className="msm-visit-field">
                      <span className="msm-field-label">{t.summaryClinical}:</span>{" "}
                      <span>{parsed.clinicalExam}</span>
                    </div>
                  )}
                  {(parsed.treatment || parsed.conclusion) && (
                    <div className="msm-visit-field">
                      <span className="msm-field-label">{t.summaryTreatment}:</span>{" "}
                      <span>{parsed.treatment || parsed.conclusion}</span>
                    </div>
                  )}
                  {parsed.advice && (
                    <div className="msm-visit-field">
                      <span className="msm-field-label">{t.summaryAdvice}:</span>{" "}
                      <span>{parsed.advice}</span>
                    </div>
                  )}
                  {parsed.allergy &&
                    parsed.allergy.toLowerCase() !== "không" &&
                    parsed.allergy.toLowerCase() !== "none" && (
                      <div className="msm-visit-allergy">
                        <AlertTriangle size={14} />
                        <span>
                          <strong>{t.summaryAllergy}:</strong> {parsed.allergy}
                        </span>
                      </div>
                    )}

                  <div className="msm-visit-meds">
                    <div className="msm-meds-title">
                      <Pill size={14} />
                      <span>
                        {t.summaryMeds} ({meds.length})
                      </span>
                    </div>
                    {meds.length > 0 ? (
                      <ul className="msm-meds-list">
                        {meds.map((m, mIdx) => (
                          <li key={mIdx}>
                            <strong>{m.name || m.label}</strong>
                            {m.quantity ? ` × ${m.quantity}` : ""}
                            {m.dosage ? ` — ${m.dosage}` : ""}
                            {m.note ? ` (${m.note})` : ""}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <div className="msm-no-meds">{t.summaryNoMeds}</div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="msm-visit-body msm-legacy-text">
                  <FileText size={14} className="me-1" />
                  <span>{parsed.text || "—"}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  render() {
    const { isOpenModal, closeSummaryModal, dataModal, language } = this.props;
    const {
      summary,
      aiError,
      isLoadingHistory,
      isLoadingAi,
      history,
      activeTab,
      copied,
    } = this.state;

    const t = getManagePatientCopy(language);

    return (
      <Modal
        show={isOpenModal}
        onHide={closeSummaryModal}
        dialogClassName="msm-dialog"
        className="msm-modal"
        size="lg"
        centered
      >
        <div className="msm-content">
          {/* Header */}
          <div className="msm-header">
            <div className="msm-header-left">
              <div className="msm-header-icon">
                <Sparkles size={20} />
              </div>
              <div>
                <h5 className="msm-title">{t.summaryTitle}</h5>
                <p className="msm-subtitle">{t.summarySubtitle}</p>
              </div>
            </div>
            <button
              type="button"
              className="msm-close-btn"
              onClick={closeSummaryModal}
              aria-label="Close"
            >
              <X size={18} />
            </button>
          </div>

          {/* Patient bar + Tabs */}
          <div className="msm-subbar">
            <div className="msm-patient-pill">
              <User size={15} />
              <span>{t.summaryPatientLabel}:</span>
              <strong>{dataModal?.patientName || "—"}</strong>
              {history.length > 0 && (
                <span className="msm-count-badge">
                  {t.summaryVisitCount(history.length)}
                </span>
              )}
            </div>

            <div className="msm-tabs">
              <button
                type="button"
                className={`msm-tab ${activeTab === "ai" ? "is-active" : ""}`}
                onClick={() => this.setState({ activeTab: "ai" })}
              >
                <Sparkles size={14} />
                <span>{t.summaryTabAi}</span>
              </button>
              <button
                type="button"
                className={`msm-tab ${activeTab === "timeline" ? "is-active" : ""}`}
                onClick={() => this.setState({ activeTab: "timeline" })}
              >
                <History size={14} />
                <span>
                  {t.summaryTabTimeline} ({history.length})
                </span>
              </button>
            </div>
          </div>

          {/* Body */}
          <div className="msm-body">
            {isLoadingHistory ? (
              <div className="msm-loading">
                <Loader2 size={28} className="msm-spin text-primary" />
                <span>{t.summaryLoadingHistory}</span>
              </div>
            ) : activeTab === "ai" ? (
              <div className="msm-ai-panel">
                {history.length === 0 ? (
                  <div className="msm-empty">
                    <Sparkles size={28} />
                    <p>{t.summaryNoHistory}</p>
                  </div>
                ) : isLoadingAi ? (
                  <div className="msm-loading">
                    <Loader2 size={28} className="msm-spin text-primary" />
                    <span>{t.summaryLoadingAi}</span>
                  </div>
                ) : aiError ? (
                  <div className="msm-error-box">
                    <AlertTriangle size={22} />
                    <p>{t.summaryAiUnavailable}</p>
                    <div className="msm-error-actions">
                      <button
                        type="button"
                        className="msm-btn-outline"
                        onClick={() => this.generateAiSummary()}
                      >
                        <RefreshCw size={14} />
                        <span>{t.summaryRegenerate}</span>
                      </button>
                      <button
                        type="button"
                        className="msm-btn-primary"
                        onClick={() => this.setState({ activeTab: "timeline" })}
                      >
                        <History size={14} />
                        <span>{t.summaryTabTimeline}</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="msm-ai-toolbar">
                      <button
                        type="button"
                        className="msm-btn-outline"
                        onClick={() => this.generateAiSummary()}
                        disabled={isLoadingAi}
                      >
                        <RefreshCw size={14} />
                        <span>{t.summaryRegenerate}</span>
                      </button>
                      {summary && (
                        <button
                          type="button"
                          className="msm-btn-outline"
                          onClick={this.handleCopyToClipboard}
                        >
                          {copied ? <Check size={14} /> : <Copy size={14} />}
                          <span>{copied ? t.summaryCopied : t.summaryCopy}</span>
                        </button>
                      )}
                    </div>
                    <div className="msm-summary-box">
                      {this.renderFormattedSummary(summary)}
                    </div>
                  </>
                )}
              </div>
            ) : (
              this.renderTimeline(t)
            )}
          </div>

          {/* Footer */}
          <div className="msm-footer">
            <button
              type="button"
              className="msm-btn-close-footer"
              onClick={closeSummaryModal}
            >
              {t.summaryClose}
            </button>
          </div>
        </div>
      </Modal>
    );
  }
}

const mapStateToProps = (state) => ({
  language: state.app.language,
});

export default connect(mapStateToProps)(MedicalSummaryModal);
