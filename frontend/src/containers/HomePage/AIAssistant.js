import { showAlert, showConfirm } from "../../components/dialog/dialog";
import React, { useState, useEffect, useRef } from "react";
import { bookingText, cardTitle, isPending } from "./bookingMessage";
import { useSelector } from "react-redux";
import { useHistory } from "react-router-dom";
import {
  AlertTriangle,
  BookOpen,
  Bot,
  CalendarCheck,
  CheckCircle2,
  Clock,
  ImagePlus,
  Info,
  Loader2,
  Mic,
  MicOff,
  Phone,
  RotateCcw,
  Send,
  Sparkles,
  Stethoscope,
  ThumbsDown,
  ThumbsUp,
  UserCheck,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import MarkdownIt from "markdown-it";
import axios from "../../axios";
import "./AIAssistant.scss";

const md = new MarkdownIt({
  html: false,
  linkify: true,
  typographer: true,
});

const getSessionId = () => {
  try {
    let sid = localStorage.getItem("lc_ai_session_id");
    if (!sid) {
      sid = `lc_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      localStorage.setItem("lc_ai_session_id", sid);
    }
    return sid;
  } catch (_) {
    return `lc_${Date.now()}`;
  }
};

const DEFAULT_MESSAGE = {
  id: 1,
  text:
    "Xin chào! Tôi là **Trợ lý Y tế AI của Bệnh viện Quốc tế Life Care (Đà Nẵng)**.\n\n" +
    "Tôi có thể giúp bạn:\n" +
    "- Sàng lọc triệu chứng & gợi ý đúng chuyên khoa\n" +
    "- Tra cứu lịch trống bác sĩ, tải phòng chờ & đặt lịch ngay trong khung chat\n" +
    "- Đọc ảnh phiếu xét nghiệm / đơn thuốc bằng AI Vision",
  isBot: true,
  modelUsed: "system",
  quickReplies: [
    "Tôi bị đau đầu, khó ngủ nên khám khoa nào?",
    "Phòng khám hôm nay có đông không?",
    "Xem các gói khám tổng quát",
  ],
};

const DEFAULT_MESSAGE_EN = {
  ...DEFAULT_MESSAGE,
  text:
    "Hello! I am the **AI health assistant of Life Care International Hospital (Da Nang)**.\n\n" +
    "I can help you:\n" +
    "- Check symptoms and suggest the right department\n" +
    "- Look up open slots, waiting times and book right in this chat\n" +
    "- Read photos of lab results or prescriptions",
  quickReplies: [
    "I have a headache and trouble sleeping, which department?",
    "Are the clinics busy today?",
    "Show general check-up packages",
  ],
};

const UI = {
  vi: {
    fab: "Trợ lý AI Life Care", open: "Mở Trợ lý AI Life Care", title: "Trợ lý Y tế AI Life Care", sub: "Bệnh viện Quốc tế Life Care · Đà Nẵng",
    reset: "Làm mới cuộc trò chuyện", resetConfirm: "Bắt đầu cuộc trò chuyện tư vấn mới?", close: "Thu gọn", typing: "Trợ lý AI Life Care đang phân tích...",
    placeholder: "Mô tả triệu chứng hoặc hỏi lịch khám...", upload: "Tải ảnh đơn thuốc / phiếu xét nghiệm", mic: "Nhập giọng nói", send: "Gửi",
    listen: "Nghe đọc", human: "Gặp bác sĩ", humanTitle: "Chuyển bác sĩ thật kèm tóm tắt", like: "Câu trả lời hữu ích", dislike: "Chưa hài lòng",
    profile: "Hồ sơ", contact: "Liên hệ", source: "Nguồn", waiting: "chờ", today: "Hôm nay", tomorrow: "Ngày mai",
    notice: "Nội dung chat và ảnh bạn gửi được xử lý bởi dịch vụ AI bên thứ ba (Google Gemini). Không thay thế chẩn đoán của bác sĩ.",
  },
  en: {
    fab: "Life Care AI Assistant", open: "Open Life Care AI Assistant", title: "Life Care AI Health Assistant", sub: "Life Care International Hospital · Da Nang",
    reset: "New conversation", resetConfirm: "Start a new conversation?", close: "Minimize", typing: "Life Care AI is thinking...",
    placeholder: "Describe symptoms or ask about appointments...", upload: "Upload a prescription or lab result", mic: "Voice input", send: "Send",
    listen: "Read aloud", human: "Ask a doctor", humanTitle: "Hand over to a doctor with a summary", like: "Helpful", dislike: "Not helpful",
    profile: "Profile", contact: "Contact us", source: "Source", waiting: "waiting", today: "Today", tomorrow: "Tomorrow",
    notice: "Your messages and images are processed by a third-party AI service (Google Gemini). Not a medical diagnosis.",
  },
};

const OWNER_KEY = "lc_ai_owner";
/** Lịch sử chat chứa thông tin sức khoẻ: tài khoản A đăng xuất / đổi người thì phải xoá. Khách rồi đăng nhập thì giữ để đặt lịch tiếp. */
const dropChatOfOtherUser = (userId) => {
  try {
    const owner = userId ? String(userId) : "guest";
    const prev = localStorage.getItem(OWNER_KEY) || "guest";
    localStorage.setItem(OWNER_KEY, owner);
    if (prev === "guest" || prev === owner) return false;
    localStorage.removeItem("lc_ai_messages_v2");
    localStorage.removeItem("lc_ai_session_id");
    sessionStorage.removeItem("lc_handoff_soap");
    return true;
  } catch (_) {
    return false;
  }
};

const AIAssistant = () => {
  const history = useHistory();
  const patientInfo = useSelector((state) => state.patient?.patientInfo);
  const language = useSelector((state) => state.app?.language || "vi");
  const lang = language === "en" ? "en" : "vi";
  const ui = UI[lang];
  const patientId = patientInfo?.id || null;
  const dayLabel = (label) => (label === "Hôm nay" ? ui.today : label === "Ngày mai" ? ui.tomorrow : label);
  const [showChat, setShowChat] = useState(
    () => localStorage.getItem("ai_chat_open") === "true"
  );
  const [messages, setMessages] = useState(() => {
    dropChatOfOtherUser(patientInfo?.id);
    try {
      const saved = localStorage.getItem("lc_ai_messages_v2");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (_) {
      // ignore
    }
    return [DEFAULT_MESSAGE];
  });
  const [inputText, setInputText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [speakingId, setSpeakingId] = useState(null);
  const [feedbackMap, setFeedbackMap] = useState({});
  // Ghi chú quyền riêng tư: hiện khi rê chuột / focus, hoặc bấm (màn cảm ứng không có hover)
  const [showNotice, setShowNotice] = useState(false);

  // Conversational Quick-Booking draft inside chat
  const [bookingDraft, setBookingDraft] = useState(null);
  const [bookingBusy, setBookingBusy] = useState(false);

  useEffect(() => {
    if (dropChatOfOtherUser(patientId)) {
      setMessages([DEFAULT_MESSAGE]);
      setBookingDraft(null);
      setFeedbackMap({});
    }
  }, [patientId]);

  // Xác nhận diễn ra ở email/tab khác nên khung chat phải tự hỏi lại trạng thái lịch đang chờ
  const pendingIds = messages.filter(isPending).map((m) => m.cards.bookedTicket.bookingId).join(",");
  useEffect(() => {
    if (!showChat || !pendingIds) return undefined;
    let stopped = false;
    const sync = async () => {
      for (const msg of messages.filter(isPending)) {
        const { bookingId, statusKey } = msg.cards.bookedTicket;
        try {
          const res = await axios.get("/api/chatbot/booking-status", { params: { bookingId, key: statusKey } });
          if (stopped || !res || res.errCode !== 0 || res.state === "pending") continue;
          setMessages((prev) =>
            prev.map((m) => {
              if (m.id !== msg.id) return m;
              const ticket = { ...m.cards.bookedTicket, state: res.state };
              return { ...m, text: bookingText(ticket, lang), cards: { ...m.cards, bookedTicket: ticket } };
            })
          );
        } catch (_) {
          // mất mạng thì lần sau hỏi lại
        }
      }
    };
    sync();
    const timer = setInterval(sync, 5000);
    window.addEventListener("focus", sync);
    return () => {
      stopped = true;
      clearInterval(timer);
      window.removeEventListener("focus", sync);
    };
    // messages được đọc theo pendingIds: chỉ chạy lại khi danh sách lịch chờ thay đổi
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showChat, pendingIds, lang]);

  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const recognitionRef = useRef(null);

  useEffect(() => {
    try {
      localStorage.setItem("lc_ai_messages_v2", JSON.stringify(messages.slice(-30)));
    } catch (_) {
      // ignore
    }
  }, [messages]);

  useEffect(() => {
    if (showChat && messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, bookingDraft, isLoading, showChat]);

  useEffect(() => {
    return () => {
      if (window.speechSynthesis) window.speechSynthesis.cancel();
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (_) {
          // ignore
        }
      }
    };
  }, []);

  const toggleOpen = () => {
    const next = !showChat;
    setShowChat(next);
    localStorage.setItem("ai_chat_open", next ? "true" : "false");
  };

  const handleReset = async () => {
    if (!(await showConfirm(ui.resetConfirm))) return;
    const newSid = `lc_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    localStorage.setItem("lc_ai_session_id", newSid);
    setMessages([DEFAULT_MESSAGE]);
    setBookingDraft(null);
    setFeedbackMap({});
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    setSpeakingId(null);
  };

  const handleSendMessage = async (overrideText) => {
    const text = String(overrideText !== undefined ? overrideText : inputText).trim();
    if (!text || isLoading) return;

    if (text === "Gọi cấp cứu 115") {
      window.location.href = "tel:115";
      return;
    }
    if (text === "Hotline Life Care 1900-2805") {
      window.location.href = "tel:19002805";
      return;
    }
    if (/chuyển tôi gặp bác sĩ|talk to a doctor/i.test(text)) {
      const lastBot = [...messages].reverse().find((m) => m.isBot);
      handleEscalateToDoctor(lastBot?.escalationDoctorId);
      return;
    }

    const userMsg = { id: Date.now(), text, isBot: false };
    const priorHistory = messages.slice(-8).map((m) => ({ isBot: m.isBot, text: m.text }));
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInputText("");
    setIsLoading(true);

    try {
      const res = await axios.post("/api/chatbot/message", {
        message: text,
        history: priorHistory,
        lang: language === "en" ? "en" : "vi",
      });
      const payload = res && res.errCode === 0 && res.data ? res.data : null;
      const botMsg = payload
        ? {
            id: Date.now() + 1,
            text: payload.reply,
            isBot: true,
            cards: payload.cards || {},
            quickReplies: payload.quickReplies || [],
            escalationDoctorId: payload.escalationDoctorId || null,
            modelUsed: payload.modelUsed,
            rotatedCount: payload.rotatedCount || 0,
            cached: Boolean(payload.cached),
            userPrompt: text,
          }
        : {
            id: Date.now() + 1,
            text: "Xin lỗi, hệ thống đang bận một chút. Bạn vui lòng thử gửi lại sau vài giây nhé.",
            isBot: true,
            modelUsed: "error",
          };
      setMessages((prev) => [...prev, botMsg]);
    } catch (_) {
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          text: "Không thể kết nối máy chủ trợ lý AI lúc này. Bạn có thể gọi hotline **1900-2805** hoặc chọn chuyên khoa trực tiếp trên trang web.",
          isBot: true,
          modelUsed: "offline",
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  // Multimodal Vision: upload prescription / lab result image
  const handleImagePick = (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      showAlert("Vui lòng chọn tệp hình ảnh (JPG, PNG, WEBP).");
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      showAlert("Ảnh vượt quá 6MB, vui lòng chọn ảnh nhẹ hơn.");
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result || "");
      const question = inputText.trim();
      setInputText("");
      const userMsg = {
        id: Date.now(),
        text: question || "Phân tích giúp tôi ảnh y khoa này (đơn thuốc / phiếu xét nghiệm).",
        imagePreview: dataUrl,
        isBot: false,
      };
      setMessages((prev) => [...prev, userMsg]);
      setIsLoading(true);
      try {
        const res = await axios.post("/api/chatbot/analyze-image", {
          imageBase64: dataUrl,
          mimeType: file.type,
          question,
        });
        const data = res && res.errCode === 0 && res.data ? res.data : null;
        setMessages((prev) => [
          ...prev,
          {
            id: Date.now() + 1,
            text:
              (data && data.reply) ||
              "Không thể đọc ảnh này lúc này. Bạn vui lòng mang theo ảnh khi đi khám hoặc gửi trong mục Chat bác sĩ.",
            isBot: true,
            cards: (data && data.cards) || {},
            quickReplies: (data && data.quickReplies) || [],
            modelUsed: (data && data.modelUsed) || "vision",
            userPrompt: "[Ảnh y khoa]",
          },
        ]);
      } catch (_) {
        setMessages((prev) => [
          ...prev,
          {
            id: Date.now() + 1,
            text: "Lỗi khi tải ảnh lên để phân tích. Vui lòng thử lại sau.",
            isBot: true,
          },
        ]);
      } finally {
        setIsLoading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  // Voice Input (Vietnamese STT)
  const toggleMic = () => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      showAlert("Trình duyệt của bạn chưa hỗ trợ nhập giọng nói (hãy dùng Chrome hoặc Edge).");
      return;
    }
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }
    const rec = new SpeechRec();
    rec.lang = lang === "en" ? "en-US" : "vi-VN";
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onstart = () => setIsListening(true);
    rec.onend = () => setIsListening(false);
    rec.onerror = () => setIsListening(false);
    rec.onresult = (ev) => {
      const transcript = ev.results?.[0]?.[0]?.transcript || "";
      if (transcript) {
        setInputText((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    recognitionRef.current = rec;
    rec.start();
  };

  // Voice Output (Vietnamese TTS)
  const toggleSpeak = (msg) => {
    if (!window.speechSynthesis) return;
    if (speakingId === msg.id) {
      window.speechSynthesis.cancel();
      setSpeakingId(null);
      return;
    }
    window.speechSynthesis.cancel();
    const cleanText = String(msg.text || "")
      .replace(/[*#_`>-]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    const utter = new SpeechSynthesisUtterance(cleanText);
    utter.lang = lang === "en" ? "en-US" : "vi-VN";
    utter.rate = 0.96;
    utter.onend = () => setSpeakingId(null);
    utter.onerror = () => setSpeakingId(null);
    setSpeakingId(msg.id);
    window.speechSynthesis.speak(utter);
  };

  // Conversational Quick-Booking right inside chat
  const openQuickBook = async (doctor, slot) => {
    const defaultName = patientInfo
      ? `${patientInfo.firstName || ""} ${patientInfo.lastName || ""}`.trim()
      : "";
    setBookingDraft({
      doctor,
      slot,
      fullName: defaultName,
      phoneNumber: (patientInfo && patientInfo.phoneNumber) || "",
      email: (patientInfo && patientInfo.email) || "",
      reason: "",
      loadingSoap: true,
    });
    try {
      const res = await axios.post("/api/chatbot/soap-summary", {
        history: messages.slice(-8).map((m) => ({ isBot: m.isBot, text: m.text })),
      });
      const soap = res && res.errCode === 0 && res.data ? res.data.summaryText : "";
      setBookingDraft((prev) =>
        prev ? { ...prev, reason: soap || prev.reason, loadingSoap: false } : null
      );
    } catch (_) {
      setBookingDraft((prev) => (prev ? { ...prev, loadingSoap: false } : null));
    }
  };

  const confirmQuickBook = async (e) => {
    e.preventDefault();
    if (!bookingDraft || bookingBusy) return;
    const { doctor, slot, fullName, phoneNumber, email, reason } = bookingDraft;
    if (!fullName.trim() || !email.trim() || !phoneNumber.trim()) {
      showAlert("Vui lòng nhập đầy đủ Họ tên, Số điện thoại và Email để nhận phiếu khám.");
      return;
    }
    setBookingBusy(true);
    try {
      const res = await axios.post("/api/chatbot/quick-book", {
        doctorId: doctor.id,
        date: slot.dateMs,
        timeType: slot.timeType,
        timeString: `${slot.timeLabel} (${new Date(Number(slot.dateMs)).toLocaleDateString("vi-VN")})`,
        doctorName: `${doctor.position} ${doctor.name}`,
        fullName: fullName.trim(),
        phoneNumber: phoneNumber.trim(),
        email: email.trim(),
        symptoms: reason.trim().slice(0, 2000) || null,
        address: "Đà Nẵng",
        selectedGender: (patientInfo && patientInfo.gender) || "O",
        language: lang,
      });
      if (res && res.errCode === 0) {
        setBookingDraft(null);
        const ticket = {
          bookingId: res.bookingId,
          statusKey: res.statusKey,
          state: "pending",
          holdMinutes: res.holdMinutes || 15,
          doctorName: `${doctor.position} ${doctor.name}`,
          specialty: doctor.specialty,
          timeLabel: `${slot.timeLabel} · ${slot.dateLabel}`,
          email: email.trim(),
        };
        setMessages((prev) => [
          ...prev,
          {
            id: Date.now() + 2,
            isBot: true,
            text: bookingText(ticket, lang),
            cards: { bookedTicket: ticket },
            modelUsed: "booking-confirmed",
          },
        ]);
      } else {
        const message = (res && res.errMessage) || "Không thể đặt khung giờ này. Vui lòng thử khung giờ khác.";
        if (res && res.errCode === 5) {
          // Trùng lịch: đưa luôn đường tới lịch đang có
          showConfirm(message, { title: "Bạn đã đặt giờ này rồi", confirmText: "Xem lịch của tôi", cancelText: "Chọn giờ khác" })
            .then((go) => go && history.push("/ve-kham"));
        } else {
          showAlert(message, { title: "Chưa đặt được lịch" });
        }
      }
    } catch (_) {
      showAlert("Lỗi kết nối khi đặt lịch. Vui lòng thử lại.");
    } finally {
      setBookingBusy(false);
    }
  };

  // Human-in-the-Loop Escalation with SOAP summary
  const handleEscalateToDoctor = async (doctorId) => {
    try {
      const res = await axios.post("/api/chatbot/soap-summary", {
        history: messages.slice(-8).map((m) => ({ isBot: m.isBot, text: m.text })),
      });
      if (res && res.errCode === 0 && res.data && res.data.summaryText) {
        sessionStorage.setItem("lc_handoff_soap", res.data.summaryText);
      }
    } catch (_) {
      // ignore
    }
    history.push(doctorId ? `/chat-patient?doctorId=${doctorId}` : "/chat-patient");
  };

  // 👍 / 👎 Feedback
  const handleFeedback = async (msg, rating) => {
    if (feedbackMap[msg.id]) return;
    setFeedbackMap((prev) => ({ ...prev, [msg.id]: rating }));
    try {
      await axios.post("/api/chatbot/feedback", {
        sessionId: getSessionId(),
        rating,
        userMessage: msg.userPrompt || "",
        botMessage: msg.text || "",
        modelUsed: msg.modelUsed || "",
      });
    } catch (_) {
      // ignore
    }
  };

  return (
    <div className="ai-assistant-root">
      {!showChat && (
        <button
          type="button"
          className="ai-fab-btn"
          onClick={toggleOpen}
          aria-label={ui.open}
        >
          <Sparkles size={20} />
          <span>{ui.fab}</span>
        </button>
      )}

      {showChat && (
        <div className="ai-drawer" role="dialog" aria-label={ui.fab}>
          {/* Header */}
          <div className="ai-drawer-head">
            <div className="ai-head-brand">
              <div className="ai-head-avatar">
                <Bot size={20} />
              </div>
              <div>
                <div className="ai-head-title">{ui.title}</div>
                <div className="ai-head-sub">
                  <span className="ai-online-dot" />
                  {ui.sub}
                </div>
              </div>
            </div>

            <div className="ai-head-actions">
              <div className={`ai-notice ${showNotice ? "is-open" : ""}`}>
                <button
                  type="button"
                  className="ai-head-btn"
                  aria-label={ui.notice}
                  aria-expanded={showNotice}
                  onClick={() => setShowNotice((v) => !v)}
                  onBlur={() => setShowNotice(false)}
                >
                  <Info size={15} />
                </button>
                <span className="ai-notice-tip" role="tooltip">{ui.notice}</span>
              </div>
              <button
                type="button"
                className="ai-head-btn"
                title={ui.reset}
                onClick={handleReset}
              >
                <RotateCcw size={15} />
              </button>
              <button
                type="button"
                className="ai-head-btn"
                title={ui.close}
                onClick={toggleOpen}
              >
                <X size={16} />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="ai-drawer-body">
            {messages.map((m) => (m.id === 1 && lang === "en" ? DEFAULT_MESSAGE_EN : m)).map((msg) => (
              <div
                key={msg.id}
                className={`ai-msg-row ${msg.isBot ? "is-bot" : "is-user"}`}
              >
                <div className="ai-bubble">
                  {msg.imagePreview && (
                    <img
                      src={msg.imagePreview}
                      alt="Ảnh y khoa đã tải lên"
                      className="ai-uploaded-img"
                    />
                  )}
                  <div
                    className="ai-md"
                    dangerouslySetInnerHTML={{ __html: md.render(msg.text || "") }}
                  />

                  {/* Emergency Card */}
                  {msg.cards && msg.cards.emergency && (
                    <div className="ai-emg-card">
                      <div className="ai-emg-title">
                        <AlertTriangle size={16} />
                        <span>{msg.cards.emergency.label}</span>
                      </div>
                      <div className="ai-emg-actions">
                        <a href="tel:115" className="ai-emg-btn is-red">
                          <Phone size={14} /> Gọi 115 ngay
                        </a>
                        <a href="tel:19002805" className="ai-emg-btn">
                          <Phone size={14} /> Life Care 1900-2805
                        </a>
                      </div>
                    </div>
                  )}

                  {/* Booked Ticket Confirmation Card */}
                  {msg.cards && msg.cards.bookedTicket && (
                    <div className="ai-booked-card">
                      <div className="ai-booked-head">
                        <CheckCircle2 size={16} />
                        <span>{cardTitle(msg.cards.bookedTicket, lang)}</span>
                      </div>
                      <div className="ai-booked-meta">
                        <b>{msg.cards.bookedTicket.doctorName}</b> ·{" "}
                        {msg.cards.bookedTicket.timeLabel}
                      </div>
                      <button
                        type="button"
                        className="ai-booked-link"
                        onClick={() => history.push("/ve-kham")}
                      >
                        <CalendarCheck size={14} /> {lang === "en" ? "View my booking" : "Xem lịch của tôi"}
                      </button>
                    </div>
                  )}

                  {/* Live Room Wait Cards */}
                  {msg.cards &&
                    Array.isArray(msg.cards.liveWait) &&
                    msg.cards.liveWait.length > 0 && (
                      <div className="ai-wait-grid">
                        {msg.cards.liveWait.map((r) => (
                          <div key={r.roomId} className={`ai-wait-pill is-${r.level.toLowerCase()}`}>
                            <b>{r.code}</b> {r.name}
                            <span>
                              <Clock size={11} /> ~{r.estWaitMin}p ({r.waiting} {ui.waiting})
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                  {/* Rich Doctor + Live Slot Cards */}
                  {msg.cards &&
                    Array.isArray(msg.cards.doctors) &&
                    msg.cards.doctors.length > 0 && (
                      <div className="ai-doc-list">
                        {msg.cards.doctors.map((doc) => (
                          <div key={doc.id} className="ai-doc-card">
                            <div className="ai-doc-top">
                              <div>
                                <div className="ai-doc-name">
                                  <Stethoscope size={13} /> {doc.position} {doc.name}
                                </div>
                                <div className="ai-doc-meta">
                                  {doc.specialty} · {doc.price ? `${doc.price.toLocaleString("vi-VN")} đ` : ui.contact}
                                </div>
                              </div>
                              <button
                                type="button"
                                className="ai-doc-profile-btn"
                                onClick={() => history.push(`/detail-doctor/${doc.id}`)}
                              >
                                {ui.profile}
                              </button>
                            </div>
                            {doc.slots && doc.slots.length > 0 && (
                              <div className="ai-slot-row">
                                {doc.slots.slice(0, 3).map((sl, sIdx) => (
                                  <button
                                    key={`${doc.id}-${sIdx}`}
                                    type="button"
                                    className="ai-slot-pill"
                                    onClick={() => openQuickBook(doc, sl)}
                                  >
                                    {dayLabel(sl.dateLabel)} · {sl.timeLabel}
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                  {/* Packages Cards */}
                  {msg.cards &&
                    Array.isArray(msg.cards.packages) &&
                    msg.cards.packages.length > 0 && (
                      <div className="ai-pkg-list">
                        {msg.cards.packages.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            className="ai-pkg-pill"
                            onClick={() => history.push(p.url || "/general-exam")}
                          >
                            <span>{p.name}</span>
                            <b>{p.price.toLocaleString("vi-VN")} đ</b>
                          </button>
                        ))}
                      </div>
                    )}

                  {/* Grounded Handbook Citations */}
                  {msg.cards &&
                    Array.isArray(msg.cards.citations) &&
                    msg.cards.citations.length > 0 && (
                      <div className="ai-citations">
                        {msg.cards.citations.map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            className="ai-cite-pill"
                            onClick={() => history.push(c.url)}
                          >
                            <BookOpen size={12} />
                            <span>{ui.source}: {c.title}</span>
                          </button>
                        ))}
                      </div>
                    )}

                  {/* Bot Message Footer Tools: TTS, Escalate, 👍/👎 */}
                  {msg.isBot && msg.id !== 1 && (
                    <div className="ai-msg-tools">
                      <button
                        type="button"
                        className="ai-tool-btn"
                        title={ui.listen}
                        onClick={() => toggleSpeak(msg)}
                      >
                        {speakingId === msg.id ? <VolumeX size={13} /> : <Volume2 size={13} />}
                      </button>
                      <button
                        type="button"
                        className="ai-tool-btn"
                        title={ui.humanTitle}
                        onClick={() => handleEscalateToDoctor(msg.escalationDoctorId)}
                      >
                        <UserCheck size={13} />
                        <span>{ui.human}</span>
                      </button>
                      <div className="ai-fb-group">
                        <button
                          type="button"
                          className={`ai-tool-btn ${feedbackMap[msg.id] === 1 ? "is-liked" : ""}`}
                          title={ui.like}
                          onClick={() => handleFeedback(msg, 1)}
                        >
                          <ThumbsUp size={12} />
                        </button>
                        <button
                          type="button"
                          className={`ai-tool-btn ${feedbackMap[msg.id] === -1 ? "is-disliked" : ""}`}
                          title={ui.dislike}
                          onClick={() => handleFeedback(msg, -1)}
                        >
                          <ThumbsDown size={12} />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Quick-Reply OPQRST / Follow-up Chips */}
                  {msg.isBot &&
                    Array.isArray(msg.quickReplies) &&
                    msg.quickReplies.length > 0 && (
                      <div className="ai-quick-chips">
                        {msg.quickReplies.map((qr, qIdx) => (
                          <button
                            key={qIdx}
                            type="button"
                            className="ai-chip-btn"
                            onClick={() => handleSendMessage(qr)}
                          >
                            {qr}
                          </button>
                        ))}
                      </div>
                    )}
                </div>
              </div>
            ))}

            {/* Inline Conversational Quick-Booking Form */}
            {bookingDraft && (
              <form className="ai-quick-book-card" onSubmit={confirmQuickBook}>
                <div className="ai-qb-head">
                  <div>
                    <CalendarCheck size={16} />
                    <strong>Xác nhận đặt lịch nhanh</strong>
                  </div>
                  <button
                    type="button"
                    className="ai-qb-close"
                    onClick={() => setBookingDraft(null)}
                  >
                    <X size={14} />
                  </button>
                </div>
                <div className="ai-qb-summary">
                  <b>
                    {bookingDraft.doctor.position} {bookingDraft.doctor.name}
                  </b>{" "}
                  ({bookingDraft.doctor.specialty}) · {bookingDraft.slot.dateLabel}{" "}
                  {bookingDraft.slot.timeLabel}
                </div>
                <input
                  type="text"
                  placeholder="Họ và tên bệnh nhân *"
                  value={bookingDraft.fullName}
                  onChange={(e) =>
                    setBookingDraft({ ...bookingDraft, fullName: e.target.value })
                  }
                />
                <div className="ai-qb-row">
                  <input
                    type="tel"
                    placeholder="Số điện thoại *"
                    value={bookingDraft.phoneNumber}
                    onChange={(e) =>
                      setBookingDraft({ ...bookingDraft, phoneNumber: e.target.value })
                    }
                  />
                  <input
                    type="email"
                    placeholder="Email nhận QR *"
                    value={bookingDraft.email}
                    onChange={(e) =>
                      setBookingDraft({ ...bookingDraft, email: e.target.value })
                    }
                  />
                </div>
                <textarea
                  rows={2}
                  placeholder={
                    bookingDraft.loadingSoap
                      ? "AI đang tạo phiếu triệu chứng gửi bác sĩ..."
                      : "Triệu chứng / Tóm tắt tiền khám gửi bác sĩ"
                  }
                  value={bookingDraft.reason}
                  onChange={(e) =>
                    setBookingDraft({ ...bookingDraft, reason: e.target.value })
                  }
                />
                <button type="submit" className="ai-qb-submit" disabled={bookingBusy}>
                  {bookingBusy ? "Đang tạo lịch hẹn..." : "Xác nhận đặt lịch ngay"}
                </button>
              </form>
            )}

            {isLoading && (
              <div className="ai-msg-row is-bot">
                <div className="ai-bubble ai-typing">
                  <Loader2 size={15} className="ai-spin" />
                  <span>{ui.typing}</span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Bar */}
          <form
            className="ai-drawer-foot"
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              style={{ display: "none" }}
              onChange={handleImagePick}
            />
            <button
              type="button"
              className="ai-foot-ico"
              title={ui.upload}
              onClick={() => fileInputRef.current && fileInputRef.current.click()}
              disabled={isLoading}
            >
              <ImagePlus size={18} />
            </button>
            <button
              type="button"
              className={`ai-foot-ico ${isListening ? "is-recording" : ""}`}
              title={ui.mic}
              onClick={toggleMic}
              disabled={isLoading}
            >
              {isListening ? <MicOff size={18} /> : <Mic size={18} />}
            </button>
            <input
              type="text"
              className="ai-foot-input"
              placeholder={ui.placeholder}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              disabled={isLoading}
            />
            <button
              type="submit"
              className="ai-send-btn"
              disabled={isLoading || !inputText.trim()}
              aria-label={ui.send}
            >
              <Send size={16} />
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

export default AIAssistant;
