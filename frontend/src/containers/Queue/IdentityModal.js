import React, { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { X } from "lucide-react";
import queueApi from "../../services/queueServices";
import IdentityFields from "../../components/identity/IdentityFields";
import { tr } from "../../utils/tr";

/** Lễ tân xem và bổ sung CCCD / BHYT của một hồ sơ bệnh nhân. */
export default function IdentityModal({ patientId, onClose, onSaved }) {
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    queueApi.patientIdentity(patientId).then((res) => {
      if (!alive) return;
      if (res.ok) setData(res.data);
      else { toast.error(res.message); onClose(); }
    });
    return () => { alive = false; };
  }, [patientId]); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    const res = await queueApi.updatePatientIdentity(patientId, data);
    setBusy(false);
    if (!res.ok) { toast.error(res.message); return; }
    toast.success(tr("Đã lưu giấy tờ", "Documents saved"));
    if (onSaved) onSaved();
    onClose();
  };

  return (
    <div className="rc-modal-backdrop" onClick={onClose}>
      <form className="rc-modal" onClick={(e) => e.stopPropagation()} onSubmit={submit}>
        <div className="rc-modal-head">
          <h4>{tr("Giấy tờ khám bệnh", "Medical documents")}{data ? ` – ${data.fullName}` : ""}</h4>
          <button type="button" className="rc-modal-close" onClick={onClose} aria-label={tr("Đóng", "Close")}>
            <X size={20} />
          </button>
        </div>
        <div className="rc-modal-body">
          {data ? <IdentityFields value={data} onChange={setData} facility /> : tr("Đang tải…", "Loading…")}
        </div>
        <div className="rc-modal-foot">
          <button type="button" className="rc-btn ghost" onClick={onClose}>{tr("Đóng", "Close")}</button>
          <button type="submit" className="rc-btn primary" disabled={!data || busy}>{tr("Lưu", "Save")}</button>
        </div>
      </form>
    </div>
  );
}
