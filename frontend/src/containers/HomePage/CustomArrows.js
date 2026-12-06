import React from "react";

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
      <i className="fa fa-chevron-right" aria-hidden="true" />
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
      <i className="fa fa-chevron-left" aria-hidden="true" />
    </button>
  );
};
