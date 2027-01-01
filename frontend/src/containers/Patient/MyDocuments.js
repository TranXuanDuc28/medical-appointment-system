import React, { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { Redirect } from "react-router-dom";
import { toast } from "react-toastify";
import HomeHeader from "../HomePage/HomeHeader";
import HomeFooter from "../HomePage/HomeFooter";
import queueApi from "../../services/queueServices";
import IdentityFields from "../../components/identity/IdentityFields";
import { tr } from "../../utils/tr";
import "./MyDocuments.scss";

/** Bệnh nhân khai trước CCCD / BHYT để quầy tiếp đón đối chiếu nhanh. */
export default function MyDocuments() {
  const patient = useSelector((s) => s.patient.patientInfo);
  const loggedIn = useSelector((s) => s.patient.isLoggedInPatient);
  useSelector((s) => s.app.language); // vẽ lại khi đổi ngôn ngữ
  // Đợi đọc xong phiên đã lưu rồi mới kết luận là chưa đăng nhập
  const rehydrated = useSelector((s) => !s._persist || s._persist.rehydrated);
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!patient) return;
    queueApi.myIdentity().then((res) => (res.ok ? setData(res.data) : toast.error(res.message)));
  }, [patient]);

  if (rehydrated && (!loggedIn || !patient)) return <Redirect to="/home" />;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    const res = await queueApi.updateMyIdentity(data);
    setBusy(false);
    if (!res.ok) { toast.error(res.message); return; }
    setData(res.data);
    toast.success(tr("Đã lưu giấy tờ", "Documents saved"));
  };

  return (
    <>
      <HomeHeader isShowBanner={false} />
      <main className="my-documents">
        <h1>{tr("Giấy tờ khám bệnh", "Medical documents")}</h1>
        <p>{tr("Khai trước để làm thủ tục tại quầy nhanh hơn. Khi đến khám vẫn mang theo bản gốc.",
          "Fill in ahead to speed up check-in. Please still bring the originals.")}</p>
        <form onSubmit={submit}>
          {data ? <IdentityFields value={data} onChange={setData} facility /> : tr("Đang tải…", "Loading…")}
          {data && data.insuranceState === "EXPIRED" && (
            <div className="expired">{tr("Thẻ BHYT đã hết hạn, vui lòng cập nhật thẻ mới.", "Your insurance card has expired, please update it.")}</div>
          )}
          <button type="submit" disabled={!data || busy}>{tr("Lưu thông tin", "Save")}</button>
        </form>
      </main>
      <HomeFooter />
    </>
  );
}
