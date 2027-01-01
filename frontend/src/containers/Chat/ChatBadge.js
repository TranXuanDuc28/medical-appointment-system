import React from "react";
import useChatUnread from "../../hooks/useChatUnread";
import "./ChatBadge.scss";

/** Huy hiệu số tin nhắn chưa đọc cạnh mục Chat / Quản lý tin nhắn. */
export default function ChatBadge({ userId }) {
  const total = useChatUnread(userId);
  if (!total) return null;
  return <span className="chat-unread-badge">{total > 99 ? "99+" : total}</span>;
}
