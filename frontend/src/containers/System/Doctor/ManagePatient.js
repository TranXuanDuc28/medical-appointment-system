import { watchStaffData } from "../../../hooks/useStaffRefresh";
import React, { Component } from "react";
import { connect } from "react-redux";
import { Link } from "react-router-dom";
import moment from "moment";
import { toast } from "react-toastify";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock,
  Edit3,
  FileText,
  MapPin,
  Phone,
  Receipt,
  RefreshCw,
  Search,
  Sparkles,
  Stethoscope,
  UserCheck,
  Users,
  UserX,
  X,
} from "lucide-react";
import DatePicker from "../../../components/Input/DatePicker";
import { LANGUAGE } from "../../../utils";
import {
  getAllPatientForDoctor,
  postSendRemedy,
} from "../../../services/userServices";
import RemedyModal from "./RemedyModal";
import MedicalSummaryModal from "./MedicalSummaryModal";
import { computeExactAge, getManagePatientCopy } from "./managePatientI18n";
import "./ManagePatient.scss";

const getVisitBucket = (item) => {
  const vStatus = item?.visit?.status;
  if (vStatus === "COMPLETED" || item?.status === "FULFILLED") return "DONE";
  if (vStatus === "IN_PROGRESS") return "ACTIVE";
  if (vStatus === "WAITING" || vStatus === "CALLED") return "WAITING";
  return "NOT_ARRIVED";
};

