import React, { Component } from "react";
import { connect } from "react-redux";
import { Modal } from "react-bootstrap";
import moment from "moment";
import { toast } from "react-toastify";
import { createPayOSPaymentLink } from "../../../services/userServices";
import { getSocket } from "../../../socket";
import "./PaymentModal.scss";
import { tr } from "../../../utils/tr";

const socket = getSocket();

class PaymentModal extends Component {
  constructor(props) {
    super(props);
    this.state = {
      activeTab: "CASH", // 'CASH' | 'QR'
      email: "",
      cashier: "",
      date: new Date().getTime(),
      examinationPrice: 300000,
      medicinePrice: 0,
      totalPrice: 300000,
      cashGiven: 300000,
      description: "",

      // PayOS VietQR
      isGeneratingQR: false,
      qrData: null,
      isQRPaid: false,
    };
  }

  componentDidMount() {
    this.initModalData();

    if (socket && !socket.hasPaymentModalListener) {
      socket.on("PAYMENT_CONFIRMED", (data) => {
        const { dataModal } = this.props;
        if (
          dataModal &&
          String(data.bookingId) === String(dataModal.id || dataModal.bookingId)
        ) {
          this.setState({ isQRPaid: true });
          toast.success(
            tr(`Xác nhận thanh toán QR thành công cho mã BOOKING${data.bookingId}!`, `QR payment confirmed for BOOKING${data.bookingId}!`)
          );
        }
      });
      socket.hasPaymentModalListener = true;
    }
  }

  componentDidUpdate(prevProps) {
    if (prevProps.dataModal !== this.props.dataModal) {
      this.initModalData();
    }
  }

  initModalData = () => {
    const { dataModal, user } = this.props;
    if (!dataModal) return;

    const patientEmail =
      dataModal.email || dataModal.patientData?.email || "";
    const patientName =
      dataModal.patientName ||
      `${dataModal.patientData?.firstName || ""} ${
        dataModal.patientData?.lastName || ""
      }`.trim() ||
      tr("Bệnh nhân", "Patient");

    const examinationPrice = Number(dataModal.examinationPrice) || 0;
    const medicinePrice = Number(dataModal.medicinePrice) || 0;
    const defaultPrice = Number(
      dataModal.totalPrice ||
        (examinationPrice + medicinePrice) ||
        dataModal.doctorInforData?.priceTypeData?.valueVi ||
        300000
    );

    const cashierName = user
      ? `${user.firstName || ""} ${user.lastName || ""}`.trim()
      : tr("Thu ngân ca trực", "Cashier on duty");

    this.setState({
      activeTab: "CASH",
      email: patientEmail,
      cashier: cashierName,
      date: new Date().getTime(),
      examinationPrice: examinationPrice,
      medicinePrice: medicinePrice,
      totalPrice: defaultPrice,
      cashGiven: defaultPrice,
      description: `Thanh toán viện phí - Mã BK#${dataModal.id || "0000"} (${patientName})`,
      isGeneratingQR: false,
      qrData: null,
      isQRPaid: false,
    });
  };

  handleGeneratePayOSQR = async () => {
    const { dataModal } = this.props;
    const { totalPrice } = this.state;
    if (!dataModal) return;

    try {
      this.setState({ isGeneratingQR: true });
      const bookingId = dataModal.id || dataModal.bookingId;
      const res = await createPayOSPaymentLink({
        bookingId: bookingId,
        amount: Number(totalPrice) || 300000,
        description: `BOOKING${bookingId}`.slice(0, 25),
      });

      if (res && res.errCode === 0 && res.data) {
        this.setState({
          qrData: res.data,
          isGeneratingQR: false,
        });
        toast.info(tr("Đã tạo mã QR PayOS! Vui lòng hướng dẫn bệnh nhân quét mã.", "PayOS QR code created. Ask the patient to scan it."));
      } else {
        this.setState({ isGeneratingQR: false });
        toast.error(res?.errMessage || tr("Không thể tạo mã QR PayOS lúc này!", "Cannot create the PayOS QR code right now!"));
      }
    } catch (e) {
      console.error("PayOS QR generation error:", e);
      this.setState({ isGeneratingQR: false });
      toast.error(tr("Có lỗi xảy ra khi tạo mã QR PayOS!", "Error while creating the PayOS QR code!"));
    }
  };

