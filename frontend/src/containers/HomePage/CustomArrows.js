import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export const NextArrow = ({ className, style, onClick }) => {
  return (
    <button
      type="button"
      aria-label="Next"
      className={className}
      style={{
        ...style,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
      onClick={onClick}
    >
      <ChevronRight size={18} strokeWidth={2.2} aria-hidden="true" />
    </button>
  );
};

export const PrevArrow = ({ className, style, onClick }) => {
  return (
    <button
      type="button"
      aria-label="Previous"
      className={className}
      style={{
        ...style,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
      onClick={onClick}
    >
      <ChevronLeft size={18} strokeWidth={2.2} aria-hidden="true" />
    </button>
  );
};
