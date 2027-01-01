import React, { Component } from "react";
import { connect } from "react-redux";
import { Link } from "react-router-dom";
import { Modal } from "react-bootstrap";
import _ from "lodash";
import Select from "react-select";
import CreatableSelect from "react-select/creatable";
import { toast } from "react-toastify";
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  ExternalLink,
  FileText,
  Info,
  Loader2,
  MessageSquare,
  Pill,
  Search,
  Send,
  Sparkles,
  Stethoscope,
  Target,
  Trash2,
  User,
  X,
  Zap,
} from "lucide-react";
import { getAllMedicines, getIcd10Codes } from "../../../services/userServices";
import {
  computeExactAge,
  getManagePatientCopy,
  toDateInputValue,
} from "./managePatientI18n";
import { dosagePresets, dosageTarget } from "./dosagePresets";
import "./RemedyModal.scss";
import DraftNotice from "../../../components/draft/DraftNotice";
import { FormDraft, pickFields } from "../../../utils/formDraft";

const removeVietnameseTones = (str) => {
  if (!str) return "";
  return String(str)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();
};

/** Danh mục ICD-10 từ máy chủ, gom theo nhóm cho ô chọn chẩn đoán. */
const groupCodes = (rows) => {
  const groups = new Map();
  rows.forEach((c) => {
    if (!groups.has(c.groupName)) groups.set(c.groupName, []);
    groups.get(c.groupName).push({ value: c.code, label: `${c.code} - ${c.name}` });
  });
  return [...groups].map(([label, options]) => ({ label, options }));
};


const DiagnosisSelect = ({ value, onChange, options, t }) => {
  const customStyles = {
    control: (provided, state) => ({
      ...provided,
      minHeight: "38px",
      borderRadius: "8px",
      borderColor: state.isFocused ? "#0284c7" : "#cbd5e1",
      boxShadow: state.isFocused ? "0 0 0 3px rgba(2, 132, 199, 0.14)" : null,
      fontSize: "13.5px",
    }),
    menu: (provided) => ({
      ...provided,
      zIndex: 9999,
      borderRadius: "10px",
      overflow: "hidden",
    }),
    option: (provided, state) => ({
      ...provided,
      fontSize: "13px",
      backgroundColor: state.isSelected
        ? "#0284c7"
        : state.isFocused
        ? "#f0f9ff"
        : "#ffffff",
      color: state.isSelected ? "#ffffff" : "#1e293b",
    }),
    groupHeading: (provided) => ({
      ...provided,
      fontSize: "11.5px",
      fontWeight: 700,
      color: "#475569",
      backgroundColor: "#f8fafc",
      padding: "6px 12px",
    }),
  };

  const formatGroupLabel = (data) => (
    <div className="d-flex justify-content-between align-items-center">
      <span>{data.label}</span>
      <span className="rm-group-count">{data.options.length}</span>
    </div>
  );

  return (
    <CreatableSelect
      value={value}
      onChange={onChange}
      options={options}
      isClearable
      isSearchable
      styles={customStyles}
      formatGroupLabel={formatGroupLabel}
      placeholder={t.phDiagnosis}
      formatCreateLabel={(inputValue) => `${t.createDiagnosisPrefix}: "${inputValue}"`}
      noOptionsMessage={() => t.noDiagnosisOption}
      filterOption={(option, searchText) => {
        if (!searchText) return true;
        const normSearch = removeVietnameseTones(searchText);
        const normLabel = removeVietnameseTones(option.label || "");
        const normValue = removeVietnameseTones(option.value || "");
        return normLabel.includes(normSearch) || normValue.includes(normSearch);
      }}
      className="diagnosis-select"
    />
  );
};

