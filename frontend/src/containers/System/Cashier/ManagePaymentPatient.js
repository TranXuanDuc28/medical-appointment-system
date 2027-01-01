import { watchStaffData } from "../../../hooks/useStaffRefresh";
import React, { Component } from "react";
import { connect } from "react-redux";
import moment from "moment";
import { toast } from "react-toastify";
import { ClipLoader } from "react-spinners";
import {
  Banknote,
  Calculator,
  CheckCircle2,
  ClipboardList,
  Clock,
  CreditCard,
  Inbox,
  MapPin,
  Phone,
  Printer,
  QrCode,
  RefreshCw,
  Search,
  Stethoscope,
  X,
} from "lucide-react";
import DatePicker from "../../../components/Input/DatePicker";
import { getAllPatientForDoctor } from "../../../services/userServices";
import PaymentModal from "./PaymentModal";
import ReceiptModal from "./ReceiptModal";
import { getSocket } from "../../../socket";
import "./ManagePaymentPatient.scss";
import { tr } from "../../../utils/tr";

const socket = getSocket();

/** Tiền khám/thuốc/tổng của một dòng: lấy từ hoá đơn thật (item.invoice); chưa có hoá đơn thì dùng giá khám của bác sĩ. */
const extractFees = (item) => {
  const inv = item && item.invoice;
  if (inv && Number(inv.total) > 0) {
    return { examFee: Number(inv.examinationFee) || 0, medFee: Number(inv.medicineFee) || 0, totalFee: Number(inv.total) };
  }
  const doctorExamFee = Number(item?.doctorInforData?.priceTypeData?.valueVi) || 300000;
  return { examFee: doctorExamFee, medFee: 0, totalFee: doctorExamFee };
};

class ManagePaymentPatient extends Component {
  constructor(props) {
    super(props);
    this.state = {
      dataPatient: [],
      loading: true,
      searchKeyword: "",
      statusFilter: "ALL", // 'ALL' | 'UNPAID' | 'PAID' (trạng thái hoá đơn)
      dateMode: "ALL", // 'ALL' | 'DATE'
      selectedDate: moment(new Date()).startOf("day").valueOf(),

      // Payment Modal
      isOpenModal: false,
      dataModal: null,

      // Receipt Modal
      isOpenReceiptModal: false,
      dataReceipt: null,

      isShowLoading: false,
    };
  }

  async componentDidMount() {
    const { user } = this.props;

    if (user && socket) {
      if (!socket.connected) socket.connect();
      socket.emit("ADD_USER", {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        roleId: user.roleId, // R4 for cashier
      });
    }

    if (socket) {
      // Listen for payment confirmation from Webhook or other cashiers
      socket.on("PAYMENT_CONFIRMED", (data) => {
        this.setState((prevState) => ({
          dataPatient: prevState.dataPatient.map((item) =>
            String(item.id) === String(data.bookingId)
              ? {
                  ...item,
                  invoice: {
                    ...(item.invoice || {}),
                    status: "PAID",
                    total: Number(data.amount) || (item.invoice && item.invoice.total) || 0,
                    cashier: tr("Hệ thống xác nhận", "System confirmation"),
                    paymentMethod: "TRANSFER_QR",
                    paidAt: Date.now(),
                  },
                }
              : item
          ),
        }));

        toast.success(
          tr(`Xác nhận thanh toán cho mã #${data.bookingId} (${data.patientName || ""}) số tiền ${Number(
            data.amount || 0
          ).toLocaleString("vi-VN")} đ`, `Confirm payment for #${data.bookingId} (${data.patientName || ""}), amount ${Number(data.amount || 0).toLocaleString("vi-VN")} VND`)
        );
      });

      socket.on("PAYMENT_SENT", () => {
        this.setState({ isShowLoading: false });
        toast.success(tr("Xác nhận thanh toán và gửi thông báo thành công!", "Payment confirmed and notification sent!"));
        this.getDataPatient();
      });

      socket.on("ERROR", ({ message }) => {
        this.setState({ isShowLoading: false });
        toast.error(message || tr("Đã có lỗi xảy ra!", "Something went wrong!"));
      });
    }

    this.unwatch = watchStaffData(this.getDataPatient);
    await this.getDataPatient();
  }

  componentWillUnmount() {
    if (this.unwatch) this.unwatch();
    if (socket) {
      socket.off("PAYMENT_CONFIRMED");
      socket.off("PAYMENT_SENT");
      socket.off("ERROR");
    }
  }