  handleSetCashGiven = (amount) => {
    this.setState({ cashGiven: amount });
  };

  handleConfirmCashPayment = () => {
    const { totalPrice, cashGiven, cashier, description, email, date, examinationPrice, medicinePrice } =
      this.state;

    if (Number(cashGiven) < Number(totalPrice)) {
      toast.warn(
        tr("Số tiền khách đưa chưa đủ để thanh toán viện phí! Vui lòng kiểm tra lại.", "The cash received is not enough to pay the fee. Please check again.")
      );
      return;
    }

    this.props.handleSendPayment({
      email: email,
      cashier: cashier,
      date: date,
      examinationPrice: Number(examinationPrice || 0),
      medicinePrice: Number(medicinePrice || 0),
      totalPrice: Number(totalPrice),
      paymentMethod: "CASH",
      description: description,
    });
  };

  handleConfirmQRPaymentManual = () => {
    const { totalPrice, cashier, description, email, date, examinationPrice, medicinePrice } = this.state;
    this.props.handleSendPayment({
      email: email,
      cashier: cashier,
      date: date,
      examinationPrice: Number(examinationPrice || 0),
      medicinePrice: Number(medicinePrice || 0),
      totalPrice: Number(totalPrice),
      paymentMethod: "TRANSFER_QR",
      description: description || tr("Thanh toán quét mã QR PayOS", "PayOS QR payment"),
    });
  };

