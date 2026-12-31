import React, { useEffect, useRef, useState } from "react";
import EmojiPicker from "emoji-picker-react";
import { FileText, Loader2, Paperclip, Send, Smile, X, Zap } from "lucide-react";

export default function ChatComposer({
  onSend,
  attachment = "",
  onClearAttachment,
  isUploading = false,
  quickReplies = [],
  placeholder,
  disabled = false,
  compact = false,
  inputId = "cw-file-input",
  t,
}) {
  const [draft, setDraft] = useState("");
  const [pendingFiles, setPendingFiles] = useState([]);
  const [showEmoji, setShowEmoji] = useState(false);
  const [showQuickReplies, setShowQuickReplies] = useState(false);

  // Phiếu triệu chứng do trợ lý AI chuyển sang: đính kèm tin nhắn, bệnh nhân tự viết câu hỏi
  const [showAttachment, setShowAttachment] = useState(false);
  const fileInputRef = useRef(null);
  const textRef = useRef(null);

  // Ô nhập tự cao theo nội dung (giới hạn bởi max-height trong CSS)
  useEffect(() => {
    const el = textRef.current;
    if (!el) return;
    el.style.height = "auto";
    if (el.scrollHeight) el.style.height = `${el.scrollHeight + 2}px`;
  }, [draft]);

  // Enter gửi, Shift+Enter xuống dòng; không gửi khi bộ gõ đang ghép chữ
  const handleKeyDown = (e) => {
    if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
    e.preventDefault();
    if (!disabled && !isUploading) handleSubmit(e);
  };

  const handleFileChange = (e) => {
    const picked = Array.from(e.target.files || []);
    if (picked.length > 0) {
      setPendingFiles((prev) => [...prev, ...picked]);
    }
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed && (attachment || pendingFiles.length === 0)) return;
    // Bác sĩ đọc câu hỏi trước, phiếu nằm bên dưới
    const content = attachment ? `${trimmed}\n\n${t.attachmentHeading}\n${attachment}` : trimmed;

    const filesToSend = [...pendingFiles];
    setDraft("");
    setPendingFiles([]);
    setShowEmoji(false);
    setShowQuickReplies(false);

    const ok = await onSend(content, filesToSend);
    if (ok && attachment && onClearAttachment) onClearAttachment();
    if (!ok) {
      // Khôi phục lại draft nếu người dùng chưa đăng nhập hoặc lỗi kết nối
      setDraft(trimmed);
      setPendingFiles(filesToSend);
    }
  };

  return (
    <div className={`cw-composer ${compact ? "is-compact" : ""}`}>
      {quickReplies.length > 0 && showQuickReplies && (
        <div className="cw-quick-replies">
          <div className="cw-qr-head">
            <span>
              <Zap size={13} /> {t.quickRepliesTitle}
            </span>
            <button
              type="button"
              onClick={() => setShowQuickReplies(false)}
              aria-label="Close"
            >
              <X size={13} />
            </button>
          </div>
          <div className="cw-qr-list">
            {quickReplies.map((qr, idx) => (
              <button
                type="button"
                key={idx}
                className="cw-qr-chip"
                onClick={() => {
                  setDraft((prev) => (prev ? `${prev} ${qr}` : qr));
                  setShowQuickReplies(false);
                }}
              >
                {qr}
              </button>
            ))}
          </div>
        </div>
      )}

      {attachment && (
        <div className="cw-summary-card">
          <div className="cw-summary-head">
            <FileText size={15} />
            <b>{t.attachmentTitle}</b>
            <button type="button" className="cw-summary-link" onClick={() => setShowAttachment((v) => !v)}>
              {showAttachment ? t.attachmentHide : t.attachmentView}
            </button>
            <button type="button" className="cw-summary-link is-remove" onClick={onClearAttachment}>
              {t.attachmentRemove}
            </button>
          </div>
          {showAttachment && <p className="cw-summary-body">{attachment}</p>}
          <p className="cw-summary-note">{t.attachmentNote}</p>
        </div>
      )}

      {pendingFiles.length > 0 && (
        <div className="cw-pending-files">
          {pendingFiles.map((file, idx) => (
            <div key={idx} className="cw-pending-chip">
              <Paperclip size={13} />
              <span>{file.name}</span>
              <button
                type="button"
                onClick={() =>
                  setPendingFiles((prev) => prev.filter((_, i) => i !== idx))
                }
                title={t.removeFileTitle}
              >
                <X size={13} />
              </button>
            </div>
          ))}
        </div>
      )}

      {showEmoji && (
        <div className="cw-emoji-popover">
          <EmojiPicker
            onEmojiClick={(emojiData) =>
              setDraft((prev) => prev + emojiData.emoji)
            }
            height={330}
            width={compact ? 280 : 310}
          />
        </div>
      )}

      <form className="cw-composer-form" onSubmit={handleSubmit}>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          style={{ display: "none" }}
          id={inputId}
          onChange={handleFileChange}
        />
        <label
          htmlFor={inputId}
          className="cw-tool-btn"
          title={t.attachTitle}
        >
          <Paperclip size={17} />
        </label>
        <button
          type="button"
          className={`cw-tool-btn ${showEmoji ? "is-active" : ""}`}
          onClick={() => {
            setShowEmoji((prev) => !prev);
            setShowQuickReplies(false);
          }}
          title={t.emojiTitle}
        >
          <Smile size={17} />
        </button>
        {quickReplies.length > 0 && (
          <button
            type="button"
            className={`cw-tool-btn ${showQuickReplies ? "is-active" : ""}`}
            onClick={() => {
              setShowQuickReplies((prev) => !prev);
              setShowEmoji(false);
            }}
            title={t.quickRepliesTitle}
          >
            <Zap size={17} />
          </button>
        )}

        <textarea
          ref={textRef}
          rows={1}
          onKeyDown={handleKeyDown}
          className="cw-input"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={placeholder || (attachment ? t.attachmentPlaceholder : t.inputPlaceholder)}
          disabled={disabled}
        />

        <button
          type="submit"
          className="cw-send-btn"
          disabled={
            disabled || isUploading || (!draft.trim() && (!!attachment || pendingFiles.length === 0))
          }
        >
          {isUploading ? (
            <Loader2 size={15} className="cw-spin" />
          ) : (
            <Send size={15} />
          )}
          {!compact && <span>{isUploading ? t.uploading : t.sendBtn}</span>}
        </button>
      </form>
    </div>
  );
}
