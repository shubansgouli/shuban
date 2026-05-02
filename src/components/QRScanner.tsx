import React, { useEffect, useRef } from "react";
import { Html5QrcodeScanner } from "html5-qrcode";
import { X } from "lucide-react";

interface QRScannerProps {
  onScanSuccess: (decodedText: string) => void;
  onClose: () => void;
}

export default function QRScanner({ onScanSuccess, onClose }: QRScannerProps) {
  const scannerRef = useRef<Html5QrcodeScanner | null>(null);

  useEffect(() => {
    const scanner = new Html5QrcodeScanner(
      "reader",
      { 
        fps: 10, 
        qrbox: { width: 250, height: 250 },
        aspectRatio: 1.0
      },
      /* verbose= */ false
    );

    scanner.render(
      (decodedText) => {
        scanner.clear();
        onScanSuccess(decodedText);
      },
      (error) => {
        // Silently ignore scan errors (they happen every frame if no QR is found)
      }
    );

    scannerRef.current = scanner;

    return () => {
      if (scannerRef.current) {
        scannerRef.current.clear().catch(err => console.error("Failed to clear scanner", err));
      }
    };
  }, [onScanSuccess]);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
      <div className="absolute inset-0 bg-black/90 backdrop-blur-xl" onClick={onClose} />
      
      <div className="relative w-full max-w-lg bg-bg-sidebar border border-white/10 rounded-[2.5rem] shadow-2xl overflow-hidden">
        <div className="p-8 border-b border-white/5 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-black text-text-primary tracking-tight">Clinical Scan</h2>
            <p className="text-sm text-text-muted mt-1 font-medium italic">Align patient QR code within frame</p>
          </div>
          <button 
            onClick={onClose}
            className="p-3 bg-white/5 rounded-xl text-text-muted hover:text-white transition-all border border-white/5"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        <div className="p-8">
          <div id="reader" className="overflow-hidden rounded-3xl border-2 border-dashed border-white/10 bg-black/40 aspect-square" />
        </div>

        <div className="p-8 bg-white/[0.02] border-t border-white/5 text-center">
          <p className="text-[10px] font-black text-text-muted uppercase tracking-[0.3em] opacity-60">
            Biometric verification in progress
          </p>
        </div>
      </div>
    </div>
  );
}
