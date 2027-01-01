import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "react-toastify";
import axios, { refreshAccessToken } from "../axios";
import { getSocket } from "../socket";
import { getDisplayName } from "../containers/Chat/shared/chatUtils";

const PAGE_SIZE = 25;

/** Đánh dấu đã đọc trên server rồi báo cho huy hiệu trên thanh menu cập nhật. */
const markRead = (peerId) =>
  Promise.resolve(axios.post(`/api/chat/read/${peerId}`))
    .then(() => window.dispatchEvent(new Event("chat:read")))
    .catch(() => {});

/**
 * Hook chat thời gian thực dùng chung cho cả Bác sĩ/Nhân viên (/doctor/chat),
 * Bệnh nhân (/chat-patient) và widget nổi (PatientChatBox).
 */
export default function useRealtimeChat({
  user,
  mode = "staff", // "staff" | "patient"
  initialPeer = null,
  fallbackContacts = [],
  onRequireAuth = null,
  messagesCopy = {},
}) {
  const [isConnected, setIsConnected] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [isLoadingContacts, setIsLoadingContacts] = useState(false);

  const [selectedPeer, setSelectedPeer] = useState(null);
  const [unreadMap, setUnreadMap] = useState({});
  const [lastSeenMap, setLastSeenMap] = useState({});

  const [messages, setMessages] = useState([]);
  const [isLoadingMsgs, setIsLoadingMsgs] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const selectedPeerRef = useRef(null);
  const shouldScrollBottomRef = useRef(true);
  const lastAuthRetryAtRef = useRef(0);

  useEffect(() => {
    selectedPeerRef.current = selectedPeer;
  }, [selectedPeer]);

  // Tải danh sách hội thoại & liên hệ hợp lệ từ backend
  const fetchContacts = useCallback(async () => {
    if (!user?.id) {
      setConversations([]);
      setContacts([]);
      return;
    }
    setIsLoadingContacts(true);
    try {
      const res = await axios.get("/api/chat/contacts");
      if (res && res.errCode === 0 && res.data) {
        setConversations(
          Array.isArray(res.data.conversations) ? res.data.conversations : []
        );
        setContacts(Array.isArray(res.data.contacts) ? res.data.contacts : []);
        // Số chưa đọc và giờ hoạt động cuối từ server (kể cả tin đến lúc mình offline)
        const unread = {};
        const seen = {};
        [...(res.data.contacts || []), ...(res.data.conversations || [])].forEach((c) => {
          const id = Number(c.id);
          if (c.lastSeenAt) seen[id] = c.lastSeenAt;
          if (c.unreadCount && Number(selectedPeerRef.current?.id) !== id) unread[id] = c.unreadCount;
        });
        setUnreadMap(unread);
        setLastSeenMap((prev) => ({ ...seen, ...prev }));
      }
    } catch (err) {
      console.error("Failed to fetch chat contacts:", err);
    } finally {
      setIsLoadingContacts(false);
    }
  }, [user?.id]);

  useEffect(() => {
    fetchContacts();
  }, [fetchContacts]);

  // Kết nối socket singleton có cookie xác thực
  useEffect(() => {
    const socket = getSocket();

    if (user?.id && socket.__authedAs !== user.id) {
      socket.__authedAs = user.id;
      if (socket.connected) socket.disconnect();
    }

    const emitIdentity = () => {
      setIsConnected(true);
      if (user?.id) {
        socket.emit("ADD_USER", {
          id: user.id,
          firstName: user.firstName || "",
          lastName: user.lastName || "",
          email: user.email || "",
          roleId: user.roleId || (mode === "patient" ? "R3" : ""),
        });
      }
    };

    const onDisconnect = () => setIsConnected(false);

    const onUserAdded = (list) => {
      setOnlineUsers(Array.isArray(list) ? list : []);
    };

    const onReceivedMsg = (payload) => {
      if (!user?.id) return;
      const msg = payload && payload.data ? payload.data : payload;
      if (!msg || !msg.sender || !msg.receiver) return;

      const senderId = Number(msg.sender.id);
      const receiverId = Number(msg.receiver.id);
      const meId = Number(user.id);
      if (senderId !== meId && receiverId !== meId) return;

      const isMine = senderId === meId;
      const peerId = isMine ? receiverId : senderId;
      const peerObj = isMine ? msg.receiver : msg.sender;

      // Cập nhật danh sách hội thoại gần đây
      setConversations((prev) => {
        const existing = prev.find((c) => Number(c.id) === peerId);
        const updatedEntry = {
          ...(existing || {}),
          id: peerId,
          firstName: existing?.firstName || peerObj.firstName || "",
          lastName: existing?.lastName || peerObj.lastName || "",
          name: existing?.name || peerObj.name || getDisplayName(peerObj),
          email: existing?.email || peerObj.email || "",
          phoneNumber: existing?.phoneNumber || "",
          address: existing?.address || "",
          roleId: existing?.roleId || (mode === "patient" ? "R2" : "R3"),
          positionData: existing?.positionData || null,
          image: existing?.image || peerObj.image || null,
          lastMessage: msg.msg || "",
          lastFileName: msg.file_name || null,
          lastFileType: msg.file_type || null,
          lastMessageAt: msg.createdAt || new Date().toISOString(),
          isLastMine: isMine,
        };
        return [updatedEntry, ...prev.filter((c) => Number(c.id) !== peerId)];
      });

      const currentPeer = selectedPeerRef.current;
      if (currentPeer && Number(currentPeer.id) === peerId) {
        if (!isMine) markRead(peerId);
        shouldScrollBottomRef.current = true;
        setMessages((prev) => {
          if (msg.id && prev.some((m) => String(m.id) === String(msg.id))) {
            return prev;
          }
          return [...prev, msg];
        });
      } else if (!isMine) {
        setUnreadMap((prev) => ({
          ...prev,
          [peerId]: (prev[peerId] || 0) + 1,
        }));
      }
    };

    const onUserOffline = (data) => {
      if (data?.id) setLastSeenMap((prev) => ({ ...prev, [Number(data.id)]: data.lastSeenAt }));
    };

    const onDeletedMsg = (data) => {
      if (!data?.msgId) return;
      setMessages((prev) =>
        prev.filter((m) => String(m.id) !== String(data.msgId))
      );
    };

    const onSocketError = async (err) => {
      const msg = err?.message || "";
      // Nếu socket kết nối trước khi Access Token kịp làm mới -> âm thầm refresh & reconnect socket
      if (user?.id && /đăng nhập|unauth/i.test(msg)) {
        const now = Date.now();
        if (now - lastAuthRetryAtRef.current > 5000) {
          lastAuthRetryAtRef.current = now;
          try {
            const ok = await refreshAccessToken();
            if (ok) return;
          } catch (e) {
            // refreshAccessToken sẽ tự gọi onUnauthorized nếu phiên thật sự hết hạn
            return;
          }
        }
        return;
      }
      if (msg) toast.error(msg);
    };

    socket.on("connect", emitIdentity);
    socket.on("disconnect", onDisconnect);
    socket.on("USER_ADDED", onUserAdded);
    socket.on("RECEIVED_MSG", onReceivedMsg);
    socket.on("USER_OFFLINE", onUserOffline);
    socket.on("DELETED_MSG", onDeletedMsg);
    socket.on("ERROR", onSocketError);

    if (socket.connected) {
      emitIdentity();
    } else {
      socket.connect();
    }

    return () => {
      socket.off("connect", emitIdentity);
      socket.off("disconnect", onDisconnect);
      socket.off("USER_ADDED", onUserAdded);
      socket.off("RECEIVED_MSG", onReceivedMsg);
      socket.off("USER_OFFLINE", onUserOffline);
      socket.off("DELETED_MSG", onDeletedMsg);
      socket.off("ERROR", onSocketError);
    };
  }, [user?.id, user?.firstName, user?.lastName, user?.email, user?.roleId, mode]);

  const onlineIdSet = useMemo(() => {
    const s = new Set();
    onlineUsers.forEach((u) => {
      if (u?.id) s.add(Number(u.id));
    });
    return s;
  }, [onlineUsers]);

  // Ghép danh bạ theo chế độ (staff thấy online users; patient chỉ thấy bác sĩ)
  const mergedContacts = useMemo(() => {
    const byId = new Map();
    const baseList =
      contacts.length > 0 ? contacts : Array.isArray(fallbackContacts) ? fallbackContacts : [];

    baseList.forEach((c) => {
      if (!c?.id || Number(c.id) === Number(user?.id)) return;
      byId.set(Number(c.id), c);
    });

    if (mode === "staff") {
      onlineUsers.forEach((ou) => {
        const id = Number(ou.id);
        if (!id || id === Number(user?.id)) return;
        if (!byId.has(id)) {
          byId.set(id, {
            id,
            firstName: ou.firstName || "",
            lastName: ou.lastName || "",
            name: getDisplayName(ou),
            email: ou.email || "",
            phoneNumber: ou.phoneNumber || "",
            address: ou.address || "",
            roleId: ou.roleId || "",
            image: ou.image || null,
          });
        }
      });
    }

    return [...byId.values()].sort((a, b) => {
      const aOn = onlineIdSet.has(Number(a.id)) ? 1 : 0;
      const bOn = onlineIdSet.has(Number(b.id)) ? 1 : 0;
      return bOn - aOn;
    });
  }, [contacts, fallbackContacts, onlineUsers, onlineIdSet, user?.id, mode]);

  const selectPeer = useCallback(
    async (peer) => {
      if (!peer?.id) return;
      const peerId = Number(peer.id);
      const richer =
        mergedContacts.find((c) => Number(c.id) === peerId) ||
        conversations.find((c) => Number(c.id) === peerId) ||
        peer;

      setSelectedPeer({ ...peer, ...richer });
      setUnreadMap((prev) => {
        if (!prev[peerId]) return prev;
        const next = { ...prev };
        delete next[peerId];
        return next;
      });
      setMessages([]);
      setHasMore(false);

      if (!user?.id) return;

      markRead(peerId);
      setIsLoadingMsgs(true);
      shouldScrollBottomRef.current = true;
      try {
        const res = await axios.get(`/api/get-msg/${peerId}?offset=0`);
        const list =
          res && res.errCode === 0 && Array.isArray(res.data) ? res.data : [];
        setMessages(list);
        setHasMore(list.length >= PAGE_SIZE);
      } catch (err) {
        console.error("Failed to load messages:", err);
      } finally {
        setIsLoadingMsgs(false);
      }
    },
    [mergedContacts, conversations, user?.id]
  );

  // Tự động chọn initialPeer (VD: mở widget chat ở trang chi tiết bác sĩ hoặc quay lại /chat-patient)
  useEffect(() => {
    if (initialPeer?.id && Number(selectedPeerRef.current?.id) !== Number(initialPeer.id)) {
      selectPeer(initialPeer);
    }
  }, [initialPeer?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Nếu user vừa đăng nhập sau khi đã chọn peer ở chế độ khách -> tải lại tin nhắn ngay
  useEffect(() => {
    if (user?.id && selectedPeerRef.current?.id) {
      selectPeer(selectedPeerRef.current);
    }
  }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadMore = useCallback(
    async (scrollContainerEl) => {
      if (!selectedPeer?.id || !user?.id || isLoadingMore) return;
      setIsLoadingMore(true);
      shouldScrollBottomRef.current = false;
      const prevScrollHeight = scrollContainerEl?.scrollHeight || 0;

      try {
        const res = await axios.get(
          `/api/get-msg/${selectedPeer.id}?offset=${messages.length}`
        );
        const older =
          res && res.errCode === 0 && Array.isArray(res.data) ? res.data : [];
        if (older.length > 0) {
          setMessages((prev) => {
            const existingIds = new Set(prev.map((m) => String(m.id)));
            const uniqueOlder = older.filter(
              (m) => !existingIds.has(String(m.id))
            );
            return [...uniqueOlder, ...prev];
          });
          setHasMore(older.length >= PAGE_SIZE);
          requestAnimationFrame(() => {
            if (scrollContainerEl) {
              const diff = scrollContainerEl.scrollHeight - prevScrollHeight;
              scrollContainerEl.scrollTop = diff;
            }
          });
        } else {
          setHasMore(false);
        }
      } catch (err) {
        console.error("Failed to load older messages:", err);
      } finally {
        setIsLoadingMore(false);
      }
    },
    [selectedPeer?.id, user?.id, isLoadingMore, messages.length]
  );

  const emitRawMessage = useCallback(
    (text, fileMeta) => {
      const socket = getSocket();
      if (!socket.connected) {
        toast.error(
          messagesCopy.sendFailNotConnected ||
            "Mất kết nối máy chủ chat, vui lòng thử lại."
        );
        return false;
      }
      if (!selectedPeer?.id || !user?.id) return false;
      socket.emit("SEND_MSG", {
        msg: text || "",
        receiver: {
          id: selectedPeer.id,
          name: getDisplayName(selectedPeer),
          email: selectedPeer.email || "",
        },
        sender: {
          id: user.id,
          name: getDisplayName(user),
          email: user.email || "",
          socketId: socket.id,
        },
        ...(fileMeta || {}),
      });
      return true;
    },
    [selectedPeer, user, messagesCopy.sendFailNotConnected]
  );

  const sendMessage = useCallback(
    async (text, files = []) => {
      if (!user?.id) {
        if (onRequireAuth) onRequireAuth();
        return false;
      }
      const trimmed = (text || "").trim();
      if (!trimmed && (!files || files.length === 0)) return false;

      if (trimmed) {
        if (!emitRawMessage(trimmed, null)) return false;
      }

      if (files && files.length > 0) {
        setIsUploading(true);
        for (const file of files) {
          const formData = new FormData();
          formData.append("file", file);
          try {
            const res = await axios.post("/api/upload-file", formData, {
              headers: { "Content-Type": "multipart/form-data" },
            });
            if (res && res.errCode === 0) {
              emitRawMessage("", {
                file_url: res.file_url,
                file_type: res.file_type,
                file_name: res.file_name,
              });
            } else {
              toast.error(
                res?.errMessage ||
                  messagesCopy.uploadFail ||
                  "Tải tệp đính kèm thất bại!"
              );
            }
          } catch (err) {
            console.error("Upload error:", err);
            toast.error(
              messagesCopy.uploadFail || "Tải tệp đính kèm thất bại!"
            );
          }
        }
        setIsUploading(false);
      }
      return true;
    },
    [user?.id, onRequireAuth, emitRawMessage, messagesCopy.uploadFail]
  );

  const deleteMessage = useCallback(
    (msgId) => {
      if (!user?.id) return;
      const socket = getSocket();
      if (socket.connected) {
        socket.emit("DELETE_MSG", {
          msgId,
          receiverId: selectedPeer?.id,
          userId: user.id,
        });
      }
      setMessages((prev) => prev.filter((m) => String(m.id) !== String(msgId)));
    },
    [user?.id, selectedPeer?.id]
  );

  const onlinePeerCount = useMemo(() => {
    if (mode === "patient") {
      return mergedContacts.filter((c) => onlineIdSet.has(Number(c.id))).length;
    }
    return onlineUsers.filter((u) => Number(u.id) !== Number(user?.id)).length;
  }, [mode, mergedContacts, onlineIdSet, onlineUsers, user?.id]);

  const totalUnread = useMemo(
    () =>
      Object.values(unreadMap).reduce((sum, n) => sum + (Number(n) || 0), 0),
    [unreadMap]
  );

  return {
    isConnected,
    onlineIdSet,
    lastSeenMap,
    onlinePeerCount,
    conversations,
    contacts: mergedContacts,
    isLoadingContacts,
    selectedPeer,
    selectPeer,
    unreadMap,
    totalUnread,
    messages,
    isLoadingMsgs,
    isLoadingMore,
    hasMore,
    isUploading,
    shouldScrollBottomRef,
    refreshContacts: fetchContacts,
    loadMore,
    sendMessage,
    deleteMessage,
  };
}
