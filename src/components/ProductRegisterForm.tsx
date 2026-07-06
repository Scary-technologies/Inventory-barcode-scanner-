import { useState, useEffect } from 'react';
import { PlusCircle, Save, Tag, Package, Check, Info } from 'lucide-react';
import { Product } from '../types';

interface ProductRegisterFormProps {
  onAddProduct: (productData: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>) => void;
  products: Product[];
  autoFilledBarcode: string | null;
  onClearAutoFilledBarcode: () => void;
  isSerialMode: boolean;
  setIsSerialMode: (val: boolean) => void;
}

interface ScannedSerialItem {
  barcode: string;
  timestamp: string;
}

export default function ProductRegisterForm({
  onAddProduct,
  products,
  autoFilledBarcode,
  onClearAutoFilledBarcode,
  isSerialMode,
  setIsSerialMode
}: ProductRegisterFormProps) {
  const [barcode, setBarcode] = useState('');
  const [name, setName] = useState('');
  const [isNewProduct, setIsNewProduct] = useState(true);
  
  // Continuous Serial Mode States
  const [defaultQty, setDefaultQty] = useState<number>(1);
  const [scannedSerials, setScannedSerials] = useState<ScannedSerialItem[]>([]);
  const [sessionSuccessMsg, setSessionSuccessMsg] = useState<string | null>(null);

  // Play audio beep on successful auto-register
  const playSuccessBeep = () => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(987.77, ctx.currentTime); // B5 note - clean and high
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      
      osc.start();
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.2);
      osc.stop(ctx.currentTime + 0.2);
    } catch (e) {
      console.warn("Audio context not initialized", e);
    }
  };

  // Sync barcode with scanner input and handle continuous mode auto-registration
  useEffect(() => {
    if (autoFilledBarcode) {
      const trimmedBarcode = autoFilledBarcode.trim();
      
      if (isSerialMode) {
        // Continuous Serial Mode Auto-registration
        if (!name.trim()) {
          // If title/model name is empty, we can't register yet. Stop and ask user.
          setBarcode(trimmedBarcode);
          setSessionSuccessMsg('⚠ لطفا ابتدا نام مدل یا عنوان کالا را وارد کنید تا سریال اسکن‌شده ثبت شود.');
          return;
        }

        // Add product directly!
        onAddProduct({
          barcode: trimmedBarcode,
          name: name.trim(),
          quantity: defaultQty
        });

        // Add to the local session scans list
        const newItem: ScannedSerialItem = {
          barcode: trimmedBarcode,
          timestamp: new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
        };
        setScannedSerials(prev => [newItem, ...prev]);
        setSessionSuccessMsg(`✓ سریال "${trimmedBarcode}" ثبت شد.`);
        
        // Clear success message after 4 seconds
        const timer = setTimeout(() => setSessionSuccessMsg(null), 4000);
        
        // Play beep sound
        playSuccessBeep();

        // Prepare for the next scan immediately
        setBarcode('');
        onClearAutoFilledBarcode();

        return () => clearTimeout(timer);
      } else {
        // Normal Registration mode
        setBarcode(trimmedBarcode);
        const existing = products.find(p => p.barcode === trimmedBarcode);
        if (existing) {
          setIsNewProduct(false);
          setName(existing.name);
        } else {
          setIsNewProduct(true);
          setName('');
        }
      }
    }
  }, [autoFilledBarcode, isSerialMode, name, defaultQty, products, onAddProduct, onClearAutoFilledBarcode]);

  // Handle manual input change
  const handleBarcodeChange = (val: string) => {
    setBarcode(val);
    const existing = products.find(p => p.barcode === val);
    if (existing) {
      setIsNewProduct(false);
      setName(existing.name);
    } else {
      setIsNewProduct(true);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!barcode.trim() || !name.trim()) return;

    onAddProduct({
      barcode: barcode.trim(),
      name: name.trim(),
      quantity: isSerialMode ? defaultQty : 0
    });

    if (isSerialMode) {
      const newItem: ScannedSerialItem = {
        barcode: barcode.trim(),
        timestamp: new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      };
      setScannedSerials(prev => [newItem, ...prev]);
      setSessionSuccessMsg(`✓ سریال دستی "${barcode.trim()}" ثبت شد.`);
      playSuccessBeep();
    } else {
      setSessionSuccessMsg(`✓ محصول "${name.trim()}" با موفقیت ذخیره شد.`);
      setName('');
    }

    // Reset barcode field but keep name if serial mode is active
    setBarcode('');
    if (!isSerialMode) {
      setIsNewProduct(true);
    }
    onClearAutoFilledBarcode();
  };

  const clearSessionSerials = () => {
    setScannedSerials([]);
    setSessionSuccessMsg(null);
  };

  return (
    <div id="product_register_card" className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm transition-all duration-300 hover:shadow-md">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4 mb-5">
        <div className="flex items-center gap-3">
          <div className="bg-indigo-50 text-indigo-600 rounded-xl p-2.5">
            <PlusCircle className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-black text-slate-800">تعریف سریع محصول جدید در سامانه</h2>
            <p className="text-[11px] text-slate-400 mt-0.5">ثبت بارکد اسکن شده و تعیین عنوان کالا</p>
          </div>
        </div>

        {/* Continuous Serial Mode Toggle */}
        <div className="flex items-center gap-2.5 bg-indigo-50/50 hover:bg-indigo-50 px-3 py-2 rounded-xl border border-indigo-100/40 transition-colors self-start">
          <input
            id="toggle_serial_mode"
            type="checkbox"
            checked={isSerialMode}
            onChange={(e) => {
              setIsSerialMode(e.target.checked);
              setSessionSuccessMsg(null);
            }}
            className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500/30 accent-indigo-600 cursor-pointer"
          />
          <label htmlFor="toggle_serial_mode" className="text-[11px] font-black text-indigo-950 cursor-pointer select-none">
            ثبت پی‌در‌پی سریالی (عنوان مشترک)
          </label>
        </div>
      </div>

      {isSerialMode && (
        <div className="mb-4 bg-amber-50/60 border border-amber-100 rounded-xl p-3.5 text-[11px] text-amber-900 leading-relaxed">
          <div className="flex gap-2 items-start font-bold">
            <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <span className="text-amber-800">راهنمای حالت پی‌در‌پی سریالی:</span>
              <p className="font-medium mt-1 text-slate-600">
                در این وضعیت، نام مدل را در کادر زیر ثابت نگه می‌دارید؛ سپس دوربین را فعال کرده و سریال محصولات را یکی پس از دیگری اسکن کنید. سیستم بدون توقف، تمام بارکدهای اسکن شده را با همین نام به سیستم اضافه می‌کند.
              </p>
            </div>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Product Name Field (We place it FIRST in serial mode or make it prominent because they write model name first!) */}
        <div>
          <label className="block text-xs font-bold text-slate-500 mb-2">نام یا عنوان مشترک مدل</label>
          <div className="relative">
            <input
              id="input_product_name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={`w-full text-xs font-semibold border rounded-xl pr-10 pl-4 py-3 bg-slate-50 text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all ${
                isSerialMode && name ? 'border-indigo-200 ring-2 ring-indigo-500/5 bg-indigo-50/10' : 'border-slate-200'
              }`}
              placeholder="مثال: گوشی شیائومی ردمی نوت ۱۳"
              required
            />
            <Package className="w-4 h-4 text-slate-400 absolute right-3.5 top-3.5" />
          </div>
          {isSerialMode && name && (
            <p className="text-[10px] text-indigo-600 font-extrabold mt-1.5">
              📍 عنوان مدل ثابت شد. هر اسکن جدید به عنوان سریال این مدل ثبت می‌شود.
            </p>
          )}
        </div>

        {/* Barcode Field */}
        <div>
          <label className="block text-xs font-bold text-slate-500 mb-2">
            {isSerialMode ? 'بارکد / سریال اختصاصی قطعه' : 'بارکد کالا (اسکن یا تایپ دستی)'}
          </label>
          <div className="relative">
            <input
              id="input_product_barcode"
              type="text"
              value={barcode}
              onChange={(e) => handleBarcodeChange(e.target.value)}
              className="w-full text-xs font-semibold border border-slate-200 rounded-xl pr-10 pl-4 py-3 bg-slate-50 text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-left"
              placeholder={isSerialMode ? "بارکد سریال کالا را اینجا وارد کنید یا اسکن کنید" : "مثال: 6260123456789"}
              required={!isSerialMode}
            />
            <Tag className="w-4 h-4 text-slate-400 absolute right-3.5 top-3.5" />
          </div>
          {autoFilledBarcode && !isSerialMode && (
            <p className="text-[10px] text-emerald-600 font-bold mt-1.5 flex items-center gap-1">
              <span>✓ بارکد اسکن شده از دوربین جایگذاری شد</span>
            </p>
          )}
          {!isNewProduct && barcode && !isSerialMode && (
            <p className="text-[10px] text-amber-600 font-bold mt-1.5">
              ⚠ این بارکد از قبل ثبت شده است. ثبت مجدد باعث جایگزینی خواهد شد.
            </p>
          )}
        </div>

        {/* Dynamic Quantity for Serials (Visible in serial mode) */}
        {isSerialMode && (
          <div>
            <label className="block text-xs font-bold text-slate-500 mb-2">موجودی پیش‌فرض برای هر سریال</label>
            <div className="relative">
              <input
                type="number"
                min="1"
                value={defaultQty}
                onChange={(e) => setDefaultQty(Math.max(1, Number(e.target.value)))}
                className="w-full text-xs font-semibold border border-slate-200 rounded-xl px-4 py-3 bg-slate-50 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-left"
                required
              />
            </div>
          </div>
        )}

        {/* Success/Status message */}
        {sessionSuccessMsg && (
          <div className="p-3 bg-emerald-50 text-emerald-800 border border-emerald-100 rounded-xl text-xs font-black flex items-center gap-2 animate-fadeIn">
            <Check className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{sessionSuccessMsg}</span>
          </div>
        )}

        {/* Action Button */}
        <button
          id="btn_submit_product"
          type="submit"
          className="w-full mt-2 py-3 px-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black flex items-center justify-center gap-2 transition-all shadow-sm shadow-indigo-100"
        >
          <Save className="w-4 h-4" />
          <span>{isSerialMode ? 'ثبت و ذخیره این سریال دستی' : 'ثبت و ذخیره کالا در دیتابیس'}</span>
        </button>
      </form>

      {/* Session scanned list (Visible only in serial mode) */}
      {isSerialMode && scannedSerials.length > 0 && (
        <div className="mt-6 pt-5 border-t border-slate-100 animate-fadeIn">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-black text-slate-700">سریال‌های ثبت شده در این نشست ({scannedSerials.length} دانه)</span>
            <button
              type="button"
              onClick={clearSessionSerials}
              className="text-[10px] font-bold text-rose-500 hover:text-rose-600 transition-colors"
            >
              پاک کردن لیست
            </button>
          </div>
          <div className="max-h-40 overflow-y-auto border border-slate-100 rounded-xl divide-y divide-slate-50 bg-slate-50/30">
            {scannedSerials.map((item, idx) => (
              <div key={idx} className="p-2.5 flex items-center justify-between text-xs">
                <span className="font-mono text-slate-700 font-bold select-all">{item.barcode}</span>
                <span className="text-[10px] text-slate-400 font-semibold">{item.timestamp}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
