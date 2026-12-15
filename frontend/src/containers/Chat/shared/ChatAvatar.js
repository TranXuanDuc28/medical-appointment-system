import React, { useEffect, useState } from "react";
import { getDisplayName, getInitials, getSafeImageSrc } from "./chatUtils";

const AVATAR_TONE_CLASSES = [
  "tone-teal",
  "tone-sky",
  "tone-indigo",
  "tone-emerald",
];

/**
 * Avatar dùng chung có fallback sang chữ cái đầu khi thiếu ảnh hoặc ảnh lỗi,
 * kèm chấm xanh trạng thái Online và sắc độ pastel y tế đa dạng theo từng người.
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

  const toneIdx =
    Math.abs(Number(user?.id) || getDisplayName(user).length) %
    AVATAR_TONE_CLASSES.length;
  const toneCls = AVATAR_TONE_CLASSES[toneIdx];

  const sizeCls =
    size === "lg" ? "is-lg" : size === "sm" ? "is-sm" : "";
  const cls = `cw-avatar ${toneCls} ${sizeCls}`.trim();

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
