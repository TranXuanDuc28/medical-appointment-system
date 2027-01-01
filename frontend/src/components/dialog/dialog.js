// Thông báo / hỏi xác nhận dùng chung, thay cho alert() và window.confirm() của trình duyệt.
// <DialogHost/> (gắn một lần ở App) nhận yêu cầu và vẽ hộp thoại.
let listener = null;
let queue = [];

const emit = () => listener && listener(queue[0] || null);

const open = (kind, message, options = {}) =>
  new Promise((resolve) => {
    queue.push({ ...options, kind, message: String(message || ""), resolve });
    if (queue.length === 1) emit();
  });

/** Chỉ báo tin, một nút. */
export const showAlert = (message, options) => open("alert", message, options);

/** Hỏi lại; trả về true khi người dùng đồng ý. options: { title, danger, confirmText, cancelText } */
export const showConfirm = (message, options) => open("confirm", message, options);

export const closeDialog = (result) => {
  const current = queue.shift();
  if (!current) return;
  current.resolve(result);
  emit();
};

export const subscribe = (fn) => {
  listener = fn;
  emit();
  return () => {
    if (listener === fn) listener = null;
  };
};
