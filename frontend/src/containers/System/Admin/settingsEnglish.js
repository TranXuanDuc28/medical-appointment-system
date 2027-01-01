// [nhãn, mô tả] tiếng Anh theo khoá cấu hình (máy chủ chỉ trả tiếng Việt)
export const SETTING_EN = {
  AUTO_NOSHOW_MIN: ["Auto mark absent after", "A called patient nobody handles for this many minutes is marked absent"],
  MAX_CALLS: ["Maximum calls", "A patient must be called this many times before being marked absent"],
  MAX_POSTPONE: ["Postponements allowed", "How many times each patient may postpone their turn"],
  POSTPONE_AHEAD: ["People let ahead", "Each postponement lets this many people behind go first"],
  POSTPONE_FALLBACK_MIN: ["Delay when nobody is behind", "With nobody behind, the turn is delayed by this many minutes"],
  GRACE_MIN: ["Late arrival grace period", "Arriving later than this after the appointment time loses its priority, treated as walk-in"],
  ELDERLY_BONUS_MIN: ["Priority for elderly and children", "Placed this many minutes earlier (limited priority)"],
  SELF_CHECKIN_EARLY_MIN: ["Self check-in opens before appointment", "Patients can check in this many minutes before the appointment time"],
  DEFAULT_DURATION_MIN: ["Default visit length", "Used when there is no history to predict from"],
  HEATMAP_YELLOW_MIN: ["Heatmap yellow threshold", "A room turns yellow from this waiting time"],
  HEATMAP_RED_MIN: ["Heatmap red threshold", "A room turns red from this waiting time (must exceed yellow)"],
};

export const UNIT_EN = { "phút": "min", "lần": "times", "người": "people", "phút chờ": "min wait" };
