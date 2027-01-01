import React, { useEffect, useState } from "react";
import { durationText, formatHm } from "../Queue/queueUtils";

/** Nhắc bệnh nhân khi đã đến lượt mà chưa được gọi, hoặc đã chờ quá lâu. Tự cập nhật theo thời gian. */
export default function WaitReminder({ ticket, isVi }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);
  if (ticket.status !== "WAITING" || !ticket.dueAt) return null;
  const due = new Date(ticket.dueAt).getTime();
  const waited = Math.floor((now - due) / 60000);
  const myTurn = ticket.aheadCount === 0 && waited >= 10;
  const late = waited >= 30;
  if (!myTurn && !late) return null;
  const floor = ticket.room && ticket.room.floor;
  const desk = (isVi ? "quầy tiếp đón" : "the reception desk") + (floor || floor === 0 ? (isVi ? ` tại Tầng ${floor}` : ` on floor ${floor}`) : "");
  const next = myTurn ? (isVi ? "Bạn là người được gọi tiếp theo. " : "You are next in line. ") : "";
  // luôn nêu mốc cụ thể: "chờ lâu" thì bệnh nhân không biết là bao lâu
  const action = late
    ? isVi ? `Bạn đã chờ ${durationText(waited)}, vui lòng báo ${desk} để được hỗ trợ.` : `You have waited ${durationText(waited, false)}, please tell ${desk}.`
    : isVi ? `Nếu đến ${formatHm(new Date(due + 30 * 60000))} bạn vẫn chưa được gọi, vui lòng báo ${desk}.` : `If you have not been called by ${formatHm(new Date(due + 30 * 60000))}, please tell ${desk}.`;
  return (
    <div className="mq-wait-remind" role="status">
      {next}
      {action}
    </div>
  );
}