  componentDidUpdate(prevProps) {
    if (prevProps.language !== this.props.language) {
      this.getDataPatient();
    }
  }

  // silent === true: tự cập nhật ngầm, không vòng xoay
  getDataPatient = async (silent) => {
    const { user, language } = this.props;
    const { dateMode, selectedDate } = this.state;
    if (!user) return;

    try {
      if (silent !== true) this.setState({ loading: true });
      const queryDate =
        dateMode === "ALL" ? "ALL" : new Date(selectedDate).getTime();

      const res = await getAllPatientForDoctor({
        doctorId: user.id,
        roleId: user.roleId,
        date: queryDate,
        lang: language || "vi",
      });

      // đã đổi bộ lọc ngày khi đang tải thì bỏ kết quả cũ
      if (this.state.dateMode !== dateMode || this.state.selectedDate !== selectedDate) return;
      if (res && res.errCode === 0) {
        this.setState({
          dataPatient: res.data || [],
          loading: false,
        });
      } else {
        this.setState({ loading: false });
      }
    } catch (e) {
      console.error("Error fetching cashier patients:", e);
      this.setState({ loading: false });
    }
  };

  handleDateModeChange = (mode) => {
    this.setState({ dateMode: mode }, () => {
      this.getDataPatient();
    });
  };

  handleOnChangeDatePicker = (date) => {
    const newDate = date && date[0] ? date[0] : new Date();
    this.setState(
      {
        selectedDate: newDate,
        dateMode: "DATE",
      },
      () => {
        this.getDataPatient();
      }
    );
  };

  handleBtnPayment = (item) => {
    const patientName = `${item.patientData?.firstName || ""} ${
      item.patientData?.lastName || ""
    }`.trim();
    const doctorName = `${
      item.doctorInforData?.doctorData?.firstName || ""
    } ${item.doctorInforData?.doctorData?.lastName || ""}`.trim();
    const specialtyName =
      item.doctorInforData?.specialty?.name || tr("Khám chuyên khoa", "Specialist examination");
    const { examFee, medFee, totalFee } = extractFees(item);

    const data = {
      ...item,
      patientId: item.patientId,
      doctorId: item.doctorId,
      timeType: item.timeType,
      timeString: item.timeTypeDataPatient?.valueVi,
      date: item.date,
      email: item.patientData?.email,
      patientName: patientName,
      patientPhone: item.patientData?.phoneNumber,
      patientAddress: item.patientData?.address,
      patientGender: item.patientData?.genderData?.valueVi,
      doctorName: doctorName,
      specialtyName: specialtyName,
      clinicName:
        item.doctorInforData?.nameClinic || tr("Hệ thống Y tế Life Care", "Life Care Medical System"),
      examinationPrice: examFee,
      medicinePrice: medFee,
      totalPrice: totalFee,
    };

    this.setState({
      isOpenModal: true,
      dataModal: data,
    });
  };

  handleOpenReceipt = (item) => {
    const patientName = `${item.patientData?.firstName || ""} ${
      item.patientData?.lastName || ""
    }`.trim();
    const doctorName = `${
      item.doctorInforData?.doctorData?.firstName || ""
    } ${item.doctorInforData?.doctorData?.lastName || ""}`.trim();
    const specialtyName =
      item.doctorInforData?.specialty?.name || tr("Khám chuyên khoa", "Specialist examination");
    const { examFee, medFee, totalFee } = extractFees(item);

    const data = {
      ...item,
      patientName: patientName,
      patientPhone: item.patientData?.phoneNumber,
      patientAddress: item.patientData?.address,
      patientGender: item.patientData?.genderData?.valueVi,
      doctorName: doctorName,
      specialtyName: specialtyName,
      clinicName:
        item.doctorInforData?.nameClinic || tr("Hệ thống Y tế Life Care", "Life Care Medical System"),
      timeString: item.timeTypeDataPatient?.valueVi,
      examinationPrice: examFee,
      medicinePrice: medFee,
      totalPrice: totalFee,
      paymentMethod: item.invoice?.paymentMethod || "CASH",
      cashier: item.invoice?.cashier || tr("Thu ngân", "Cashier"),
    };

    this.setState({
      isOpenReceiptModal: true,
      dataReceipt: data,
    });
  };

