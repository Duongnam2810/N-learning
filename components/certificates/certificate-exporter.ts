"use client";

import type { CertificateRecord } from "@/types/database";
import { jsPDF } from "jspdf";
import QRCode from "qrcode";

const CERT_W = 1600;
const CERT_H = 1131;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (e) => reject(e);
    img.src = src;
  });
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
): number {
  const words = text.split(/\s+/);
  let line = "";
  let curY = y;
  for (let i = 0; i < words.length; i++) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, curY);
      line = words[i];
      curY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) ctx.fillText(line, x, curY);
  return curY;
}

export async function renderCertificateCanvas(cert: CertificateRecord): Promise<HTMLCanvasElement> {
  const canvas = document.createElement("canvas");
  canvas.width = CERT_W;
  canvas.height = CERT_H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Không khởi tạo được Canvas");

  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://n-learning.edu.vn";
  const verifyUrl = `${origin}/verify/${encodeURIComponent(cert.verification_code)}`;
  const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
    width: 220,
    margin: 1,
    color: { dark: "#0f172a", light: "#ffffff" },
  });
  const qrImg = await loadImage(qrDataUrl);

  // Background paper
  const grad = ctx.createLinearGradient(0, 0, CERT_W, CERT_H);
  grad.addColorStop(0, "#f8fafc");
  grad.addColorStop(0.5, "#ffffff");
  grad.addColorStop(1, "#eff6ff");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CERT_W, CERT_H);

  // Outer navy border + inner gold accent border
  ctx.strokeStyle = "#1e3a8a";
  ctx.lineWidth = 18;
  ctx.strokeRect(42, 42, CERT_W - 84, CERT_H - 84);

  ctx.strokeStyle = "#d97706";
  ctx.lineWidth = 4;
  ctx.strokeRect(66, 66, CERT_W - 132, CERT_H - 132);

  // Top header ribbon
  ctx.fillStyle = "#1d4ed8";
  ctx.font = "bold 28px 'Be Vietnam Pro', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(cert.school_name.toUpperCase(), CERT_W / 2, 145);

  ctx.fillStyle = "#64748b";
  ctx.font = "600 20px 'Be Vietnam Pro', system-ui, sans-serif";
  ctx.fillText("NỀN TẢNG HỌC LIỆU TỰ HỌC TIN HỌC THCS — N-LEARNING", CERT_W / 2, 185);

  // Gold divider
  ctx.strokeStyle = "#d97706";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(CERT_W / 2 - 180, 215);
  ctx.lineTo(CERT_W / 2 + 180, 215);
  ctx.stroke();

  // Main title
  ctx.fillStyle = "#0f172a";
  ctx.font = "bold 56px 'Be Vietnam Pro', system-ui, sans-serif";
  ctx.fillText("CHỨNG NHẬN HOÀN THÀNH KHÓA HỌC", CERT_W / 2, 305);

  ctx.fillStyle = "#475569";
  ctx.font = "italic 26px 'Be Vietnam Pro', system-ui, sans-serif";
  ctx.fillText("Trân trọng chứng nhận học sinh", CERT_W / 2, 375);

  // Student Full Name
  ctx.fillStyle = "#1d4ed8";
  ctx.font = "bold 66px 'Be Vietnam Pro', system-ui, sans-serif";
  ctx.fillText(cert.student_full_name, CERT_W / 2, 468);

  // Underline under student name
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(CERT_W / 2 - 340, 495);
  ctx.lineTo(CERT_W / 2 + 340, 495);
  ctx.stroke();

  // Course completion statement
  ctx.fillStyle = "#334155";
  ctx.font = "500 26px 'Be Vietnam Pro', system-ui, sans-serif";
  ctx.fillText("Đã hoàn thành xuất sắc chương trình tự học khóa", CERT_W / 2, 558);

  ctx.fillStyle = "#0f172a";
  ctx.font = "bold 40px 'Be Vietnam Pro', system-ui, sans-serif";
  const afterTitleY = wrapText(ctx, cert.course_title, CERT_W / 2, 622, 1220, 52);

  // Pillar & achievement metrics
  ctx.fillStyle = "#0369a1";
  ctx.font = "600 23px 'Be Vietnam Pro', system-ui, sans-serif";
  ctx.fillText(
    `Chuyên mục: ${cert.pillar_name}   •   Hoàn thành bài học: ${cert.completion_percent}%   •   Điểm Test cuối khóa: ${cert.final_test_score}%`,
    CERT_W / 2,
    afterTitleY + 58,
  );

  // Footer left: Issue Date & Verification Code
  const issueDate = new Date(cert.issued_at).toLocaleDateString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });

  ctx.textAlign = "left";
  ctx.fillStyle = "#475569";
  ctx.font = "500 20px 'Be Vietnam Pro', system-ui, sans-serif";
  ctx.fillText(`Ngày cấp: ${issueDate}`, 130, 885);
  ctx.fillText(`Mã xác thực: ${cert.verification_code}`, 130, 922);
  ctx.fillStyle = "#64748b";
  ctx.font = "400 17px 'Be Vietnam Pro', system-ui, sans-serif";
  ctx.fillText("Quét mã QR để kiểm tra tính xác thực trực tuyến", 130, 958);

  // Footer center: Issuer signature block
  ctx.textAlign = "center";
  ctx.fillStyle = "#0f172a";
  ctx.font = "bold 24px 'Be Vietnam Pro', system-ui, sans-serif";
  ctx.fillText("ĐẠI DIỆN ĐƠN VỊ CẤP CHỨNG NHẬN", CERT_W / 2, 860);

  ctx.strokeStyle = "#94a3b8";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(CERT_W / 2 - 170, 935);
  ctx.lineTo(CERT_W / 2 + 170, 935);
  ctx.stroke();

  ctx.fillStyle = "#1e3a8a";
  ctx.font = "bold 24px 'Be Vietnam Pro', system-ui, sans-serif";
  ctx.fillText(cert.issuer_name, CERT_W / 2, 975);

  // Footer right: QR Box
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(CERT_W - 310, 795, 190, 190);
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 2;
  ctx.strokeRect(CERT_W - 310, 795, 190, 190);
  ctx.drawImage(qrImg, CERT_W - 302, 803, 174, 174);

  return canvas;
}

export async function downloadCertificatePng(cert: CertificateRecord) {
  const canvas = await renderCertificateCanvas(cert);
  const url = canvas.toDataURL("image/png");
  const a = document.createElement("a");
  a.href = url;
  a.download = `chung-chi-${cert.verification_code}.png`;
  a.click();
}

export async function downloadCertificatePdf(cert: CertificateRecord) {
  const canvas = await renderCertificateCanvas(cert);
  const imgData = canvas.toDataURL("image/png");
  const pdf = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: "a4",
  });
  pdf.addImage(imgData, "PNG", 0, 0, 297, 210);
  pdf.save(`chung-chi-${cert.verification_code}.pdf`);
}