const normalizeSearch = (str) =>
  String(str || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();

class ManagePatient extends Component {
  constructor(props) {
    super(props);
    this.state = {
      currentDate: moment().startOf("day").valueOf(),
      dataPatient: [],
      isOpenModalRemedy: false,
      isOpenModalSummary: false,
      dataModal: {},
      summaryModalData: {},
      isLoadingList: false,
      isProcessing: false,
      searchQuery: "",
      statusFilter: "ALL",
      lastUpdatedAt: null,
    };
  }

  async componentDidMount() {
    this.unwatch = watchStaffData(this.getDataPatient);
    await this.getDataPatient();
  }

  componentWillUnmount() {
    if (this.unwatch) this.unwatch();
  }

  componentDidUpdate(prevProps) {
    if (prevProps.language !== this.props.language) {
      this.getDataPatient();
    }
  }

  // silent === true: tự cập nhật ngầm, không vòng xoay, không báo lỗi
  getDataPatient = async (silent) => {
    const quiet = silent === true;
    const { user, language } = this.props;
    const { currentDate } = this.state;
    const t = getManagePatientCopy(language);
    if (!user?.id) return;

    const formattedDate = new Date(currentDate).getTime();
    if (!quiet) this.setState({ isLoadingList: true });
    try {
      const res = await getAllPatientForDoctor({
        doctorId: user.id,
        roleId: user.roleId,
        date: formattedDate,
        lang: language,
      });
      if (this.state.currentDate !== currentDate) return; // đã đổi ngày khi đang tải
      if (res && res.errCode === 0) {
        this.setState({
          dataPatient: Array.isArray(res.data) ? res.data : [],
          lastUpdatedAt: new Date(),
        });
      } else if (!quiet) {
        toast.error(res?.errMessage || t.toastLoadError);
      }
    } catch (err) {
      console.error("Failed to fetch patients:", err);
      if (!quiet) toast.error(t.toastLoadError);
    } finally {
      this.setState({ isLoadingList: false });
    }
  };

  handleOnChangeDatePicker = (date) => {
    if (!date || !date[0]) return;
    const nextMs = moment(date[0]).startOf("day").valueOf();
    this.setState({ currentDate: nextMs }, () => {
      this.getDataPatient();
    });
  };

  handleQuickDate = (offsetDays) => {
    const nextMs = moment().startOf("day").add(offsetDays, "days").valueOf();
    this.setState({ currentDate: nextMs }, () => {
      this.getDataPatient();
    });
  };

  buildModalData = (item) => {
    const examPrice = Number(item.doctorInforData?.priceTypeData?.valueVi || 300000);
    const patientName =
      item.patientProfile?.fullName ||
      `${item.patientData?.firstName || ""} ${item.patientData?.lastName || ""}`.trim();
    const patientDob =
      item.patientProfile?.dateOfBirth ||
      item.patientData?.dateOfBirth ||
      "";
    const genderRaw =
      item.patientData?.genderData?.valueVi ||
      (item.patientProfile?.gender === "F"
        ? "Nữ"
        : item.patientProfile?.gender === "O"
        ? "Khác"
        : "Nam");

    return {
      ...item,
      patientId: item.patientId,
      doctorId: item.doctorId,
      timeType: item.timeType,
      date: item.date,
      email: item.patientData?.email || "",
      patientName,
      patientDob,
      patientPhone: item.patientProfile?.phoneNumber || item.patientData?.phoneNumber || "",
      patientAddress: item.patientProfile?.address || item.patientData?.address || "",
      patientGender: genderRaw,
      examinationPrice: examPrice,
      visit: item.visit || null,
      invoice: item.invoice || null,
      encounter: item.encounter || null,
    };
  };

  handleBtnConfirm = (item) => {
    this.setState({
      isOpenModalRemedy: true,
      dataModal: this.buildModalData(item),
    });
  };

  closeRemedyModal = () => {
    this.setState({
      isOpenModalRemedy: false,
      dataModal: {},
    });
  };

  handleBtnSummary = (item) => {
    const patientName =
      item.patientName ||
      item.patientProfile?.fullName ||
      `${item.patientData?.firstName || ""} ${item.patientData?.lastName || ""}`.trim();
    this.setState({
      isOpenModalSummary: true,
      summaryModalData: {
        patientId: item.patientId,
        patientName,
      },
    });
  };

  closeSummaryModal = () => {
    this.setState({
      isOpenModalSummary: false,
      summaryModalData: {},
    });
  };

  sendRemedy = async (dataChild) => {
    if (this.state.isProcessing) return;
    const { dataModal } = this.state;
    const t = getManagePatientCopy(this.props.language);
    this.setState({ isProcessing: true });
    try {
      const res = await postSendRemedy({
        doctorId: dataModal.doctorId,
        visitId: dataModal.visit?.id,
        sendEmail: dataChild.sendEmail,
        language: this.props.language,
        prescription: dataChild.prescription,
        examinationPrice: dataChild.examinationPrice,
        medicinePrice: dataChild.medicinePrice,
        totalPrice: dataChild.totalPrice,
        patientInfo: dataChild.patientInfo,
        examInfo: dataChild.examInfo,
      });

      if (res && res.errCode === 0) {
        toast.success(dataChild.sendEmail ? t.toastSendSuccess : t.toastSaved);
        this.closeRemedyModal();
        await this.getDataPatient();
        return true;
      } else {
        toast.error(res?.errMessage || t.toastSendFail);
      }
    } catch (error) {
      console.error("Error sending remedy:", error);
      toast.error(error?.response?.data?.errMessage || t.toastSendError);
    } finally {
      this.setState({ isProcessing: false });
    }
  };

  renderVisitStatus = (item, t) => {
    const v = item.visit;
    const inv = item.invoice;

    if (!v) {
      if (item.status === "FULFILLED") {
        return (
          <div className="mp-status-stack">
            <span className="mp-pill is-done">
              <CheckCircle2 size={13} />
              <span>{t.statusCompleted}</span>
            </span>
          </div>
        );
      }
      return (
        <div className="mp-status-stack">
          <span className="mp-pill is-muted">
            <UserX size={13} />
            <span>{t.notCheckedIn}</span>
          </span>
        </div>
      );
    }

    const statusConfig = {
      WAITING: { cls: "is-waiting", icon: Clock, label: t.statusWaiting },
      CALLED: { cls: "is-called", icon: Activity, label: t.statusCalled },
      IN_PROGRESS: { cls: "is-active", icon: Stethoscope, label: t.statusInProgress },
      COMPLETED: { cls: "is-done", icon: CheckCircle2, label: t.statusCompleted },
      NO_SHOW: { cls: "is-danger", icon: UserX, label: t.statusNoShow },
      CANCELLED: { cls: "is-muted", icon: X, label: t.statusCancelled },
    };
    const cfg = statusConfig[v.status] || statusConfig.WAITING;
    const IconComp = cfg.icon;

    return (
      <div className="mp-status-stack">
        <div className="mp-status-row">
          <span className={`mp-pill ${cfg.cls}`}>
            <IconComp size={13} />
            <span>{cfg.label}</span>
          </span>
          {v.displayNo && (
            <span className="mp-ticket-tag">{v.displayNo}</span>
          )}
          {v.priority === "EMERGENCY" && (
            <span className="mp-pill is-danger">
              <AlertTriangle size={12} />
              <span>{t.emergencyBadge}</span>
            </span>
          )}
          {v.priority === "PRIORITY" && (
            <span className="mp-pill is-priority">{t.priorityBadge}</span>
          )}
        </div>

        {inv && (
          <div className="mp-invoice-meta">
            <Receipt size={12} />
            <span
              className={
                inv.status === "PAID"
                  ? "mp-inv-paid"
                  : inv.status === "UNPAID"
                  ? "mp-inv-unpaid"
                  : "mp-inv-void"
              }
            >
              {inv.status === "PAID"
                ? t.invoicePaid
                : inv.status === "UNPAID"
                ? t.invoiceUnpaid
                : t.invoiceVoid}
            </span>
            {inv.total > 0 && (
              <span className="mp-inv-amount">
                · {Number(inv.total).toLocaleString("vi-VN")} đ
              </span>
            )}
          </div>
        )}

        {item.encounter?.diagnosis && (
          <div className="mp-diagnosis-preview" title={item.encounter.diagnosis}>
            <strong>{t.recordedDiagnosis}:</strong> {item.encounter.diagnosis}
          </div>
        )}
      </div>
    );
  };

  renderRowActions = (item, t) => {
    const vStatus = item.visit?.status;
    const invStatus = item.invoice?.status;
    const isPaid = invStatus === "PAID";
    const isProcessing = this.state.isProcessing;

    let primaryBtn = null;
    if (isPaid) {
      primaryBtn = (
        <span className="mp-finalized-badge">
          <CheckCircle2 size={14} />
          <span>{t.paidDoneLabel}</span>
        </span>
      );
    } else if (vStatus === "IN_PROGRESS") {
      primaryBtn = (
        <button
          type="button"
          className="mp-btn mp-btn-primary"
          onClick={() => this.handleBtnConfirm(item)}
          disabled={isProcessing}
        >
          <FileText size={15} />
          <span>{isProcessing ? t.processing : t.btnExamPrescribe}</span>
        </button>
      );
    } else if (vStatus === "COMPLETED" || item.status === "FULFILLED") {
      primaryBtn = (
        <button
          type="button"
          className="mp-btn mp-btn-teal"
          onClick={() => this.handleBtnConfirm(item)}
          disabled={isProcessing}
        >
          <Edit3 size={15} />
          <span>{isProcessing ? t.processing : t.btnEditRemedy}</span>
        </button>
      );
    } else if (vStatus === "WAITING" || vStatus === "CALLED") {
      primaryBtn = (
        <Link to="/doctor/queue" className="mp-btn mp-btn-outline-blue">
          <Stethoscope size={15} />
          <span>{t.btnGoQueueStart}</span>
        </Link>
      );
    } else {
      primaryBtn = (
        <span className="mp-wait-hint">
          <Clock size={14} />
          <span>{t.btnWaitCheckin}</span>
        </span>
      );
    }

    return (
      <div className="mp-actions">
        {primaryBtn}
        <button
          type="button"
          className="mp-btn mp-btn-ai"
          onClick={() => this.handleBtnSummary(item)}
        >
          <Sparkles size={15} />
          <span>{t.btnAiSummary}</span>
        </button>
      </div>
    );
  };

  render() {
    const {
      dataPatient,
      isOpenModalRemedy,
      isOpenModalSummary,
      dataModal,
      summaryModalData,
      currentDate,
      isLoadingList,
      isProcessing,
      searchQuery,
      statusFilter,
      lastUpdatedAt,
    } = this.state;

    const { language } = this.props;
    const t = getManagePatientCopy(language);

    const todayMs = moment().startOf("day").valueOf();
    const yesterdayMs = moment().startOf("day").subtract(1, "days").valueOf();
    const tomorrowMs = moment().startOf("day").add(1, "days").valueOf();

    // Compute KPI counts
    let countActive = 0;
    let countWaiting = 0;
    let countNotArrived = 0;
    let countDone = 0;
    dataPatient.forEach((item) => {
      const b = getVisitBucket(item);
      if (b === "ACTIVE") countActive += 1;
      else if (b === "WAITING") countWaiting += 1;
      else if (b === "DONE") countDone += 1;
      else countNotArrived += 1;
    });
    const countReady = countActive + countWaiting;

    // Filter rows
    const normQ = normalizeSearch(searchQuery);
    const filteredList = dataPatient.filter((item) => {
      const bucket = getVisitBucket(item);
      if (statusFilter === "READY" && bucket !== "ACTIVE" && bucket !== "WAITING") return false;
      if (statusFilter === "ACTIVE" && bucket !== "ACTIVE") return false;
      if (statusFilter === "WAITING" && bucket !== "WAITING") return false;
      if (statusFilter === "NOT_ARRIVED" && bucket !== "NOT_ARRIVED") return false;
      if (statusFilter === "DONE" && bucket !== "DONE") return false;

      if (!normQ) return true;
      const fullName =
        item.patientProfile?.fullName ||
        `${item.patientData?.firstName || ""} ${item.patientData?.lastName || ""}`;
      const timeLabel =
        language === LANGUAGE.VI
          ? item.timeTypeDataPatient?.valueVi
          : item.timeTypeDataPatient?.valueEn;
      const haystack = normalizeSearch(
        [
          fullName,
          item.patientProfile?.phoneNumber,
          item.patientData?.phoneNumber,
          item.patientProfile?.address,
          item.patientData?.address,
          timeLabel,
          item.visit?.displayNo,
          item.encounter?.diagnosis,
        ].join(" ")
      );
      return haystack.includes(normQ);
    });

    const formattedUpdated = lastUpdatedAt
      ? moment(lastUpdatedAt).format("HH:mm:ss")
      : "--:--";

    return (
      <div className="mp-page">
        <div className="mp-shell">
          {/* Hero Header */}
          <div className="mp-hero">
            <div className="mp-hero-left">
              <div className="mp-hero-icon">
                <CalendarDays size={26} />
              </div>
              <div>
                <h1 className="mp-hero-title">{t.pageTitle}</h1>
                <p className="mp-hero-sub">{t.pageSubtitle}</p>
              </div>
            </div>
            <div className="mp-hero-right">
              <span className="mp-updated-pill">
                <Clock size={14} />
                <span>
                  {t.updatedAt} {formattedUpdated}
                </span>
              </span>
              <Link to="/doctor/queue" className="mp-hero-btn mp-hero-btn-ghost">
                <Stethoscope size={16} />
                <span>{t.goQueue}</span>
                <ArrowRight size={15} />
              </Link>
              <button
                type="button"
                className="mp-hero-btn mp-hero-btn-primary"
                onClick={this.getDataPatient}
                disabled={isLoadingList}
              >
                <RefreshCw size={16} className={isLoadingList ? "mp-spin" : ""} />
                <span>{t.refresh}</span>
              </button>
            </div>
          </div>

          {/* 4 Uniform KPI Filter Cards */}
          <div className="mp-kpi-grid">
            <button
              type="button"
              className={`mp-kpi-card ${statusFilter === "ALL" ? "is-selected" : ""}`}
              onClick={() => this.setState({ statusFilter: "ALL" })}
            >
              <div className="mp-kpi-icon is-blue">
                <Users size={22} />
              </div>
              <div className="mp-kpi-body">
                <div className="mp-kpi-value">{dataPatient.length}</div>
                <div className="mp-kpi-label">{t.kpiTotal}</div>
              </div>
            </button>

            <button
              type="button"
              className={`mp-kpi-card is-teal ${statusFilter === "READY" ? "is-selected" : ""}`}
              onClick={() =>
                this.setState({
                  statusFilter: statusFilter === "READY" ? "ALL" : "READY",
                })
              }
            >
              <div className="mp-kpi-icon is-teal">
                <UserCheck size={22} />
              </div>
              <div className="mp-kpi-body">
                <div className="mp-kpi-value">{countReady}</div>
                <div className="mp-kpi-label">{t.kpiReady}</div>
              </div>
            </button>

            <button
              type="button"
              className={`mp-kpi-card is-amber ${
                statusFilter === "NOT_ARRIVED" ? "is-selected" : ""
              }`}
              onClick={() =>
                this.setState({
                  statusFilter: statusFilter === "NOT_ARRIVED" ? "ALL" : "NOT_ARRIVED",
                })
              }
            >
              <div className="mp-kpi-icon is-amber">
                <Clock size={22} />
              </div>
              <div className="mp-kpi-body">
                <div className="mp-kpi-value">{countNotArrived}</div>
                <div className="mp-kpi-label">{t.kpiNotCheckedIn}</div>
              </div>
            </button>

            <button
              type="button"
              className={`mp-kpi-card is-green ${statusFilter === "DONE" ? "is-selected" : ""}`}
              onClick={() =>
                this.setState({
                  statusFilter: statusFilter === "DONE" ? "ALL" : "DONE",
                })
              }
            >
              <div className="mp-kpi-icon is-green">
                <CheckCircle2 size={22} />
              </div>
              <div className="mp-kpi-body">
                <div className="mp-kpi-value">{countDone}</div>
                <div className="mp-kpi-label">{t.kpiCompleted}</div>
              </div>
            </button>
          </div>

          {/* Toolbar: Date picker + quick shortcuts + search + status chips */}
          <div className="mp-toolbar">
            <div className="mp-date-group">
              <div className="mp-date-input-wrap">
                <CalendarDays size={16} className="mp-date-icon" />
                <DatePicker
                  onChange={this.handleOnChangeDatePicker}
                  className="mp-date-picker form-control"
                  value={currentDate}
                />
              </div>
              <div className="mp-date-shortcuts">
                <button
                  type="button"
                  className={`mp-chip ${currentDate === yesterdayMs ? "is-active" : ""}`}
                  onClick={() => this.handleQuickDate(-1)}
                >
                  {t.yesterday}
                </button>
                <button
                  type="button"
                  className={`mp-chip ${currentDate === todayMs ? "is-active" : ""}`}
                  onClick={() => this.handleQuickDate(0)}
                >
                  {t.today}
                </button>
                <button
                  type="button"
                  className={`mp-chip ${currentDate === tomorrowMs ? "is-active" : ""}`}
                  onClick={() => this.handleQuickDate(1)}
                >
                  {t.tomorrow}
                </button>
              </div>
            </div>

            <div className="mp-search-wrap">
              <Search size={16} className="mp-search-icon" />
              <input
                type="text"
                className="mp-search-input"
                value={searchQuery}
                onChange={(e) => this.setState({ searchQuery: e.target.value })}
                placeholder={t.searchPlaceholder}
              />
              {searchQuery && (
                <button
                  type="button"
                  className="mp-search-clear"
                  onClick={() => this.setState({ searchQuery: "" })}
                  aria-label="Clear"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <div className="mp-filter-chips">
              {[
                { key: "ALL", label: `${t.filterAll} (${dataPatient.length})` },
                { key: "ACTIVE", label: `${t.filterActive} (${countActive})` },
                { key: "WAITING", label: `${t.filterWaiting} (${countWaiting})` },
                { key: "NOT_ARRIVED", label: `${t.filterNotArrived} (${countNotArrived})` },
                { key: "DONE", label: `${t.filterDone} (${countDone})` },
              ].map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  className={`mp-chip ${statusFilter === chip.key ? "is-active" : ""}`}
                  onClick={() => this.setState({ statusFilter: chip.key })}
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </div>

          {/* Patient Table Card (preserve .table-manage-patient table for E2E) */}
          <div className="mp-table-card">
            <div className="table-manage-patient">
              <table className="table mp-table">
                <thead>
                  <tr>
                    <th className="mp-col-idx">{t.colIndex}</th>
                    <th className="mp-col-time">{t.colTime}</th>
                    <th className="mp-col-patient">{t.colPatient}</th>
                    <th className="mp-col-contact">{t.colContact}</th>
                    <th className="mp-col-status">{t.colStatus}</th>
                    <th className="mp-col-action">{t.colAction}</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoadingList ? (
                    <tr>
                      <td colSpan="6" className="mp-empty-cell">
                        <div className="mp-loading-box">
                          <RefreshCw size={22} className="mp-spin" />
                          <span>{t.loadingList}</span>
                        </div>
                      </td>
                    </tr>
                  ) : filteredList.length > 0 ? (
                    filteredList.map((item, index) => {
                      const patientName =
                        item.patientProfile?.fullName ||
                        `${item.patientData?.firstName || ""} ${
                          item.patientData?.lastName || ""
                        }`.trim();
                      const dob =
                        item.patientProfile?.dateOfBirth ||
                        item.patientData?.dateOfBirth;
                      const age = computeExactAge(dob);
                      const genderLabel =
                        language === LANGUAGE.VI
                          ? item.patientData?.genderData?.valueVi
                          : item.patientData?.genderData?.valueEn;
                      const phone =
                        item.patientProfile?.phoneNumber || item.patientData?.phoneNumber;
                      const address =
                        item.patientProfile?.address || item.patientData?.address;
                      const timeLabel =
                        language === LANGUAGE.VI
                          ? item.timeTypeDataPatient?.valueVi
                          : item.timeTypeDataPatient?.valueEn;
                      const isInProgress = item.visit?.status === "IN_PROGRESS";

                      return (
                        <tr
                          key={item.id || index}
                          className={isInProgress ? "mp-row-active" : ""}
                        >
                          <td className="mp-col-idx">{index + 1}</td>
                          <td className="mp-col-time">
                            <span className="mp-time-badge">
                              <Clock size={13} />
                              <span>{timeLabel || "--:--"}</span>
                            </span>
                          </td>
                          <td className="mp-col-patient">
                            <div className="mp-patient-name">{patientName || "—"}</div>
                            <div className="mp-patient-sub">
                              {age !== null && (
                                <span>
                                  {age} {t.yearsOld}
                                </span>
                              )}
                              {age !== null && genderLabel && <span>·</span>}
                              {genderLabel && <span>{genderLabel}</span>}
                              {item.visit?.triageNote && (
                                <>
                                  <span>·</span>
                                  <span className="mp-triage-note" title={item.visit.triageNote}>
                                    {item.visit.triageNote}
                                  </span>
                                </>
                              )}
                            </div>
                            {item.symptoms && (
                              <details className="mp-symptoms">
                                <summary>
                                  {t.symptomsLabel}: {item.symptoms.split("\n")[0].replace(/^-\s*[^:]*:\s*/, "")}
                                </summary>
                                <p>{item.symptoms}</p>
                              </details>
                            )}
                          </td>
                          <td className="mp-col-contact">
                            <div className="mp-contact-line">
                              <Phone size={13} />
                              <span>{phone || t.noPhone}</span>
                            </div>
                            <div className="mp-contact-line is-muted">
                              <MapPin size={13} />
                              <span>{address || t.noAddress}</span>
                            </div>
                          </td>
                          <td className="mp-col-status">
                            {this.renderVisitStatus(item, t)}
                          </td>
                          <td className="mp-col-action">
                            {this.renderRowActions(item, t)}
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan="6" className="mp-empty-cell">
                        <div className="mp-empty-box">
                          <CalendarDays size={32} />
                          <div className="mp-empty-title">
                            {dataPatient.length > 0 ? t.emptyFilter : t.emptyDay}
                          </div>
                          {dataPatient.length > 0 && (
                            <button
                              type="button"
                              className="mp-btn mp-btn-outline-blue mt-2"
                              onClick={() =>
                                this.setState({ searchQuery: "", statusFilter: "ALL" })
                              }
                            >
                              {t.clearFilter}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {isOpenModalRemedy && (
          <RemedyModal
            isOpenModal={isOpenModalRemedy}
            dataModal={dataModal}
            closeRemedyModal={this.closeRemedyModal}
            sendRemedy={this.sendRemedy}
            isProcessing={isProcessing}
            onOpenSummary={() => this.handleBtnSummary(dataModal)}
          />
        )}

        <MedicalSummaryModal
          isOpenModal={isOpenModalSummary}
          dataModal={summaryModalData}
          closeSummaryModal={this.closeSummaryModal}
        />
      </div>
    );
  }
}

const mapStateToProps = (state) => ({
  language: state.app.language,
  user: state.user.userInfo,
});

export default connect(mapStateToProps)(ManagePatient);