  handleSendPayment = async (dataChild) => {
    const { dataModal } = this.state;
    if (!dataModal) return;

    this.setState({ isShowLoading: true });
    try {
      const examPrice =
        dataChild.examinationPrice !== undefined
          ? Number(dataChild.examinationPrice)
          : Number(dataModal.examinationPrice || 0);
      const medPrice =
        dataChild.medicinePrice !== undefined
          ? Number(dataChild.medicinePrice)
          : Number(dataModal.medicinePrice || 0);
      const totalPrice = Number(
        dataChild.totalPrice || (examPrice + medPrice)
      );

      if (socket) {
        socket.emit("SEND_PAYMENT", {
          doctorId: dataModal.doctorId,
          patientId: dataModal.patientId,
          timeType: dataModal.timeType,
          patientName: dataModal.patientName,
          email: dataChild.email,
          cashier: dataChild.cashier,
          date: dataChild.date,
          language: this.props.language || "vi",
          examinationPrice: examPrice,
          medicinePrice: medPrice,
          totalPrice: totalPrice,
          paymentMethod: dataChild.paymentMethod || "CASH",
          description: dataChild.description,
        });
      }

      // Optimistic state update in table
      this.setState((prevState) => ({
        dataPatient: prevState.dataPatient.map((it) =>
          it.id === dataModal.id
            ? {
                ...it,
                invoice: {
                  ...(it.invoice || {}),
                  status: "PAID",
                  cashier: dataChild.cashier,
                  paidAt: Number(dataChild.date) || Date.now(),
                  total: totalPrice,
                  examinationFee: examPrice,
                  medicineFee: medPrice,
                  paymentMethod: dataChild.paymentMethod,
                  note: dataChild.description || tr("Thanh toán viện phí", "Hospital fee payment"),
                },
              }
            : it
        ),
        isOpenModal: false,
        isShowLoading: false,
        isOpenReceiptModal: true,
        dataReceipt: {
          ...dataModal,
          examinationPrice: examPrice,
          medicinePrice: medPrice,
          totalPrice: totalPrice,
          paymentMethod: dataChild.paymentMethod,
          cashier: dataChild.cashier,
        },
      }));

      toast.success(
        tr("Thu tiền viện phí thành công! Đang hiển thị biên lai...", "Fee collected! Showing the receipt...")
      );
    } catch (error) {
      console.error("Error sending payment:", error);
      toast.error(tr("Đã có lỗi xảy ra khi xử lý hóa đơn!", "Could not process the invoice!"));
      this.setState({ isShowLoading: false });
    }
  };