const PatientInfoSection = ({
  patientInfo,
  onChange,
  onChangeEmail,
  showExtra,
  onToggleExtra,
  emailRequired,
  t,
}) => (
  <div className="rm-card">
    <div className="rm-card-head">
      <div className="rm-card-title">
        <span className="rm-card-icon">
          <User size={16} />
        </span>
        <span>{t.secPatient}</span>
      </div>
      <button
        type="button"
        className="rm-collapse-btn"
        onClick={onToggleExtra}
      >
        {showExtra ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
        <span>{showExtra ? t.collapseExtraInfo : t.expandExtraInfo}</span>
      </button>
    </div>

    <div className="row g-2 mb-2">
      <div className="col-md-3">
        <label className="form-label">{t.lblFullName} *</label>
        <input
          type="text"
          className="form-control"
          value={patientInfo.fullName}
          onChange={(e) => onChange("fullName", e.target.value)}
          placeholder={t.phFullName}
        />
      </div>
      <div className="col-md-2">
        <label className="form-label">{t.lblDob}</label>
        <input
          type="date"
          className="form-control"
          value={patientInfo.birthDate}
          onChange={(e) => onChange("birthDate", e.target.value)}
        />
      </div>
      <div className="col-md-2">
        <label className="form-label">{t.lblAge}</label>
        <input
          type="number"
          className="form-control"
          value={patientInfo.age}
          onChange={(e) => onChange("age", e.target.value)}
          // Đã có ngày sinh thì tuổi do hệ thống tính, không gõ đè để tránh lệch trên đơn thuốc
          readOnly={Boolean(patientInfo.birthDate)}
          min="0"
          max="130"
          placeholder={t.phAge}
        />
      </div>
      <div className="col-md-2">
        <label className="form-label">{t.lblGender}</label>
        <select
          className="form-select form-control"
          value={patientInfo.gender}
          onChange={(e) => onChange("gender", e.target.value)}
        >
          <option value="Nam">{t.genderMale}</option>
          <option value="Nữ">{t.genderFemale}</option>
          <option value="Khác">{t.genderOther}</option>
        </select>
      </div>
      <div className="col-md-3">
        <label className="form-label">{t.lblPhone}</label>
        <input
          type="text"
          className="form-control"
          value={patientInfo.phone}
          onChange={(e) => onChange("phone", e.target.value)}
          placeholder={t.phPhone}
        />
      </div>
    </div>

    <div className="row g-2">
      <div className="col-md-4">
        <label className="form-label">{t.lblEmail}{emailRequired ? " *" : ""}</label>
        <input
          type="email"
          className="form-control"
          value={patientInfo.email}
          onChange={onChangeEmail}
          placeholder={t.phEmail}
          required={emailRequired}
        />
      </div>
      <div className="col-md-5">
        <label className="form-label">{t.lblAddress}</label>
        <input
          type="text"
          className="form-control"
          value={patientInfo.address}
          onChange={(e) => onChange("address", e.target.value)}
          placeholder={t.phAddress}
        />
      </div>
      <div className="col-md-3">
        <label className="form-label">{t.lblCity}</label>
        <input
          type="text"
          className="form-control"
          value={patientInfo.city}
          onChange={(e) => onChange("city", e.target.value)}
          placeholder={t.phCity}
        />
      </div>
    </div>

    {showExtra && (
      <div className="row g-2 mt-2 pt-2 border-top">
        <div className="col-md-2">
          <label className="form-label">{t.lblWeight}</label>
          <input
            type="number"
            className="form-control"
            value={patientInfo.weight}
            onChange={(e) => onChange("weight", e.target.value)}
            placeholder="60"
            step="0.5"
          />
        </div>
        <div className="col-md-2">
          <label className="form-label">{t.lblHeight}</label>
          <input
            type="number"
            className="form-control"
            value={patientInfo.height}
            onChange={(e) => onChange("height", e.target.value)}
            placeholder="170"
          />
        </div>
        <div className="col-md-3">
          <label className="form-label">{t.lblOccupation}</label>
          <input
            type="text"
            className="form-control"
            value={patientInfo.occupation}
            onChange={(e) => onChange("occupation", e.target.value)}
            placeholder={t.phOccupation}
          />
        </div>
        <div className="col-md-5">
          <label className="form-label">{t.lblNote}</label>
          <input
            type="text"
            className="form-control"
            value={patientInfo.note}
            onChange={(e) => onChange("note", e.target.value)}
            placeholder={t.phNote}
          />
        </div>
      </div>
    )}
  </div>
);

const ExaminationSection = ({ examInfo, onChange, allergyWarning, codes, t }) => (
  <div className="rm-card">
    <div className="rm-card-head">
      <div className="rm-card-title">
        <span className="rm-card-icon is-teal">
          <Stethoscope size={16} />
        </span>
        <span>{t.secExam}</span>
      </div>
    </div>

    <div className="row g-3 mb-2">
      <div className="col-md-6">
        <label className="form-label">{t.lblClinicalExam}</label>
        <textarea
          className="form-control"
          rows="2"
          value={examInfo.clinicalExam}
          onChange={(e) => onChange("clinicalExam", e.target.value)}
          placeholder={t.phClinicalExam}
        />
      </div>
      <div className="col-md-6">
        <label className="form-label">{t.lblDetailExam}</label>
        <textarea
          className="form-control"
          rows="2"
          value={examInfo.detailExam}
          onChange={(e) => onChange("detailExam", e.target.value)}
          placeholder={t.phDetailExam}
        />
      </div>
    </div>

    <div className="row g-3 mb-2">
      <div className="col-md-7">
        <label className="form-label rm-label-icon">
          <Target size={14} className="text-primary" />
          <span>{t.lblDiagnosis} *</span>
        </label>
        <DiagnosisSelect
          options={codes}
          value={
            examInfo.diagnosis
              ? { value: examInfo.diagnosis, label: examInfo.diagnosis }
              : null
          }
          onChange={(opt) => onChange("diagnosis", opt ? opt.label || opt.value : "")}
          t={t}
        />
      </div>
      <div className="col-md-5">
        <label className="form-label rm-label-icon">
          <AlertTriangle size={14} className="text-warning" />
          <span>{t.lblAllergy}</span>
        </label>
        <input
          className="form-control"
          value={examInfo.allergy}
          onChange={(e) => onChange("allergy", e.target.value)}
          placeholder={t.phAllergy}
        />
      </div>
    </div>

    {allergyWarning && (
      <div className="rm-allergy-banner">
        <AlertTriangle size={18} />
        <div>
          <strong>{t.allergyWarnTitle}:</strong> {allergyWarning}
        </div>
      </div>
    )}

    <div className="row g-3 mt-1">
      <div className="col-md-6">
        <label className="form-label rm-label-icon">
          <MessageSquare size={14} className="text-primary" />
          <span>{t.lblAdvice}</span>
        </label>
        <textarea
          className="form-control"
          rows="2"
          value={examInfo.advice}
          onChange={(e) => onChange("advice", e.target.value)}
          placeholder={t.phAdvice}
        />
      </div>
      <div className="col-md-6">
        <label className="form-label rm-label-icon">
          <ClipboardList size={14} className="text-primary" />
          <span>{t.lblConclusion}</span>
        </label>
        <textarea
          className="form-control"
          rows="2"
          value={examInfo.conclusion}
          onChange={(e) => onChange("conclusion", e.target.value)}
          placeholder={t.phConclusion}
        />
      </div>
    </div>
  </div>
);

const PrescriptionTable = ({
  prescription,
  onPrescriptionChange,
  onQuantityBlur,
  onRemoveMedicine,
  onQuickDosageApply,
  activeIndex,
  onSelectRow,
  examinationPrice = 300000,
  medicinePrice = 0,
  totalPrice = 300000,
  t,
}) => (
  <div className="rm-card rm-prescription-card">
    <div className="rm-card-head">
      <div className="rm-card-title">
        <span className="rm-card-icon">
          <Pill size={16} />
        </span>
        <span>{t.secPrescription}</span>
      </div>
      <small className="text-muted">{t.prescriptionOptionalHint}</small>
    </div>

    {prescription && prescription.length > 0 && (() => {
      const target = dosageTarget(prescription, activeIndex);
      const med = prescription[target];
      const presets = dosagePresets(med);
      return (
        <div className="rm-dosage-chips mb-3">
          <span className="rm-dosage-lbl">
            <Zap size={13} />
            <span>{med ? t.quickDosageFor(med.name) : t.quickDosagePickRow}</span>
          </span>
          {presets.map((item) => (
            <button
              type="button"
              key={item}
              className="rm-dosage-chip"
              onClick={() => onQuickDosageApply(item)}
              title={t.quickDosageTitle}
            >
              + {item}
            </button>
          ))}
          {med && !presets.length && <small className="text-muted">{t.quickDosageNone}</small>}
        </div>
      );
    })()}

    <div className="table-responsive">
      <table className="table table-bordered table-hover align-middle mb-0 rm-med-table">
        <thead>
          <tr>
            <th style={{ width: "44px", textAlign: "center" }}>{t.medColIndex}</th>
            <th style={{ minWidth: "210px" }}>{t.medColName}</th>
            <th style={{ width: "76px", textAlign: "center" }}>{t.medColUnit}</th>
            <th style={{ width: "86px", textAlign: "center" }}>{t.medColQty}</th>
            <th style={{ minWidth: "330px" }}>{t.medColDosage}</th>
            <th style={{ width: "230px" }}>{t.medColNote}</th>
            <th style={{ width: "105px", textAlign: "right" }}>{t.medColPrice}</th>
            <th style={{ width: "115px", textAlign: "right" }}>{t.medColTotal}</th>
            <th style={{ width: "52px", textAlign: "center" }}>{t.medColRemove}</th>
          </tr>
        </thead>
        <tbody>
          {prescription && prescription.length > 0 ? (
            prescription.map((med, idx) => (
              <tr key={med.value || `${med.name}-${idx}`}>
                <td className="text-center fw-semibold text-muted">{idx + 1}</td>
                <td>
                  <div className="rm-med-name">{med.name}</div>
                  <div className="rm-med-desc">
                    {med.description
                      ? med.description
                      : `${t.unitPrefix}: ${med.unit || t.defaultUnit}`}
                  </div>
                </td>
                <td className="text-center">
                  <span className="rm-unit-pill">{med.unit || t.defaultUnit}</span>
                </td>
                <td>
                  <input
                    type="number"
                    min={1}
                    className="form-control form-control-sm text-center fw-bold"
                    value={med.quantity}
                    onChange={(e) =>
                      onPrescriptionChange(idx, "quantity", e.target.value)
                    }
                    onBlur={() => onQuantityBlur(idx)}
                  />
                </td>
                <td>
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    value={med.dosage}
                    onFocus={() => onSelectRow(idx)}
                    onChange={(e) =>
                      onPrescriptionChange(idx, "dosage", e.target.value)
                    }
                    placeholder={
                      dosagePresets(med)[0] ? `${t.phExample} ${dosagePresets(med)[0]}` : t.phDosageFree
                    }
                    spellCheck={false}
                  />
                </td>
                <td>
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    value={med.note}
                    onChange={(e) =>
                      onPrescriptionChange(idx, "note", e.target.value)
                    }
                    placeholder={t.phMedNote}
                    spellCheck={false}
                  />
                </td>
                <td className="text-end">
                  {Number(med.price || 0).toLocaleString("vi-VN")} đ
                </td>
                <td className="text-end fw-bold text-primary">
                  {Number(med.total || 0).toLocaleString("vi-VN")} đ
                </td>
                <td className="text-center">
                  <button
                    type="button"
                    className="rm-btn-del"
                    onClick={() => onRemoveMedicine(idx)}
                    title={t.medColRemove}
                  >
                    <Trash2 size={14} />
                  </button>
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={9} className="text-center text-muted py-4">
                <Pill size={28} className="mb-2 opacity-50" />
                <div className="fst-italic" style={{ fontSize: "13px" }}>
                  {t.emptyPrescription}
                </div>
              </td>
            </tr>
          )}
        </tbody>
        <tfoot>
          <tr className="rm-fee-row">
            <td colSpan={7} className="text-end fw-semibold">
              1. {t.feeExam}:
            </td>
            <td colSpan={2} className="text-end fw-bold text-primary">
              {Number(examinationPrice).toLocaleString("vi-VN")} đ
            </td>
          </tr>
          <tr className="rm-fee-row">
            <td colSpan={7} className="text-end fw-semibold">
              2. {t.feeMedicine}:
            </td>
            <td colSpan={2} className="text-end fw-bold text-primary">
              {Number(medicinePrice).toLocaleString("vi-VN")} đ
            </td>
          </tr>
          <tr className="rm-total-row">
            <td colSpan={7} className="text-end fw-bold">
              {t.feeTotal}:
            </td>
            <td colSpan={2} className="text-end fw-bold rm-total-val">
              {Number(totalPrice).toLocaleString("vi-VN")} đ
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  </div>
);

const DRAFT_FIELDS = ["patientInfo", "examInfo", "prescription", "sendEmail"];

class RemedyModal extends Component {
  constructor(props) {
    super(props);
    this.draft = new FormDraft("exam");
    this.state = {
      patientInfo: {
        fullName: "",
        birthDate: "",
        age: "",
        gender: "Nam",
        address: "",
        city: "",
        phone: "",
        email: "",
        weight: "",
        height: "",
        occupation: "",
        note: "",
      },
      examInfo: {
        clinicalExam: "",
        detailExam: "",
        diagnosis: "",
        advice: "",
        allergy: "",
        conclusion: "",
      },
      medicines: [],
      codes: [],
      selectedMedicine: null,
      prescription: [],
      activeMedIndex: null, // dòng thuốc đang chọn, nơi nhận gợi ý liều
      examinationPrice: 300000,
      medicinePrice: 0,
      totalPrice: 300000,
      isLoading: false,
      showExtraInfo: false,
      sendEmail: false,
    };
  }

  async componentDidMount() {
    this.initModalData();
    getIcd10Codes()
      .then((res) => { if (res && res.errCode === 0) this.setState({ codes: groupCodes(res.data) }); })
      .catch(() => {}); // không tải được thì vẫn gõ chẩn đoán tay được
    await this.loadAllMedicines();
  }

  openDraft = () => {
    const restored = this.draft.start(this.props.dataModal.visit?.id, pickFields(this.state, DRAFT_FIELDS));
    this.setState({ ...(restored ? restored.data : {}), draftAt: restored ? restored.at : null }, this.calculateTotalPrice);
  };

  discardDraft = () => this.setState({ ...this.draft.discard(), draftAt: null }, this.calculateTotalPrice);

  componentDidUpdate(prevProps) {
    this.draft.keep(pickFields(this.state, DRAFT_FIELDS));
    if (
      prevProps.dataModal !== this.props.dataModal ||
      (!prevProps.isOpenModal && this.props.isOpenModal)
    ) {
      this.initModalData();
    }
  }

  initModalData = () => {
    const { dataModal } = this.props;
    if (!dataModal || _.isEmpty(dataModal)) return;
    this.draft.stop();

    const patientName =
      dataModal.patientName ||
      dataModal.patientProfile?.fullName ||
      `${dataModal.patientData?.firstName || ""} ${
        dataModal.patientData?.lastName || ""
      }`.trim() ||
      "";
    const patientPhone =
      dataModal.patientPhone ||
      dataModal.patientProfile?.phoneNumber ||
      dataModal.patientData?.phoneNumber ||
      "";
    const patientAddress =
      dataModal.patientAddress ||
      dataModal.patientProfile?.address ||
      dataModal.patientData?.address ||
      "";
    const patientGender =
      dataModal.patientGender ||
      dataModal.patientData?.genderData?.valueVi ||
      "Nam";
    const patientEmail =
      dataModal.email || dataModal.patientData?.email || "";

    const rawDob =
      dataModal.patientDob ||
      dataModal.patientProfile?.dateOfBirth ||
      dataModal.patientData?.dateOfBirth ||
      "";
    const birthDate = toDateInputValue(rawDob);
    const computedAge = computeExactAge(birthDate);

    const examPrice = Number(dataModal.examinationPrice || 300000);
    const enc = dataModal.encounter || null;

    const prefilledPrescription =
      enc && Array.isArray(enc.items) && enc.items.length > 0
        ? enc.items.map((it, idx) => {
            const qty = Math.max(1, Number(it.quantity) || 1);
            const price = Number(it.unitPrice) || 0;
            return {
              value: it.medicineId || `existing-${idx}`,
              label: it.name,
              name: it.name,
              description: "",
              price,
              unit: "viên",
              quantity: qty,
              dosage: it.dosage || "",
              note: it.note || "",
              total: qty * price,
            };
          })
        : [];

    const medPrice = prefilledPrescription.reduce(
      (sum, m) => sum + (Number(m.total) || 0),
      0
    );

    this.setState({
      patientInfo: {
        fullName: patientName,
        birthDate,
        age: computedAge !== null ? String(computedAge) : "",
        gender: patientGender,
        address: patientAddress,
        city: "",
        phone: patientPhone,
        email: patientEmail,
        weight: "",
        height: "",
        occupation: "",
        note: dataModal.patientProfile?.insuranceNumber || "",
      },
      // Không điền sẵn kết quả khám: chỉ hiện lại những gì đã được ghi cho lượt khám này
      examInfo: {
        clinicalExam: enc?.clinicalExam || "",
        detailExam: enc?.detailExam || "",
        diagnosis: enc?.diagnosis || "",
        advice: enc?.advice || "",
        allergy: enc?.allergy || dataModal.patientProfile?.allergies || "",
        conclusion: enc?.conclusion || "",
      },
      sendEmail: Boolean(patientEmail),
      prescription: prefilledPrescription,
      selectedMedicine: null,
      examinationPrice: examPrice,
      medicinePrice: medPrice,
      totalPrice: examPrice + medPrice,
      showExtraInfo: false,
    }, this.openDraft);
  };

  loadAllMedicines = async () => {
    try {
      this.setState({ isLoading: true });
      const response = await getAllMedicines();
      if (response?.data && response.errCode === 0) {
        const uniqueMedicines = [];
        const seenNames = new Set();

        response.data.forEach((item) => {
          const key = (item.name || "").trim().toLowerCase();
          if (!seenNames.has(key)) {
            seenNames.add(key);
            uniqueMedicines.push(item);
          }
        });

        const medicineOptions = uniqueMedicines.map((item) => ({
          value: item.id,
          label: `${item.name} (${item.unit || "viên"}) - ${Number(
            item.price || 0
          ).toLocaleString("vi-VN")} đ${
            item.description ? ` - ${item.description}` : ""
          }`,
          name: item.name,
          description: item.description || "",
          price: item.price || 0,
          unit: item.unit || "viên",
        }));
        this.setState({ medicines: medicineOptions });
      }
    } catch (error) {
      console.error("Error loading medicines:", error);
    } finally {
      this.setState({ isLoading: false });
    }
  };

  handlePatientInfoChange = (field, value) => {
    const newPatientInfo = {
      ...this.state.patientInfo,
      [field]: value,
    };

    if (field === "birthDate") {
      const exactAge = computeExactAge(value);
      newPatientInfo.age = exactAge !== null ? String(exactAge) : "";
    }

    this.setState({ patientInfo: newPatientInfo });
  };

  handleExamInfoChange = (field, value) => {
    this.setState({
      examInfo: {
        ...this.state.examInfo,
        [field]: value,
      },
    });
  };

  handleEmailChange = (event) => {
    this.setState({
      patientInfo: {
        ...this.state.patientInfo,
        email: event.target.value,
      },
    });
  };

  handleMedicineSelect = (selectedOption) => {
    if (!selectedOption) return;
    const t = getManagePatientCopy(this.props.language);

    const medicineExists = this.state.prescription.some(
      (item) =>
        item.value === selectedOption.value ||
        (item.name || "").trim().toLowerCase() ===
          (selectedOption.name || "").trim().toLowerCase()
    );

    if (medicineExists) {
      toast.warn(t.toastMedExists(selectedOption.name));
      return;
    }

    const newMedicine = {
      ...selectedOption,
      quantity: 1,
      dosage: "",
      note: "",
      total: Number(selectedOption.price || 0),
    };

    this.setState(
      {
        prescription: [...this.state.prescription, newMedicine],
        selectedMedicine: null,
      },
      this.calculateTotalPrice
    );
  };

  handlePrescriptionChange = (index, field, value) => {
    const updatedPrescription = [...this.state.prescription];
    if (!updatedPrescription[index]) return;

    if (field === "quantity") {
      if (value === "") {
        updatedPrescription[index].quantity = "";
        updatedPrescription[index].total = 0;
      } else {
        const q = Math.max(1, parseInt(value, 10) || 1);
        updatedPrescription[index].quantity = q;
        updatedPrescription[index].total =
          q * Number(updatedPrescription[index].price || 0);
      }
    } else {
      updatedPrescription[index][field] = value;
    }

    this.setState(
      { prescription: updatedPrescription },
      this.calculateTotalPrice
    );
  };

  handleQuantityBlur = (index) => {
    const updatedPrescription = [...this.state.prescription];
    if (!updatedPrescription[index]) return;

    const currentQty = parseInt(updatedPrescription[index].quantity, 10);
    const validQty = Number.isNaN(currentQty) || currentQty < 1 ? 1 : currentQty;
    updatedPrescription[index].quantity = validQty;
    updatedPrescription[index].total =
      validQty * Number(updatedPrescription[index].price || 0);

    this.setState(
      { prescription: updatedPrescription },
      this.calculateTotalPrice
    );
  };

  handleRemoveMedicine = (index) => {
    const updatedPrescription = [...this.state.prescription];
    updatedPrescription.splice(index, 1);

    this.setState(
      { prescription: updatedPrescription, activeMedIndex: null },
      this.calculateTotalPrice
    );
  };

  handleQuickDosageApply = (dosageText) => {
    const t = getManagePatientCopy(this.props.language);
    const { prescription, activeMedIndex } = this.state;
    const targetIndex = dosageTarget(prescription, activeMedIndex);
    if (targetIndex === -1) {
      toast.info(t.quickDosagePickRow);
      return;
    }
    const updated = [...prescription];
    updated[targetIndex] = { ...updated[targetIndex], dosage: dosageText };
    this.setState({ prescription: updated });
    toast.success(t.toastAppliedDosage(updated[targetIndex].name));
  };

  calculateTotalPrice = () => {
    const medicinePrice = this.state.prescription.reduce(
      (sum, med) => sum + (Number(med.total) || 0),
      0
    );
    const examinationPrice = Number(
      this.state.examinationPrice || this.props.dataModal?.examinationPrice || 300000
    );
    const totalPrice = examinationPrice + medicinePrice;
    this.setState({
      medicinePrice,
      examinationPrice,
      totalPrice,
    });
  };

  checkAllergyWarning = (t) => {
    const { examInfo, prescription } = this.state;
    const allergyText = (examInfo.allergy || "").toLowerCase().trim();
    if (!allergyText || allergyText === "không" || allergyText === "khong" || allergyText === "none") {
      return null;
    }

    const matchedMedicines = [];
    prescription.forEach((med) => {
      const medName = (med.name || "").toLowerCase();
      const words = allergyText.split(/[,;\s]+/).filter((w) => w.length > 3);
      for (const word of words) {
        if (medName.includes(word)) {
          matchedMedicines.push(med.name);
          break;
        }
      }
    });

    if (matchedMedicines.length > 0) {
      return t.allergyWarnMsg(matchedMedicines.join(", "), examInfo.allergy);
    }
    return null;
  };

  handleSendRemedy = async () => {
    const t = getManagePatientCopy(this.props.language);
    const {
      patientInfo,
      examInfo,
      prescription,
      medicinePrice,
      examinationPrice,
      totalPrice,
    } = this.state;

    if (!patientInfo.fullName || patientInfo.fullName.trim() === "") {
      toast.error(t.valNameRequired);
      return;
    }

    const { sendEmail } = this.state;
    if (sendEmail && (!patientInfo.email || patientInfo.email.trim() === "")) {
      toast.error(t.valEmailRequired);
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (sendEmail && !emailRegex.test(patientInfo.email.trim())) {
      toast.error(t.valEmailInvalid);
      return;
    }

    if (!examInfo.diagnosis || examInfo.diagnosis.trim() === "") {
      toast.error(t.valDiagnosisRequired);
      return;
    }

    if (prescription.length > 0) {
      const missingDosageMed = prescription.find(
        (m) => !m.dosage || String(m.dosage).trim() === ""
      );
      if (missingDosageMed) {
        toast.warn(t.valDosageRequired(missingDosageMed.name));
        return;
      }
    }

    const saved = await this.props.sendRemedy({
      sendEmail,
      patientInfo: {
        ...patientInfo,
        fullName: patientInfo.fullName.trim(),
        email: (patientInfo.email || "").trim(),
      },
      examInfo: {
        ...examInfo,
        diagnosis: examInfo.diagnosis.trim(),
      },
      prescription: prescription.map((m) => ({
        ...m,
        quantity: Math.max(1, Number(m.quantity) || 1),
        total: Math.max(1, Number(m.quantity) || 1) * Number(m.price || 0),
      })),
      medicinePrice: Number(medicinePrice) || 0,
      examinationPrice: Number(examinationPrice) || 300000,
      totalPrice:
        Number(totalPrice) || Number(examinationPrice) + Number(medicinePrice),
    });
    if (saved) this.draft.clear();
  };

  render() {
    const {
      isOpenModal,
      closeRemedyModal,
      isProcessing,
      dataModal,
      onOpenSummary,
      language,
    } = this.props;
    const {
      patientInfo,
      examInfo,
      medicines,
      selectedMedicine,
      prescription,
      examinationPrice,
      medicinePrice,
      totalPrice,
      isLoading,
      showExtraInfo,
    } = this.state;

    const t = getManagePatientCopy(language);
    const allergyWarning = this.checkAllergyWarning(t);

    const visitStatus = dataModal?.visit?.status || null;
    const isEditing = visitStatus === "COMPLETED" || dataModal?.status === "FULFILLED";
    const isNotReady = visitStatus !== "IN_PROGRESS" && !isEditing;

    return (
      <Modal
        show={isOpenModal}
        onHide={closeRemedyModal}
        backdrop="static"
        dialogClassName="rm-modal-dialog"
        className="rm-modal"
        size="xl"
        centered
      >
        <div className="rm-content">
          {/* Header */}
          <div className="rm-header">
            <div className="rm-header-left">
              <div className="rm-header-icon">
                <FileText size={20} />
              </div>
              <div>
                <h5 className="rm-title">
                  {isEditing ? t.remedyEditTitle : t.remedyTitle}
                </h5>
                <p className="rm-subtitle">{t.remedySubtitle}</p>
              </div>
            </div>
            <div className="rm-header-right">
              {onOpenSummary && (
                <button
                  type="button"
                  className="rm-ai-btn"
                  onClick={onOpenSummary}
                >
                  <Sparkles size={15} />
                  <span>{t.remedyAiSummaryBtn}</span>
                </button>
              )}
              <button
                type="button"
                className="rm-close-btn"
                onClick={closeRemedyModal}
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* Body */}
          <div className="rm-body">
            <DraftNotice at={this.state.draftAt} onDiscard={this.discardDraft} en={language === "en"} />
            {isNotReady && (
              <div className="rm-banner is-warn">
                <AlertTriangle size={18} />
                <div className="rm-banner-text">
                  <strong>{t.remedyNotReadyTitle}:</strong>{" "}
                  {visitStatus ? t.remedyNotReadyWaiting : t.remedyNotReadyNotCheckedIn}
                </div>
                <Link
                  to="/doctor/queue"
                  className="rm-banner-link"
                  onClick={closeRemedyModal}
                >
                  <span>{t.remedyOpenQueue}</span>
                  <ExternalLink size={14} />
                </Link>
              </div>
            )}

            {isEditing && (
              <div className="rm-banner is-info">
                <Info size={18} />
                <div className="rm-banner-text">{t.remedyEditingBanner}</div>
              </div>
            )}

            {isLoading ? (
              <div className="rm-loading">
                <Loader2 size={28} className="rm-spin text-primary" />
                <span>{t.remedyLoading}</span>
              </div>
            ) : (
              <>
                <PatientInfoSection
                  patientInfo={patientInfo}
                  onChange={this.handlePatientInfoChange}
                  onChangeEmail={this.handleEmailChange}
                  showExtra={showExtraInfo}
                  emailRequired={this.state.sendEmail}
                  onToggleExtra={() =>
                    this.setState((prev) => ({ showExtraInfo: !prev.showExtraInfo }))
                  }
                  t={t}
                />

                <ExaminationSection
                  examInfo={examInfo}
                  onChange={this.handleExamInfoChange}
                  allergyWarning={allergyWarning}
                  codes={this.state.codes}
                  t={t}
                />

                <div className="rm-card">
                  <div className="rm-card-head">
                    <div className="rm-card-title">
                      <span className="rm-card-icon">
                        <Search size={16} />
                      </span>
                      <span>{t.secSearchMed}</span>
                    </div>
                  </div>
                  <Select
                    value={selectedMedicine}
                    onChange={this.handleMedicineSelect}
                    options={medicines}
                    placeholder={t.phSearchMed}
                    isClearable
                    isSearchable
                    noOptionsMessage={() => t.noMedOption}
                    loadingMessage={() => t.loadingMed}
                    filterOption={(option, searchText) => {
                      if (!searchText) return true;
                      const normSearch = removeVietnameseTones(searchText);
                      const normLabel = removeVietnameseTones(option.label || "");
                      return normLabel.includes(normSearch);
                    }}
                    className="medicine-select"
                  />
                </div>

                <PrescriptionTable
                  prescription={prescription}
                  onPrescriptionChange={this.handlePrescriptionChange}
                  onQuantityBlur={this.handleQuantityBlur}
                  onRemoveMedicine={this.handleRemoveMedicine}
                  onQuickDosageApply={this.handleQuickDosageApply}
                  activeIndex={this.state.activeMedIndex}
                  onSelectRow={(index) => this.setState({ activeMedIndex: index })}
                  examinationPrice={examinationPrice}
                  medicinePrice={medicinePrice}
                  totalPrice={totalPrice}
                  t={t}
                />
              </>
            )}
          </div>

          {/* Footer */}
          <div className="rm-footer">
            <label className="rm-send-email">
              <input type="checkbox" checked={this.state.sendEmail} onChange={(e) => this.setState({ sendEmail: e.target.checked })} />
              <span>{t.lblSendEmail}</span>
            </label>
            <button
              type="button"
              className="rm-btn-cancel"
              onClick={closeRemedyModal}
              disabled={isProcessing}
            >
              <X size={15} />
              <span>{t.btnCancel}</span>
            </button>
            <button
              type="button"
              className="rm-btn-submit"
              onClick={this.handleSendRemedy}
              disabled={isLoading || isProcessing || isNotReady}
            >
              {isProcessing ? (
                <>
                  <Loader2 size={16} className="rm-spin" />
                  <span>{t.btnSendingRemedy}</span>
                </>
              ) : (
                <>
                  {this.state.sendEmail ? <Send size={15} /> : <FileText size={15} />}
                  <span>{isEditing ? t.btnUpdateRemedy : t.btnFinishExam}</span>
                </>
              )}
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

export default connect(mapStateToProps)(RemedyModal);
