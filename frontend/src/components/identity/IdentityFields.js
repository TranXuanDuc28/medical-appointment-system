import React from "react";
import { tr } from "../../utils/tr";
import "./IdentityFields.scss";

/** Bốn ô giấy tờ dùng chung: đăng ký tại quầy, cửa sổ sửa của lễ tân và trang của bệnh nhân. */
export default function IdentityFields({ value, onChange, facility = false }) {
  const field = (key, label, props) => (
    <label className={props.wide ? "wide" : ""}>
      <span>{label}</span>
      <input
        className="form-control"
        value={value[key] || ""}
        onChange={(e) => onChange({ ...value, [key]: e.target.value })}
        type={props.type || "text"}
        inputMode={props.inputMode}
        maxLength={props.maxLength}
        placeholder={props.placeholder}
        autoComplete="off"
      />
    </label>
  );
  return (
    <div className="identity-fields">
      {field("citizenId", tr("Số CCCD", "Citizen ID"), { inputMode: "numeric", maxLength: 14, placeholder: tr("12 chữ số", "12 digits") })}
      {field("insuranceNumber", tr("Số thẻ BHYT", "Health insurance no."), { maxLength: 20, placeholder: tr("2 chữ + 13 số, hoặc 10 số", "2 letters + 13 digits, or 10 digits") })}
      {field("insuranceExpiry", tr("Thẻ BHYT có giá trị đến", "Insurance valid until"), { type: "date" })}
      {facility && field("insuranceFacility", tr("Nơi đăng ký khám ban đầu", "Registered primary clinic"), { maxLength: 150 })}
      {field("address", tr("Địa chỉ", "Address"), { maxLength: 255, wide: true })}
    </div>
  );
}
