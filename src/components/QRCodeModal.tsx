import { useEffect, useRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { X, Printer, Info } from 'lucide-react';
import { Product } from '../types';

interface QRCodeModalProps {
  product: Product | null;
  onClose: () => void;
}

export default function QRCodeModal({ product, onClose }: QRCodeModalProps) {
  const printRef = useRef<HTMLDivElement>(null);

  // Close modal on escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  if (!product) return null;

  const handlePrint = () => {
    // Elegant way to print only the QR card:
    // We append a stylesheet to make everything except our ref container hidden during print
    const style = document.createElement('style');
    style.id = 'qr-print-style';
    style.innerHTML = `
      @media print {
        body * {
          visibility: hidden !important;
        }
        #printable-qr-label, #printable-qr-label * {
          visibility: visible !important;
        }
        #printable-qr-label {
          position: absolute;
          left: 50% !important;
          top: 40% !important;
          transform: translate(-50%, -50%) !important;
          width: 100% !important;
          max-width: 320px !important;
          border: none !important;
          box-shadow: none !important;
          padding: 0 !important;
          margin: 0 !important;
          background: white !important;
          text-align: center !important;
        }
      }
    `;
    document.head.appendChild(style);

    // Call browser's native print
    window.print();

    // Clean up the style tag after print window closed
    setTimeout(() => {
      const existingStyle = document.getElementById('qr-print-style');
      if (existingStyle) {
        existingStyle.remove();
      }
    }, 1000);
  };

  return (
    <div 
      className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fadeIn"
      dir="rtl"
    >
      <div 
        className="bg-white rounded-3xl w-full max-w-md shadow-xl border border-slate-100 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-2">
            <span className="text-sm font-black text-slate-800">چاپ برچسب بارکد (QR Code)</span>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-6 flex flex-col items-center">
          
          {/* Printable Label Section */}
          <div 
            id="printable-qr-label"
            ref={printRef}
            className="bg-white border-2 border-dashed border-slate-200 rounded-2xl p-6 w-full max-w-[280px] flex flex-col items-center justify-center text-center shadow-sm"
          >
            {/* Business Logo / Name Placeholder */}
            <div className="mb-2 text-[10px] font-black tracking-widest text-slate-400 uppercase">
              انبارداری هوشمند
            </div>

            {/* Product Name */}
            <h3 className="text-xs font-black text-slate-800 line-clamp-2 max-w-[220px] mb-4">
              {product.name}
            </h3>

            {/* QR Code SVG component */}
            <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100 mb-4 inline-block">
              <QRCodeSVG 
                value={product.barcode}
                size={140}
                level="H"
                includeMargin={true}
              />
            </div>

            {/* Barcode Value Text */}
            <div className="font-mono text-[11px] font-bold text-slate-500 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-100">
              {product.barcode}
            </div>

            {product.category && (
              <span className="mt-2 text-[9px] bg-indigo-50 text-indigo-700 font-extrabold px-2 py-0.5 rounded-full">
                {product.category}
              </span>
            )}
          </div>

          <div className="mt-5 w-full bg-slate-50 border border-slate-100 rounded-2xl p-4 flex gap-2.5 text-[11px] text-slate-500 leading-relaxed font-semibold">
            <Info className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
            <p>
              برچسب بارکد بالا با کیفیت بالا و مناسب برای چاپگرهای لیبل‌زن حرارتی و پرینترهای معمولی طراحی شده است.
            </p>
          </div>
        </div>

        {/* Footer actions */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex gap-3">
          <button
            onClick={handlePrint}
            className="flex-grow py-3 px-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black flex items-center justify-center gap-2 transition-all shadow-sm shadow-indigo-100"
          >
            <Printer className="w-4 h-4" />
            <span>پرینت برچسب کالا</span>
          </button>
          
          <button
            onClick={onClose}
            className="py-3 px-4 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-black transition-all"
          >
            بستن
          </button>
        </div>

      </div>
    </div>
  );
}
