import React, { useEffect, useRef, useState } from "react";
import { connect } from "react-redux";
import { AlertTriangle, HelpCircle, Info } from "lucide-react";
import { closeDialog, subscribe } from "./dialog";
import { LANGUAGE } from "../../utils/constant";
import "./DialogHost.scss";

export const DialogView = ({ dialog, language }) => {
  const mainRef = useRef(null);
  const backRef = useRef(null);
  const en = language === LANGUAGE.EN;

  useEffect(() => {
    if (!dialog) return undefined;
    // Việc khó hoàn tác thì đặt con trỏ vào nút quay lại, tránh bấm Enter nhầm
    const target = dialog.danger && dialog.kind === "confirm" ? backRef.current : mainRef.current;
    if (target) target.focus();
    const onKey = (e) => {
      if (e.key === "Escape") closeDialog(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [dialog]);

  if (!dialog) return null;
  const isConfirm = dialog.kind === "confirm";
  const Icon = dialog.danger ? AlertTriangle : isConfirm ? HelpCircle : Info;
  const title = dialog.title || (isConfirm ? (en ? "Please confirm" : "Vui lòng xác nhận") : en ? "Notice" : "Thông báo");

  return (
    <div className="app-dialog-overlay" onMouseDown={(e) => e.target === e.currentTarget && closeDialog(false)}>
      <div className={`app-dialog ${dialog.danger ? "is-danger" : ""}`} role="alertdialog" aria-modal="true" aria-labelledby="app-dialog-title">
        <div className="app-dialog-icon">
          <Icon size={26} />
        </div>
        <h2 id="app-dialog-title">{title}</h2>
        <p>{dialog.message}</p>
        <div className="app-dialog-actions">
          {isConfirm && (
            <button type="button" ref={backRef} className="app-dialog-btn is-back" onClick={() => closeDialog(false)}>
              {dialog.cancelText || (en ? "Go back" : "Quay lại")}
            </button>
          )}
          <button type="button" ref={mainRef} className="app-dialog-btn is-main" onClick={() => closeDialog(true)}>
            {dialog.confirmText || (isConfirm ? (en ? "Confirm" : "Đồng ý") : en ? "Got it" : "Đã hiểu")}
          </button>
        </div>
      </div>
    </div>
  );
};

const DialogHost = ({ language }) => {
  const [dialog, setDialog] = useState(null);
  useEffect(() => subscribe(setDialog), []);
  return <DialogView dialog={dialog} language={language} />;
};

export default connect((state) => ({ language: state.app.language }))(DialogHost);
