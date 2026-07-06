import { useState, useEffect } from 'react';
import { Search, RefreshCw } from 'lucide-react';
import { Product } from '../types';

interface ProductFormProps {
  onUpdateProductQuantity: (barcode: string, quantity: number, type: 'incoming' | 'outgoing') => void;
  products: Product[];
  autoFilledBarcode: string | null;
  onClearAutoFilledBarcode: () => void;
}

export default function ProductForm({
  onUpdateProductQuantity,
  products,
  autoFilledBarcode,
  onClearAutoFilledBarcode
}: ProductFormProps) {
  // Manual transaction states (for quick inventory update)
  const [manualBarcode, setManualBarcode] = useState('');
  const [manualQty, setManualQty] = useState<number>(1);
  const [matchedProduct, setMatchedProduct] = useState<Product | null>(null);

  // Auto-fill scanner integration
  useEffect(() => {
    if (autoFilledBarcode) {
      setManualBarcode(autoFilledBarcode);
      const existing = products.find(p => p.barcode === autoFilledBarcode);
      setMatchedProduct(existing || null);
    }
  }, [autoFilledBarcode, products]);

  const handleManualBarcodeChange = (val: string) => {
    setManualBarcode(val);
    const existing = products.find(p => p.barcode === val);
    setMatchedProduct(existing || null);
  };

  const handleManualTransaction = (type: 'incoming' | 'outgoing') => {
    if (!manualBarcode.trim() || manualQty <= 0) return;
    onUpdateProductQuantity(manualBarcode.trim(), manualQty, type);
    
    // Reset
    setManualBarcode('');
    setManualQty(1);
    setMatchedProduct(null);
    onClearAutoFilledBarcode();
  };

  return (
    <div id="product_management_container" className="grid grid-cols-1 gap-6 mb-8">
      {/* Manual Fast Stock Adjustment */}
      <div id="product_adjustment_card" className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm transition-all duration-300 hover:shadow-md">
        <div className="flex items-center gap-3 border-b border-slate-100 pb-4 mb-5">
          <div className="bg-teal-50 text-teal-600 rounded-xl p-2.5">
            <RefreshCw className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-black text-slate-800">تراکنش دستی ورود/خروج کالا</h2>
            <p className="text-[11px] text-slate-400 mt-0.5">ثبت سریع تغییرات موجودی بدون تعریف مجدد</p>
          </div>
        </div>

        <div className="space-y-4">
          
          {/* Search/Barcode Field */}
          <div>
            <label className="block text-xs font-bold text-slate-500 mb-2">جستجو یا ورود بارکد</label>
            <div className="relative">
              <input
                id="input_adjustment_barcode"
                type="text"
                value={manualBarcode}
                onChange={(e) => handleManualBarcodeChange(e.target.value)}
                className="w-full text-xs font-semibold border border-slate-200 rounded-xl pr-10 pl-4 py-3 bg-slate-50 text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-left"
                placeholder="بارکد کالا را اسکن یا وارد نمایید..."
              />
              <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-3.5" />
            </div>
          </div>

          {/* Matched Product Indicator */}
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 min-h-[92px] flex flex-col justify-center">
            {matchedProduct ? (
              <div>
                <span className="text-[10px] bg-indigo-50 text-indigo-700 font-extrabold px-2 py-0.5 rounded-md">کالای یافت‌شده:</span>
                <h4 className="text-xs font-black text-slate-800 mt-1.5">{matchedProduct.name}</h4>
                <div className="flex items-center gap-4 mt-2 text-[10px] text-slate-400 font-bold">
                  {matchedProduct.category && <span>دسته: <span className="text-slate-600">{matchedProduct.category}</span></span>}
                  <span>موجودی فعلی: <span className="text-indigo-600 font-extrabold">{matchedProduct.quantity} عدد</span></span>
                </div>
              </div>
            ) : (
              <div className="text-center">
                <p className="text-[11px] text-slate-400 font-semibold">هیچ محصول منطبقی انتخاب نشده است.</p>
                <p className="text-[9px] text-slate-300 mt-1">با اسکن بارکد، مشخصات کالا در این قسمت نمایش داده می‌شود</p>
              </div>
            )}
          </div>

          {/* Quantity to Alter */}
          <div>
            <label className="block text-xs font-bold text-slate-500 mb-2">تعداد عملیات</label>
            <input
              id="input_adjustment_quantity"
              type="number"
              min="1"
              value={manualQty}
              onChange={(e) => setManualQty(Math.max(1, Number(e.target.value)))}
              className="w-full text-xs font-semibold border border-slate-200 rounded-xl px-4 py-3 bg-slate-50 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-left"
            />
          </div>

          {/* Alter Action Buttons */}
          <div className="grid grid-cols-2 gap-4 pt-1">
            <button
              id="btn_adjust_incoming"
              onClick={() => handleManualTransaction('incoming')}
              disabled={!matchedProduct}
              className="py-3 px-4 bg-teal-600 hover:bg-teal-700 disabled:bg-slate-100 disabled:text-slate-400 text-white rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-all shadow-sm"
            >
              <span>+ ورود به انبار</span>
            </button>
            <button
              id="btn_adjust_outgoing"
              onClick={() => handleManualTransaction('outgoing')}
              disabled={!matchedProduct || matchedProduct.quantity < manualQty}
              className="py-3 px-4 bg-rose-600 hover:bg-rose-700 disabled:bg-slate-100 disabled:text-slate-400 text-white rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-all shadow-sm"
            >
              <span>- ترخیص از انبار</span>
            </button>
          </div>
          
          {matchedProduct && matchedProduct.quantity < manualQty && (
            <p className="text-[9px] text-rose-500 font-semibold text-center mt-1">
              ⚠ موجودی کالا برای ترخیص {manualQty} عدد کافی نیست.
            </p>
          )}

        </div>
      </div>
    </div>
  );
}