  render() {
    const {
      dataPatient,
      loading,
      searchKeyword,
      statusFilter,
      dateMode,
      selectedDate,
      isOpenModal,
      dataModal,
      isOpenReceiptModal,
      dataReceipt,
    } = this.state;

    // Filter calculations
    const normalizedKeyword = searchKeyword.trim().toLowerCase();
    const filteredPatients = dataPatient.filter((item) => {
      // 1. Status Filter
      if (statusFilter !== "ALL" && (item.invoice && item.invoice.status) !== statusFilter) {
        return false;
      }

      // 2. Search Keyword
      if (normalizedKeyword) {
        const patientName = `${item.patientData?.firstName || ""} ${
          item.patientData?.lastName || ""
        }`.toLowerCase();
        const phone = (item.patientData?.phoneNumber || "").toLowerCase();
        const address = (item.patientData?.address || "").toLowerCase();
        const doctorName = `${
          item.doctorInforData?.doctorData?.firstName || ""
        } ${item.doctorInforData?.doctorData?.lastName || ""}`.toLowerCase();
        const bookingId = String(item.id || "").toLowerCase();

        return (
          patientName.includes(normalizedKeyword) ||
          phone.includes(normalizedKeyword) ||
          address.includes(normalizedKeyword) ||
          doctorName.includes(normalizedKeyword) ||
          bookingId.includes(normalizedKeyword)
        );
      }

      return true;
    });

    // Metrics
    const totalCount = dataPatient.length;
    const waitingCount = dataPatient.filter((p) => p.invoice?.status === "UNPAID").length;
    const paidCount = dataPatient.filter((p) => p.invoice?.status === "PAID").length;
    const totalRevenue = dataPatient
      .filter((p) => p.invoice?.status === "PAID")
      .reduce((sum, item) => {
        const { totalFee } = extractFees(item);
        return sum + totalFee;
      }, 0);

    return (
      <div className="manage-cashier-container">
        {/* Top Header Card */}
        <div className="cashier-page-header">
          <div className="header-left">
            <div className="header-icon-tile">
              <Calculator size={22} strokeWidth={2} />
            </div>
            <div>
              <h1 className="header-title">{tr("Quản lý Viện phí & Thu ngân", "Hospital fees & cashier")}</h1>
              <p className="header-desc">
                {tr("Theo dõi hồ sơ viện phí, thu tiền tại quầy và đối soát giao dịch thanh toán trực tuyến theo thời gian thực.", "Track fee records, collect payments at the counter and reconcile online transactions in real time.")}
              </p>
            </div>
          </div>

          <div className="header-right">
            <span className="live-pill">
              <span className="live-dot" />
              {tr("Ca trực sẵn sàng", "Shift ready")}
            </span>
          </div>
        </div>

        {/* Dashboard 4 KPI Cards */}
        <div className="cashier-stats-grid">
          <div
            className={`stat-card stat-total ${
              statusFilter === "ALL" ? "card-active" : ""
            }`}
            onClick={() => this.setState({ statusFilter: "ALL" })}
          >
            <div className="stat-icon total">
              <ClipboardList size={22} />
            </div>
            <div className="stat-content">
              <div className="stat-label">{tr("Tổng lượt bệnh nhân", "Total patients")}</div>
              <div className="stat-value">{totalCount} ca</div>
            </div>
          </div>

          <div
            className={`stat-card stat-waiting ${
              statusFilter === "UNPAID" ? "card-active" : ""
            }`}
            onClick={() => this.setState({ statusFilter: "UNPAID" })}
          >
            <div className="stat-icon waiting">
              <Clock size={22} />
            </div>
            <div className="stat-content">
              <div className="stat-label">{tr("Chờ thanh toán", "Awaiting payment")}</div>
              <div className="stat-value text-warning">{waitingCount} ca</div>
            </div>
          </div>

          <div
            className={`stat-card stat-paid ${
              statusFilter === "PAID" ? "card-active" : ""
            }`}
            onClick={() => this.setState({ statusFilter: "PAID" })}
          >
            <div className="stat-icon paid">
              <CheckCircle2 size={22} />
            </div>
            <div className="stat-content">
              <div className="stat-label">{tr("Đã thanh toán", "Paid")}</div>
              <div className="stat-value text-success">{paidCount} ca</div>
            </div>
          </div>

          <div className="stat-card stat-revenue">
            <div className="stat-icon revenue">
              <Banknote size={22} />
            </div>
            <div className="stat-content">
              <div className="stat-label">{tr("Tổng doanh thu thực thu", "Total revenue collected")}</div>
              <div className="stat-value text-primary">
                {totalRevenue.toLocaleString("vi-VN")}{" "}{tr("đ", "VND")}
              </div>
            </div>
          </div>
        </div>

        {/* Filter & Toolbar */}
        <div className="cashier-toolbar">
          <div className="toolbar-left">
            {/* Search Box */}
            <div className="search-input-wrap">
              <Search size={15} className="search-icon" />
              <input
                type="text"
                placeholder={tr("Tìm theo tên bệnh nhân, SĐT, mã booking...", "Search by patient name, phone, booking code...")}
                value={searchKeyword}
                onChange={(e) =>
                  this.setState({ searchKeyword: e.target.value })
                }
                className="search-input"
              />
              {searchKeyword && (
                <button
                  type="button"
                  className="clear-search-btn"
                  onClick={() => this.setState({ searchKeyword: "" })}
                  aria-label={tr("Xóa tìm kiếm", "Clear search")}
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {/* Status Filter Tabs */}
            <div className="status-tabs-wrap">
              <button
                className={`status-tab-btn ${
                  statusFilter === "ALL" ? "active" : ""
                }`}
                onClick={() => this.setState({ statusFilter: "ALL" })}
              >
                {tr("Tất cả (", "All (")}{totalCount})
              </button>
              <button
                className={`status-tab-btn warning ${
                  statusFilter === "UNPAID" ? "active" : ""
                }`}
                onClick={() => this.setState({ statusFilter: "UNPAID" })}
              >
                {tr("Chờ thu (", "Unpaid (")}{waitingCount})
              </button>
              <button
                className={`status-tab-btn success ${
                  statusFilter === "PAID" ? "active" : ""
                }`}
                onClick={() => this.setState({ statusFilter: "PAID" })}
              >
                {tr("Đã thu (", "Paid (")}{paidCount})
              </button>
            </div>
          </div>

          <div className="toolbar-right">
            {/* Date Mode Picker */}
            <div className="date-mode-toggle">
              <button
                className={`mode-btn ${dateMode === "ALL" ? "active" : ""}`}
                onClick={() => this.handleDateModeChange("ALL")}
              >
                {tr("Tất cả ngày", "All dates")}
              </button>
              <button
                className={`mode-btn ${dateMode === "DATE" ? "active" : ""}`}
                onClick={() => this.handleDateModeChange("DATE")}
              >
                {tr("Theo ngày", "By date")}
              </button>
            </div>

            {dateMode === "DATE" && (
              <div className="datepicker-wrap">
                <DatePicker
                  onChange={this.handleOnChangeDatePicker}
                  className="form-control cashier-datepicker"
                  value={selectedDate}
                />
              </div>
            )}

            <button
              type="button"
              className="refresh-btn"
              title={tr("Làm mới dữ liệu", "Refresh data")}
              onClick={this.getDataPatient}
            >
              <RefreshCw size={15} />
            </button>
          </div>
        </div>

        {/* Patients Table Card */}
        <div className="cashier-table-card">
          {loading ? (
            <div className="table-loading-box">
              <ClipLoader color="#0f766e" size={38} />
              <div className="mt-3 text-muted">{tr("Đang tải danh sách viện phí...", "Loading fee list...")}</div>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table cashier-table align-middle">
                <thead>
                  <tr>
                    <th style={{ width: "50px", textAlign: "center" }}>STT</th>
                    <th style={{ width: "110px" }}>{tr("Mã hồ sơ", "Record code")}</th>
                    <th style={{ width: "160px" }}>{tr("Thời gian & Ngày", "Time & date")}</th>
                    <th>{tr("Thông tin bệnh nhân", "Patient")}</th>
                    <th>{tr("Bác sĩ & Chuyên khoa", "Doctor & specialty")}</th>
                    <th style={{ width: "130px", textAlign: "right" }}>{tr("Viện phí", "Fee")}</th>
                    <th style={{ width: "120px", textAlign: "center" }}>{tr("Hình thức", "Method")}</th>
                    <th style={{ width: "140px", textAlign: "center" }}>{tr("Trạng thái", "Status")}</th>
                    <th style={{ width: "150px", textAlign: "center" }}>{tr("Thao tác", "Actions")}</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPatients && filteredPatients.length > 0 ? (
                    filteredPatients.map((item, index) => {
                      const patientName = `${item.patientData?.firstName || ""} ${
                        item.patientData?.lastName || ""
                      }`.trim();
                      const doctorName = `${
                        item.doctorInforData?.doctorData?.firstName || ""
                      } ${
                        item.doctorInforData?.doctorData?.lastName || ""
                      }`.trim();
                      const specialtyName =
                        item.doctorInforData?.specialty?.name || tr("Khám bệnh", "Examination");
                      const { examFee, medFee, totalFee } = extractFees(item);

                      const dateFormatted = item.date
                        ? moment(Number(item.date)).format("DD/MM/YYYY")
                        : moment().format("DD/MM/YYYY");

                      const isPaid = item.invoice?.status === "PAID";
                      const paymentMethod =
                        item.invoice?.paymentMethod === "TRANSFER_QR"
                          ? tr("Quét mã QR", "QR scan")
                          : tr("Tiền mặt", "Cash");

                      return (
                        <tr key={item.id || index} className={isPaid ? "row-paid" : "row-pending"}>
                          <td style={{ textAlign: "center", fontWeight: "600", color: "#64748b" }}>
                            {index + 1}
                          </td>
                          <td>
                            <span className="booking-code-badge">
                              #{item.id}
                            </span>
                          </td>
                          <td>
                            <div className="time-val fw-bold text-dark">
                              {item.timeTypeDataPatient?.[this.props.language === "en" ? "valueEn" : "valueVi"] || tr("Trong ngày", "During the day")}
                            </div>
                            <div className="date-val text-muted small">
                              {dateFormatted}
                            </div>
                          </td>
                          <td>
                            <div className="patient-main-name">
                              {patientName || tr("Bệnh nhân", "Patient")}
                              <span className="gender-tag ms-1">
                                ({item.patientData?.genderData?.[this.props.language === "en" ? "valueEn" : "valueVi"] || tr("Nam", "Male")})
                              </span>
                            </div>
                            <div className="patient-sub-meta">
                              <span className="meta-chip">
                                <Phone size={12} />
                                {item.patientData?.phoneNumber || "---"}
                              </span>
                              {item.patientData?.address && (
                                <span className="meta-chip ms-2">
                                  <MapPin size={12} />
                                  {item.patientData.address}
                                </span>
                              )}
                            </div>
                          </td>
                          <td>
                            <div className="doctor-main-name">
                              <Stethoscope size={13} />
                              <span>{doctorName || tr("Bác sĩ phụ trách", "Attending doctor")}</span>
                            </div>
                            <div className="specialty-val">
                              {specialtyName}
                            </div>
                          </td>
                          <td style={{ textAlign: "right" }}>
                            <div className="fee-main-val">
                              {totalFee.toLocaleString("vi-VN")}{" "}{tr("đ", "VND")}
                            </div>
                            {medFee > 0 ? (
                              <div className="text-muted small" style={{ fontSize: "11px" }}>
                                {tr("(Khám:", "(Exam:")}{" "}{examFee.toLocaleString("vi-VN")}{" "}{tr("+ Thuốc:", "+ Medicine:")}{" "}{medFee.toLocaleString("vi-VN")})
                              </div>
                            ) : (
                              <div className="text-muted small" style={{ fontSize: "11px" }}>
                                {tr("(Phí khám chuyên khoa)", "(Specialist exam fee)")}
                              </div>
                            )}
                          </td>
                          <td style={{ textAlign: "center" }}>
                            {isPaid ? (
                              <span className="payment-method-badge">
                                {item.invoice?.paymentMethod === "TRANSFER_QR" ? (
                                  <QrCode size={13} />
                                ) : (
                                  <Banknote size={13} />
                                )}
                                <span>{paymentMethod}</span>
                              </span>
                            ) : (
                              <span className="text-muted small">{tr("Chưa thu", "Unpaid")}</span>
                            )}
                          </td>
                          <td style={{ textAlign: "center" }}>
                            {isPaid ? (
                              <span className="status-badge paid">
                                <CheckCircle2 size={13} />{" "}{tr("Đã thanh toán", "Paid")}
                              </span>
                            ) : (
                              <span className="status-badge pending">
                                <Clock size={13} />{" "}{tr("Chờ thanh toán", "Awaiting payment")}
                              </span>
                            )}
                          </td>
                          <td style={{ textAlign: "center" }}>
                            {isPaid ? (
                              <button
                                type="button"
                                className="action-btn btn-receipt"
                                title={tr("In biên lai viện phí", "Print fee receipt")}
                                onClick={() => this.handleOpenReceipt(item)}
                              >
                                <Printer size={14} />{" "}{tr("In biên lai", "Print receipt")}
                              </button>
                            ) : (
                              <button
                                type="button"
                                className="action-btn btn-pay"
                                title={tr("Thu viện phí ngay", "Collect the fee now")}
                                onClick={() => this.handleBtnPayment(item)}
                              >
                                <CreditCard size={14} />{" "}{tr("Thu tiền ngay", "Collect now")}
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan="9" className="text-center py-5">
                        <div className="empty-cashier-box">
                          <div className="empty-icon-wrap">
                            <Inbox size={28} strokeWidth={1.7} />
                          </div>
                          <div className="fw-bold fs-6 text-dark">
                            {tr("Không có hồ sơ nào phù hợp với bộ lọc", "No record matches the filter")}
                          </div>
                          <div className="small text-muted mt-1">
                            {tr("Vui lòng thử tìm từ khóa khác hoặc chuyển sang chế độ \"Tất cả ngày\"", "Try another keyword or switch to \"All dates\"")}
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Payment Modal */}
        {isOpenModal && (
          <PaymentModal
            isOpenModal={isOpenModal}
            dataModal={dataModal}
            closePaymentModal={() =>
              this.setState({ isOpenModal: false, dataModal: null })
            }
            handleSendPayment={this.handleSendPayment}
          />
        )}

        {/* Receipt Modal */}
        {isOpenReceiptModal && (
          <ReceiptModal
            isOpen={isOpenReceiptModal}
            onClose={() =>
              this.setState({
                isOpenReceiptModal: false,
                dataReceipt: null,
              })
            }
            dataReceipt={dataReceipt}
          />
        )}
      </div>
    );
  }
}

const mapStateToProps = (state) => {
  return {
    language: state.app.language,
    user: state.user.userInfo,
  };
};

export default connect(mapStateToProps)(ManagePaymentPatient);
