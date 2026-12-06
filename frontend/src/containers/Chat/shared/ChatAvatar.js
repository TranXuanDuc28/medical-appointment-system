import React, { useEffect, useState } from "react";
import { getDisplayName, getInitials, getSafeImageSrc } from "./chatUtils";

/**
 * Avatar dùng chung có fallback sang chữ cái đầu khi thiếu ảnh hoặc ảnh lỗi,
 * kèm chấm xanh trạng thái Online.
 */
export default function ChatAvatar({
  user,
  size = "md", // "sm" | "md" | "lg"
  isOnline = false,
}) {
  const src = getSafeImageSrc(user?.image);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [src]);

  const cls =
    size === "lg"
      ? "cw-avatar is-lg"
      : size === "sm"
      ? "cw-avatar is-sm"
      : "cw-avatar";

  return (
    <div className="cw-avatar-wrap">
      <div className={cls}>
        {src && !imgFailed ? (
          <img
            src={src}
            alt={getDisplayName(user)}
            onError={() => setImgFailed(true)}
          />
        ) : (
          <span>{getInitials(user)}</span>
        )}
      </div>
      {isOnline && <span className="cw-online-dot" />}
    </div>
  );
}
