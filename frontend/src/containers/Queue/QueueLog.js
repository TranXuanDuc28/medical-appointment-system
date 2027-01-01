import React, { useCallback, useEffect, useState } from "react";
import moment from "moment";
import queueApi from "../../services/queueServices";
import { errorText } from "./queueUtils";
import { actionText, actorText, isFlagged, noteText } from "./queueLogText";
import "./QueueLog.scss";

const today = () => moment().format("YYYY-MM-DD");

export default function QueueLog({ lang }) {
  const en = lang === "en";
  const [date, setDate] = useState(today());
  const [search, setSearch] = useState("");
  const [onlyFlagged, setOnlyFlagged] = useState(false);
  const [events, setEvents] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const res = await queueApi.eventLog(date);
    if (res.ok) {
      setEvents(res.data.events);
      setError("");
    } else {
      setError(errorText(res));
    }
  }, [date]);

  useEffect(() => {
    load();
    const t = setInterval(load, 15000);
    return () => clearInterval(t);
  }, [load]);

  const q = search.trim().toLowerCase();
  const rows = (events || []).filter(
    (e) => (!onlyFlagged || isFlagged(e)) && (!q || `${e.displayNo} ${e.room || ""} ${actorText(e, lang)}`.toLowerCase().includes(q))
  );

  return (
    <div className="qlog">
      <div className="qlog-bar">
        <input type="date" className="form-control" value={date} max={today()} onChange={(e) => setDate(e.target.value)} />
        <input
          type="search"
          className="form-control qlog-search"
          placeholder={en ? "Ticket, room or staff name" : "Tìm số vé, phòng, người thao tác"}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <label>
          <input type="checkbox" checked={onlyFlagged} onChange={(e) => setOnlyFlagged(e.target.checked)} />{" "}
          {en ? "Only items to review" : "Chỉ việc cần chú ý"}
        </label>
      </div>
      {error && <div className="co-error">{error}</div>}
      {events && rows.length === 0 && <div className="co-empty">{en ? "No entries." : "Không có dòng nhật ký nào."}</div>}
      {rows.length > 0 && (
        <table className="qlog-table">
          <thead>
            <tr>
              <th>{en ? "Time" : "Giờ"}</th>
              <th>{en ? "Ticket" : "Số"}</th>
              <th>{en ? "Action" : "Việc"}</th>
              <th>{en ? "By" : "Ai làm"}</th>
              <th>{en ? "Note" : "Ghi chú"}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((e) => (
              <tr key={e.id} className={isFlagged(e) ? "is-flagged" : ""}>
                <td>{moment(e.at).format("HH:mm")}</td>
                <td><b>{e.displayNo}</b></td>
                <td>{actionText(e, lang)}</td>
                <td>{actorText(e, lang)}</td>
                <td>{noteText(e, lang)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
