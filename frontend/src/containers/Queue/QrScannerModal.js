import React, { useEffect, useRef, useState } from "react";
import jsQR from "jsqr";
import { AlertCircle, AlertTriangle, Camera, Image as ImageIcon, X } from "lucide-react";
import { getReceptionText } from "./receptionI18n";

function beepSuccess() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "sine";
    o.frequency.value = 1046;
    g.gain.setValueAtTime(0.0001, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.18);
    o.connect(g);
    g.connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + 0.2);
    setTimeout(() => ctx.close().catch(() => {}), 300);
  } catch (e) { /* bỏ qua */ }
}

/**
 * Quét mã QR bằng webcam hoặc tải ảnh QR (dùng jsQR — chạy được trên mọi trình duyệt Windows/Mac/Mobile).
 */
export default function QrScannerModal({ onDetected, onClose, language = "vi", title }) {
  const txt = getReceptionText(language);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const fileRef = useRef(null);
  const doneRef = useRef(false);
  const [error, setError] = useState("");
  const [uploadError, setUploadError] = useState("");
  const [status, setStatus] = useState(txt.qrOpening);

  useEffect(() => {
    let stream = null;
    let timer = null;
    let cancelled = false;

    const stop = () => {
      if (timer) clearTimeout(timer);
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
        stream = null;
      }
    };

    const start = async () => {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setError(txt.qrNoCameraApi);
        return;
      }
      try {
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: { ideal: "environment" }, width: { ideal: 640 }, height: { ideal: 480 } },
            audio: false,
          });
        } catch (firstErr) {
          stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        }
        if (cancelled) { stop(); return; }
        const video = videoRef.current;
        if (!video) { stop(); return; }
        video.srcObject = stream;
        await video.play();
        setStatus(txt.qrGuide);

        const scan = () => {
          if (cancelled || doneRef.current) return;
          try {
            if (video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0) {
              const canvas = canvasRef.current;
              if (canvas) {
                const maxW = 640;
                const scale = video.videoWidth > maxW ? maxW / video.videoWidth : 1;
                const w = Math.floor(video.videoWidth * scale);
                const h = Math.floor(video.videoHeight * scale);
                if (canvas.width !== w) canvas.width = w;
                if (canvas.height !== h) canvas.height = h;
                const ctx = canvas.getContext("2d", { willReadFrequently: true });
                ctx.drawImage(video, 0, 0, w, h);
                const imgData = ctx.getImageData(0, 0, w, h);
                const code = jsQR(imgData.data, w, h, { inversionAttempts: "attemptBoth" });
                if (code && code.data) {
                  doneRef.current = true;
                  stop();
                  beepSuccess();
                  onDetected(code.data.trim());
                  return;
                }
              }
            }
          } catch (e) { /* bỏ qua frame lỗi */ }
          timer = setTimeout(scan, 160);
        };
        timer = setTimeout(scan, 200);
      } catch (e) {
        setError(txt.qrCameraDenied);
      }
    };

    start();
    return () => { cancelled = true; stop(); };
  }, [onDetected, txt.qrCameraDenied, txt.qrGuide, txt.qrNoCameraApi]);

  const handleFile = (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    setUploadError("");
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = canvasRef.current || document.createElement("canvas");
        const maxDim = 1000;
        const scale = Math.max(img.width, img.height) > maxDim ? maxDim / Math.max(img.width, img.height) : 1;
        const w = Math.max(1, Math.floor(img.width * scale));
        const h = Math.max(1, Math.floor(img.height * scale));
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        ctx.drawImage(img, 0, 0, w, h);
        const imgData = ctx.getImageData(0, 0, w, h);
        const code = jsQR(imgData.data, w, h, { inversionAttempts: "attemptBoth" });
        URL.revokeObjectURL(url);
        if (code && code.data) {
          doneRef.current = true;
          beepSuccess();
          onDetected(code.data.trim());
        } else {
          setUploadError(txt.qrUploadFail);
        }
      } catch (err) {
        URL.revokeObjectURL(url);
        setUploadError(txt.qrUploadFail);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setUploadError(txt.qrUploadFail);
    };
    img.src = url;
    e.target.value = "";
  };

  return (
    <div className="rc-modal-backdrop" onClick={onClose}>
      <div className="rc-modal" onClick={(e) => e.stopPropagation()}>
        <div className="rc-modal-head">
          <h4><Camera size={18} strokeWidth={2} /> {title || txt.qrTitle}</h4>
          <button type="button" className="rc-modal-close" onClick={onClose} aria-label={txt.qrClose}>
            <X size={20} strokeWidth={2} />
          </button>
        </div>
        <div className="rc-modal-body">
          <canvas ref={canvasRef} style={{ display: "none" }} />
          {error ? (
            <div className="rc-warn">
              <AlertTriangle size={16} strokeWidth={2} /> <span>{error}</span>
            </div>
          ) : (
            <>
              <div className="rc-cam-box">
                <video ref={videoRef} muted playsInline />
                <div className="rc-cam-frame" />
              </div>
              <p className="rc-cam-status">{status}</p>
            </>
          )}
          {uploadError && (
            <div className="rc-warn" style={{ marginTop: 10 }}>
              <AlertCircle size={16} strokeWidth={2} /> <span>{uploadError}</span>
            </div>
          )}
        </div>
        <div className="rc-modal-foot">
          <input ref={fileRef} type="file" accept="image/*" style={{ display: "none" }} onChange={handleFile} />
          <button type="button" className="rc-btn ghost" onClick={() => fileRef.current && fileRef.current.click()}>
            <ImageIcon size={16} strokeWidth={2} /> {txt.qrUploadBtn}
          </button>
          <button type="button" className="rc-btn ghost" onClick={onClose}>{txt.qrClose}</button>
        </div>
      </div>
    </div>
  );
}
