import React, {useEffect, useRef, useState} from 'react';
import QRCode from 'qrcode';
import {AlertCircle} from 'lucide-react';
import {generatePromptPayPayload, validatePromptPayId} from '../utils/promptpay';

interface PromptPayQrProps {
  promptPayId: string;
  amount: number;
  size?: number;
}

export const PromptPayQr: React.FC<PromptPayQrProps> = ({
  promptPayId,
  amount,
  size = 210,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [error, setError] = useState<string | null>(null);

  const validation = validatePromptPayId(promptPayId);
  const payload = validation.valid ? generatePromptPayPayload(promptPayId, amount) : '';

  useEffect(() => {
    if (!validation.valid || !payload || !canvasRef.current) {
      return;
    }
    setError(null);
    QRCode.toCanvas(
      canvasRef.current,
      payload,
      {
        width: size,
        margin: 2,
        color: {
          dark: '#1A1D1F',
          light: '#FFFFFF',
        },
        errorCorrectionLevel: 'M',
      },
      (err) => {
        if (err) {
          setError('ไม่สามารถสร้าง QR Code ได้');
        }
      },
    );
  }, [payload, size, validation.valid]);

  if (!validation.valid) {
    return (
      <div className="flex flex-col items-center justify-center p-6 rounded-2xl bg-amber-50 border border-amber-200 text-center max-w-xs mx-auto">
        <AlertCircle className="w-8 h-8 text-amber-600 mb-2" />
        <p className="text-sm font-semibold text-amber-900">ยังไม่ได้ตั้งค่าพร้อมเพย์ที่ถูกต้อง</p>
        <p className="text-xs text-amber-700 mt-1">
          กรุณาไปที่หน้า "ตั้งค่า" เพื่อระบุเบอร์มือถือ 10 หลัก หรือเลขผู้เสียภาษี 13 หลัก
        </p>
      </div>
    );
  }

  return (
    <div className="inline-flex flex-col items-center bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
      {/* Thai QR Payment Header */}
      <div className="w-full bg-[#00883D] px-4 py-1.5 flex items-center justify-center gap-2">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="4" fill="#FFFFFF" />
          <path d="M6 6H10V10H6V6ZM14 6H18V10H14V6ZM6 14H10V18H6V14Z" fill="#00883D" />
          <rect x="14" y="14" width="4" height="4" fill="#00B14F" />
        </svg>
        <span className="font-display text-xs font-bold tracking-wider text-white">
          POS-7 QR PAYMENT : พร้อมเพย์
        </span>
      </div>

      <div className="p-2.5 bg-white relative">
        {error ? (
          <div className="flex h-[min(190px,52vw,27dvh)] w-[min(190px,52vw,27dvh)] items-center justify-center text-center text-xs text-red-600">
            {error}
          </div>
        ) : (
          <canvas ref={canvasRef} className="block h-auto max-w-full rounded-lg" style={{width: `min(${size}px, 52vw, 27dvh)`}} />
        )}
      </div>
    </div>
  );
};