  render() {
    const { isOpenModal, closePaymentModal, dataModal } = this.props;
    if (!isOpenModal || !dataModal) return null;

    const {
      activeTab,
      examinationPrice,
      medicinePrice,
      totalPrice,
      cashGiven,
      description,
      cashier,
      isGeneratingQR,
      qrData,
      isQRPaid,
    } = this.state;

    const patientName =
      dataModal.patientName ||
      `${dataModal.patientData?.firstName || ""} ${
        dataModal.patientData?.lastName || ""
      }`.trim() ||
      tr("Bệnh nhân", "Patient");

    const patientPhone =
      dataModal.patientPhone ||
      dataModal.patientData?.phoneNumber ||
      tr("Chưa cập nhật", "Not updated");
    const doctorName =
      dataModal.doctorName ||
      `${dataModal.doctorInforData?.doctorData?.firstName || ""} ${
        dataModal.doctorInforData?.doctorData?.lastName || ""
      }`.trim() ||
      tr("Bác sĩ chuyên khoa", "Specialist doctor");

    const specialtyName =
      dataModal.specialtyName ||
      dataModal.doctorInforData?.specialty?.name ||
      tr("Khám chuyên khoa", "Specialist examination");

    const bookingId = dataModal.id || dataModal.bookingId || "BK-0000";
    const changeDue = Math.max(0, Number(cashGiven) - Number(totalPrice));
    const isUnderpaid = Number(cashGiven) < Number(totalPrice);

    return (
      <Modal
        show={isOpenModal}
        onHide={closePaymentModal}
        size="lg"
        centered
        className="payment-modal-container"
      >
        <div className="payment-modal-header">
          <div className="title">
            <i className="fa fa-credit-card me-2"></i>
            <span>{tr("Thu viện phí & Xác nhận thanh toán", "Collect fee & confirm payment")}</span>
          </div>
          <button className="close-btn" onClick={closePaymentModal}>
            <i className="fa fa-times"></i>
          </button>
        </div>

        <div className="payment-modal-body">
          {/* Patient & Booking Summary Card */}
          <div className="patient-summary-card">
            <div className="summary-left">
              <div className="patient-name">
                <i className="fa fa-user-circle me-1"></i> {patientName}
                <span className="booking-tag">#BK{bookingId}</span>
              </div>
              <div className="patient-meta">
                <span>
                  <i className="fa fa-phone me-1"></i> {patientPhone}
                </span>
                <span>
                  <i className="fa fa-user-md me-1"></i> {doctorName}
                </span>
                <span>
                  <i className="fa fa-stethoscope me-1"></i> {specialtyName}
                </span>
              </div>
            </div>
            <div className="summary-right">
              <div className="fee-breakdown-box">
                <div className="fee-breakdown-row">
                  <span className="fee-lbl">{tr("Phí khám:", "Exam fee:")}</span>
                  <span className="fee-val">
                    {Number(examinationPrice || 0).toLocaleString("vi-VN")}{" "}{tr("đ", "VND")}
                  </span>
                </div>
                {medicinePrice > 0 && (
                  <div className="fee-breakdown-row">
                    <span className="fee-lbl">{tr("Tiền thuốc:", "Medicine:")}</span>
                    <span className="fee-val">
                      {Number(medicinePrice).toLocaleString("vi-VN")}{" "}{tr("đ", "VND")}
                    </span>
                  </div>
                )}
                <div className="fee-breakdown-row total-row">
                  <span className="fee-lbl">{tr("Tổng viện phí:", "Total fee:")}</span>
                  <span className="fee-val total-amount">
                    {Number(totalPrice).toLocaleString("vi-VN")}{" "}{tr("đ", "VND")}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Payment Method Tabs */}
          <div className="payment-method-tabs">
            <button
              className={`method-tab-btn ${activeTab === "CASH" ? "active" : ""}`}
              onClick={() => this.setState({ activeTab: "CASH" })}
            >
              <i className="fas fa-money-bill-wave me-2"></i>
              <span>{tr("1. Tiền mặt tại quầy", "1. Cash at the counter")}</span>
            </button>
            <button
              className={`method-tab-btn ${activeTab === "QR" ? "active" : ""}`}
              onClick={() => {
                this.setState({ activeTab: "QR" });
                if (!qrData && !isGeneratingQR) {
                  this.handleGeneratePayOSQR();
                }
              }}
            >
              <i className="fa fa-qrcode me-2"></i>
              <span>{tr("2. Quét mã QR (PayOS / VietQR)", "2. Scan QR (PayOS / VietQR)")}</span>
            </button>
          </div>

          {/* TAB 1: TIỀN MẶT */}
          {activeTab === "CASH" && (
            <div className="cash-payment-form">
              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label fw-bold small text-muted">
                    {tr("Số tiền viện phí cần thu (VNĐ)", "Amount to collect (VND)")}
                  </label>
                  <div className="input-group">
                    <input
                      type="number"
                      className="form-control fw-bold text-primary"
                      value={totalPrice}
                      onChange={(e) =>
                        this.setState({
                          totalPrice: Number(e.target.value) || 0,
                        })
                      }
                    />
                    <span className="input-group-text">{tr("đ", "VND")}</span>
                  </div>
                </div>

                <div className="col-md-6">
                  <label className="form-label fw-bold small text-muted">
                    {tr("Số tiền khách đưa (VNĐ)", "Cash received (VND)")}
                  </label>
                  <div className="input-group">
                    <input
                      type="number"
                      className="form-control fw-bold"
                      value={cashGiven}
                      onChange={(e) =>
                        this.setState({
                          cashGiven: Number(e.target.value) || 0,
                        })
                      }
                    />
                    <span className="input-group-text">{tr("đ", "VND")}</span>
                  </div>
                </div>
              </div>

              {/* Quick Cash Chips */}
              <div className="quick-cash-row">
                <span className="quick-cash-label">{tr("Gợi ý nhanh:", "Quick amounts:")}</span>
                <button
                  type="button"
                  className="chip-btn"
                  onClick={() => this.handleSetCashGiven(totalPrice)}
                >
                  {tr("Đúng", "Exact")}{" "}{totalPrice.toLocaleString("vi-VN")}{" "}{tr("đ", "VND")}
                </button>
                <button
                  type="button"
                  className="chip-btn"
                  onClick={() => this.handleSetCashGiven(500000)}
                >
                  {tr("500.000 đ", "500,000 VND")}
                </button>
                <button
                  type="button"
                  className="chip-btn"
                  onClick={() => this.handleSetCashGiven(1000000)}
                >
                  {tr("1.000.000 đ", "1,000,000 VND")}
                </button>
                <button
                  type="button"
                  className="chip-btn"
                  onClick={() => this.handleSetCashGiven(2000000)}
                >
                  {tr("2.000.000 đ", "2,000,000 VND")}
                </button>
              </div>

              {/* Change Calculation Box */}
              <div
                className={`change-calc-box ${
                  isUnderpaid ? "underpaid" : "paid-ok"
                }`}
              >
                {isUnderpaid ? (
                  <div className="calc-alert text-danger">
                    <i className="fa fa-exclamation-triangle me-2"></i>
                    {tr("Khách còn thiếu:", "Still short:")}{" "}
                    <strong>
                      {(totalPrice - cashGiven).toLocaleString("vi-VN")}{" "}{tr("đ", "VND")}
                    </strong>
                  </div>
                ) : (
                  <div className="calc-alert text-success">
                    <i className="fa fa-check-circle me-2"></i>
                    {tr("Tiền thừa thối lại cho bệnh nhân:", "Change to give the patient:")}{" "}
                    <strong className="change-highlight">
                      {changeDue.toLocaleString("vi-VN")}{" "}{tr("đ", "VND")}
                    </strong>
                  </div>
                )}
              </div>

              <div className="row g-3 mt-2">
                <div className="col-md-6">
                  <label className="form-label small fw-bold text-muted">
                    {tr("Người thu tiền (Thu ngân)", "Collected by (Cashier)")}
                  </label>
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    value={cashier}
                    onChange={(e) => this.setState({ cashier: e.target.value })}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label small fw-bold text-muted">
                    {tr("Nội dung thu", "Payment note")}
                  </label>
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    value={description}
                    onChange={(e) =>
                      this.setState({ description: e.target.value })
                    }
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: QUÉT MÃ QR (PAYOS / VIETQR) */}
          {activeTab === "QR" && (
            <div className="qr-payment-container">
              {isQRPaid ? (
                <div className="qr-success-box">
                  <div className="success-icon">
                    <i className="fa fa-check-circle"></i>
                  </div>
                  <h4 className="success-title">{tr("Thanh toán thành công!", "Payment successful!")}</h4>
                  <p className="success-sub">
                    {tr("Hệ thống đã nhận được giao dịch chuyển khoản cho hồ sơ khám", "The system has received the bank transfer for record")}{" "}
                    <strong>#BK{bookingId}</strong>.
                  </p>
                  <button
                    className="btn btn-success mt-2"
                    onClick={closePaymentModal}
                  >
                    {tr("Hoàn tất & Đóng", "Done & close")}
                  </button>
                </div>
              ) : isGeneratingQR ? (
                <div className="qr-loading-box">
                  <i className="fa fa-spinner fa-spin fa-2x text-primary mb-3"></i>
                  <div>{tr("Đang khởi tạo mã QR PayOS theo thời gian thực...", "Creating the PayOS QR code in real time...")}</div>
                </div>
              ) : qrData ? (
                <div className="qr-display-grid">
                  <div className="qr-image-wrapper">
                    <img
                      src={`https://img.vietqr.io/image/${qrData.bin}-${
                        qrData.accountNumber
                      }-compact2.png?amount=${totalPrice}&addInfo=${encodeURIComponent(
                        qrData.description
                      )}&accountName=${encodeURIComponent(
                        qrData.accountName || "TRAN XUAN DUC"
                      )}`}
                      alt="PayOS VietQR"
                      className="vietqr-img"
                    />
                    <div className="qr-scan-badge">
                      <i className="fa fa-camera me-1"></i>{" "}{tr("Quét bằng mọi App Ngân hàng", "Scan with any banking app")}
                    </div>
                  </div>

                  <div className="qr-details">
                    <h5 className="qr-detail-title">
                      {tr("Thông tin chuyển khoản PayOS", "PayOS transfer details")}
                    </h5>
                    <div className="qr-detail-row">
                      <span className="lbl">{tr("Số tài khoản:", "Account number:")}</span>
                      <span className="val fw-bold text-primary">
                        {qrData.accountNumber}
                      </span>
                    </div>
                    <div className="qr-detail-row">
                      <span className="lbl">{tr("Chủ tài khoản:", "Account holder:")}</span>
                      <span className="val fw-bold">{qrData.accountName}</span>
                    </div>
                    <div className="qr-detail-row">
                      <span className="lbl">{tr("Số tiền:", "Amount:")}</span>
                      <span className="val fw-bold text-danger fs-6">
                        {Number(totalPrice).toLocaleString("vi-VN")}{" "}{tr("đ", "VND")}
                      </span>
                    </div>
                    <div className="qr-detail-row">
                      <span className="lbl">{tr("Nội dung CK:", "Transfer note:")}</span>
                      <span className="val badge bg-light text-dark border">
                        {qrData.description}
                      </span>
                    </div>

                    <div className="waiting-pulse">
                      <div className="pulse-dot"></div>
                      <span>
                        {tr("Hệ thống đang tự động lắng nghe giao dịch chuyển khoản...", "Listening for the transfer automatically...")}
                      </span>
                    </div>

                    <div className="manual-confirm-box mt-3">
                      <div className="small text-muted mb-2">
                        {tr("Nếu bệnh nhân đã chuyển khoản thành công nhưng mạng chậm:", "If the patient has transferred but the network is slow:")}
                      </div>
                      <button
                        type="button"
                        className="btn btn-outline-primary btn-sm"
                        onClick={this.handleConfirmQRPaymentManual}
                      >
                        <i className="fa fa-check me-1"></i>{" "}{tr("Xác nhận thủ công đã nhận tiền QR", "Confirm QR money received manually")}
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center p-4">
                  <p className="text-muted mb-3">
                    {tr("Bấm nút bên dưới để tạo mã QR thanh toán PayOS cho ca khám này:", "Press the button below to create a PayOS payment QR for this visit:")}
                  </p>
                  <button
                    className="btn btn-primary"
                    onClick={this.handleGeneratePayOSQR}
                  >
                    <i className="fa fa-qrcode me-2"></i>{" "}{tr("Tạo mã QR PayOS", "Create PayOS QR")}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="payment-modal-footer">
          {activeTab === "CASH" ? (
            <button
              className="btn-confirm-pay"
              disabled={isUnderpaid}
              onClick={this.handleConfirmCashPayment}
            >
              <i className="fa fa-check-circle me-2"></i>
              {tr("Xác nhận đã thu tiền mặt", "Confirm cash collected")}
            </button>
          ) : (
            <button
              className="btn-confirm-pay"
              style={{ backgroundColor: "#0284c7", borderColor: "#0284c7" }}
              onClick={this.handleConfirmQRPaymentManual}
            >
              <i className="fa fa-qrcode me-2"></i>
              {tr("Xác nhận đã nhận chuyển khoản QR", "Confirm QR transfer received")}
            </button>
          )}
          <button className="btn-cancel-modal" onClick={closePaymentModal}>
            {tr("Đóng", "Close")}
          </button>
        </div>
      </Modal>
    );
  }
}

const mapStateToProps = (state) => {
  return {
    language: state.app.language,
    user: state.user.userInfo,
  };
};

export default connect(mapStateToProps)(PaymentModal);
