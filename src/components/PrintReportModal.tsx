import { useEffect, useRef } from 'react';
import { X, Printer, FileText, Info } from 'lucide-react';
import { Product } from '../types';

interface PrintReportModalProps {
  filteredProducts: Product[];
  onClose: () => void;
  categoryFilter: string;
  stockFilter: string;
  searchQuery: string;
}

export default function PrintReportModal({
  filteredProducts,
  onClose,
  categoryFilter,
  stockFilter,
  searchQuery,
}: PrintReportModalProps) {
  const printAreaRef = useRef<HTMLDivElement>(null);

  // Close modal on escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  // Calculations for report summary
  const totalUniqueProducts = filteredProducts.length;
  const totalPhysicalQuantity = filteredProducts.reduce((sum, p) => sum + p.quantity, 0);
  const totalMonetaryValue = filteredProducts.reduce((sum, p) => sum + (p.price ? p.price * p.quantity : 0), 0);
  const outOfStockCount = filteredProducts.filter(p => p.quantity === 0).length;
  const lowStockCount = filteredProducts.filter(p => p.quantity > 0 && p.quantity <= 10).length;

  const handlePrint = () => {
    // Inject dedicated styling to hide everything else on print
    const style = document.createElement('style');
    style.id = 'report-print-style';
    style.innerHTML = `
      @media print {
        body * {
          visibility: hidden !important;
        }
        #printable-inventory-report, #printable-inventory-report * {
          visibility: visible !important;
        }
        #printable-inventory-report {
          position: absolute !important;
          left: 0 !important;
          top: 0 !important;
          width: 100% !important;
          background: white !important;
          color: black !important;
          margin: 0 !important;
          padding: 10mm !important;
          box-shadow: none !important;
          border: none !important;
        }
        /* Ensure table borders and zebra striping render correctly when printed to PDF */
        table {
          border-collapse: collapse !important;
          width: 100% !important;
        }
        th, td {
          border: 1px solid #cbd5e1 !important;
          padding: 8px 10px !important;
          font-size: 11px !important;
        }
        th {
          background-color: #f1f5f9 !important;
          color: #0f172a !important;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        .print-no-break {
          page-break-inside: avoid !important;
        }
      }
    `;
    document.head.appendChild(style);

    window.print();

    // Clean up style tag shortly after
    setTimeout(() => {
      const existingStyle = document.getElementById('report-print-style');
      if (existingStyle) {
        existingStyle.remove();
      }
    }, 1000);
  };

  // Get current Jalaali date formatting approximation
  const todayPersian = new Date().toLocaleDateString('fa-IR', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  return (
    <div 
      className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fadeIn overflow-y-auto"
      onClick={onClose}
    >
      <div 
        className="bg-slate-100 rounded-3xl w-full max-w-5xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col my-8"
        onClick={(e) => e.stopPropagation()}
        dir="rtl"
      >
        {/* Modal Top Header Bar */}
        <div className="flex items-center justify-between px-6 py-4 bg-white border-b border-slate-200">
          <div className="flex items-center gap-3">
            <div className="bg-indigo-50 text-indigo-600 rounded-xl p-2">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-black text-slate-800">گزارشگیری و نسخه چاپی موجودی انبار</h2>
              <p className="text-[11px] text-slate-400 mt-0.5">پیش‌نمایش سند خروجی با فرمت استاندارد PDF</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Main Workspace split */}
        <div className="grid grid-cols-1 lg:grid-cols-4 overflow-hidden h-full max-h-[70vh]">
          
          {/* Right sidebar: settings / statistics summary in modal view */}
          <div className="p-6 bg-slate-50 border-l border-slate-200 space-y-5 lg:col-span-1 overflow-y-auto">
            <div className="bg-white border border-slate-200/60 rounded-2xl p-4">
              <h3 className="text-xs font-black text-slate-800 mb-3 flex items-center gap-2">
                <Info className="w-4 h-4 text-indigo-500" />
                <span>خلاصه گزارش فیلتر شده</span>
              </h3>
              
              <div className="space-y-3 text-xs">
                <div className="flex justify-between items-center py-1.5 border-b border-slate-100">
                  <span className="text-slate-400 font-bold">تعداد کل کالاها</span>
                  <span className="font-extrabold text-slate-700 font-mono">{totalUniqueProducts} قلم</span>
                </div>
                <div className="flex justify-between items-center py-1.5 border-b border-slate-100">
                  <span className="text-slate-400 font-bold">مجموع موجودی فیزیکی</span>
                  <span className="font-extrabold text-slate-700 font-mono">{totalPhysicalQuantity} عدد</span>
                </div>
                <div className="flex justify-between items-center py-1.5 border-b border-slate-100">
                  <span className="text-slate-400 font-bold">ارزش تقریبی کل انبار</span>
                  <span className="font-extrabold text-indigo-600 font-mono">{totalMonetaryValue.toLocaleString('fa-IR')} تومان</span>
                </div>
                <div className="flex justify-between items-center py-1.5 border-b border-slate-100">
                  <span className="text-slate-400 font-bold">کالاهای ناموجود</span>
                  <span className="font-extrabold text-rose-600 font-mono">{outOfStockCount} مورد</span>
                </div>
                <div className="flex justify-between items-center py-1.5">
                  <span className="text-slate-400 font-bold">رو به اتمام (کمتر از ۱۰)</span>
                  <span className="font-extrabold text-amber-600 font-mono">{lowStockCount} مورد</span>
                </div>
              </div>
            </div>

            {/* Print advice info card */}
            <div className="bg-indigo-50/50 border border-indigo-100 rounded-2xl p-4 space-y-2 text-[11px] text-slate-600 leading-relaxed font-semibold">
              <span className="text-indigo-800 font-bold block mb-1">💡 راهنمای خروجی PDF:</span>
              <p>
                پس از کلیک بر روی دکمه «چاپ و دریافت فایل گزارش»، پنجره پرینتر مرورگر باز خواهد شد.
              </p>
              <p>
                جهت ذخیره به صورت فایل دیجیتال، گزینه <span className="text-indigo-700 font-bold">Save as PDF</span> یا <span className="text-indigo-700 font-bold">Microsoft Print to PDF</span> را انتخاب کنید.
              </p>
              <p>
                جهت قرارگیری کادر و خطوط جدول به صورت کامل، مطمئن شوید گزینه <span className="text-indigo-700 font-bold">Background graphics</span> فعال باشد.
              </p>
            </div>
          </div>

          {/* Left space: Large scrollable sheet with actual design layout preview */}
          <div className="p-6 lg:col-span-3 overflow-y-auto bg-slate-200/50 flex justify-center">
            
            {/* The Document Sheet */}
            <div 
              id="printable-inventory-report"
              ref={printAreaRef}
              className="bg-white border border-slate-300 w-full max-w-[210mm] min-h-[297mm] p-8 md:p-12 shadow-md rounded-lg flex flex-col justify-between"
              style={{ contentVisibility: 'auto' }}
            >
              
              {/* Report Header */}
              <div>
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b-2 border-slate-800 pb-5 mb-6">
                  {/* Title & Organization Name */}
                  <div className="space-y-1">
                    <h1 className="text-lg md:text-xl font-black text-slate-900 tracking-tight">گزارش ادواری و وضعیت موجودی انبار</h1>
                    <p className="text-xs text-slate-400 font-extrabold">سامانه یکپارچه مدیریت بارکد و کالا (نسخه چاپی رسمی)</p>
                  </div>
                  
                  {/* System Stamp Placeholder / Metadata block */}
                  <div className="text-left font-mono text-[10px] text-slate-500 space-y-1 border-r-2 sm:border-r-0 sm:border-l-2 border-indigo-600 pr-3 sm:pr-0 sm:pl-3">
                    <div className="flex items-center gap-1 justify-end">
                      <span className="font-sans font-bold text-slate-400">تاریخ گزارش:</span>
                      <span className="font-extrabold text-slate-800">{todayPersian}</span>
                    </div>
                    <div className="flex items-center gap-1 justify-end">
                      <span className="font-sans font-bold text-slate-400">فیلتر گروه کالا:</span>
                      <span className="font-extrabold text-slate-800 font-sans">{categoryFilter || 'همه دسته‌ها'}</span>
                    </div>
                    <div className="flex items-center gap-1 justify-end">
                      <span className="font-sans font-bold text-slate-400">وضعیت موجودی:</span>
                      <span className="font-extrabold text-slate-800 font-sans">
                        {stockFilter === 'all' ? 'کل اقلام' : stockFilter === 'low' ? 'رو به اتمام' : 'فقط ناموجود'}
                      </span>
                    </div>
                    {searchQuery && (
                      <div className="flex items-center gap-1 justify-end">
                        <span className="font-sans font-bold text-slate-400">جستجوی عبارت:</span>
                        <span className="font-extrabold text-indigo-600 font-sans">«{searchQuery}»</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* KPI Summary Block for Printing */}
                <div className="grid grid-cols-4 gap-4 mb-6 text-right">
                  <div className="border border-slate-200 rounded-xl p-3 bg-slate-50/50">
                    <span className="block text-[10px] text-slate-400 font-bold mb-1">کل تنوع اقلام</span>
                    <span className="text-sm font-black text-slate-800 font-mono">{totalUniqueProducts}</span> <span className="text-[10px] text-slate-500 font-bold">کالا</span>
                  </div>
                  <div className="border border-slate-200 rounded-xl p-3 bg-slate-50/50">
                    <span className="block text-[10px] text-slate-400 font-bold mb-1">مجموع شمارش کالاها</span>
                    <span className="text-sm font-black text-slate-800 font-mono">{totalPhysicalQuantity}</span> <span className="text-[10px] text-slate-500 font-bold">واحد</span>
                  </div>
                  <div className="border border-slate-200 rounded-xl p-3 bg-slate-50/50">
                    <span className="block text-[10px] text-slate-400 font-bold mb-1">ارزش ریالی فیلتر شده</span>
                    <span className="text-sm font-black text-indigo-600 font-mono">{totalMonetaryValue.toLocaleString('fa-IR')}</span> <span className="text-[10px] text-slate-500 font-bold">تومان</span>
                  </div>
                  <div className="border border-slate-200 rounded-xl p-3 bg-slate-50/50">
                    <span className="block text-[10px] text-slate-400 font-bold mb-1">بحران اتمام موجودی</span>
                    <span className="text-sm font-black text-rose-600 font-mono">{outOfStockCount + lowStockCount}</span> <span className="text-[10px] text-slate-500 font-bold">مورد</span>
                  </div>
                </div>

                {/* Printable Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-right border-collapse text-[11px] border border-slate-200">
                    <thead>
                      <tr className="bg-slate-100 text-slate-800 font-black border-b border-slate-300">
                        <th className="p-2.5 border border-slate-200 text-center w-12">ردیف</th>
                        <th className="p-2.5 border border-slate-200">بارکد محصول</th>
                        <th className="p-2.5 border border-slate-200">نام کالا / مشخصات فنی</th>
                        <th className="p-2.5 border border-slate-200 text-center">دسته‌بندی</th>
                        <th className="p-2.5 border border-slate-200 text-center">تعداد موجودی</th>
                        <th className="p-2.5 border border-slate-200 text-center">قیمت واحد (تومان)</th>
                        <th className="p-2.5 border border-slate-200 text-center">ارزش کل (تومان)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {filteredProducts.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="p-8 text-center text-slate-400 font-bold">
                            هیچ کالایی با فیلترهای اعمال‌شده یافت نشد.
                          </td>
                        </tr>
                      ) : (
                        filteredProducts.map((p, index) => {
                          const itemTotalValue = p.price ? p.price * p.quantity : 0;
                          return (
                            <tr key={p.id} className="hover:bg-slate-50/40">
                              <td className="p-2.5 border border-slate-200 text-center font-mono text-slate-500">{index + 1}</td>
                              <td className="p-2.5 border border-slate-200 font-mono font-bold text-slate-600">{p.barcode}</td>
                              <td className="p-2.5 border border-slate-200 font-black text-slate-800">{p.name}</td>
                              <td className="p-2.5 border border-slate-200 text-center">
                                <span className="px-1.5 py-0.5 rounded-md font-bold text-slate-600 bg-slate-100 border border-slate-200/50">
                                  {p.category || 'متفرقه'}
                                </span>
                              </td>
                              <td className={`p-2.5 border border-slate-200 text-center font-extrabold ${p.quantity === 0 ? 'text-rose-600 font-black' : p.quantity <= 10 ? 'text-amber-600 font-black' : 'text-slate-800'}`}>
                                {p.quantity} عدد
                              </td>
                              <td className="p-2.5 border border-slate-200 text-center font-bold text-slate-600">
                                {p.price ? p.price.toLocaleString('fa-IR') : '-'}
                              </td>
                              <td className="p-2.5 border border-slate-200 text-center font-extrabold text-indigo-600">
                                {itemTotalValue ? itemTotalValue.toLocaleString('fa-IR') : '-'}
                              </td>
                            </tr>
                          );
                        })
                      )}
                      
                      {/* Total Aggregate Row */}
                      {filteredProducts.length > 0 && (
                        <tr className="bg-slate-50 font-black text-slate-800 border-t-2 border-slate-300">
                          <td colSpan={4} className="p-3 border border-slate-200 text-left pl-5">مجموع کل اقلام گزارش:</td>
                          <td className="p-3 border border-slate-200 text-center font-mono text-indigo-600">{totalPhysicalQuantity} عدد</td>
                          <td className="p-3 border border-slate-200 text-center text-slate-300">-</td>
                          <td className="p-3 border border-slate-200 text-center font-mono text-indigo-600">{totalMonetaryValue.toLocaleString('fa-IR')} تومان</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Report Footer & Stamp area */}
              <div className="print-no-break pt-8 mt-12 border-t border-slate-200">
                <div className="grid grid-cols-3 gap-6 text-center text-[10px] text-slate-500 font-semibold leading-relaxed">
                  <div>
                    <span className="block font-black text-slate-700 mb-8">تنظیم کننده:</span>
                    <span className="block border-b border-slate-200 pb-2 w-32 mx-auto font-bold">امین میرشاهی (مدیریت انبار)</span>
                  </div>
                  <div>
                    <span className="block font-black text-slate-700 mb-8">مهر و امضای سرپرست واحد:</span>
                    <div className="w-20 h-20 border border-dashed border-slate-200 rounded-full mx-auto flex items-center justify-center text-[8px] text-slate-300 uppercase tracking-widest">
                      محل مهر انبار
                    </div>
                  </div>
                  <div>
                    <span className="block font-black text-slate-700 mb-8">تاریخ و ساعت بررسی نهایی:</span>
                    <span className="block font-bold text-slate-700">{todayPersian}</span>
                    <span className="block text-[9px] text-slate-400 mt-1 font-mono">ساعت {new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                </div>

                {/* System Credit Footer Banner */}
                <div className="mt-8 pt-3 border-t border-slate-100 text-center text-[9px] text-slate-400 flex justify-between items-center">
                  <span>این گزارش مستقیماً از سامانه مدیریت انبارداری هوشمند تولید شده است و فاقد خدشه معتبر است.</span>
                  <span className="font-mono text-[8px]">BARCODE-WAREHOUSE-REPORT v1.0.0</span>
                </div>
              </div>

            </div>
          </div>

        </div>

        {/* Modal Bottom Action Row */}
        <div className="px-6 py-4 bg-white border-t border-slate-200 flex gap-3">
          <button
            onClick={handlePrint}
            className="flex-grow sm:flex-none py-3 px-6 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black flex items-center justify-center gap-2 transition-all shadow-sm shadow-indigo-100"
          >
            <Printer className="w-4 h-4" />
            <span>چاپ و دریافت فایل گزارش (PDF)</span>
          </button>
          
          <button
            onClick={onClose}
            className="py-3 px-6 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-xs font-black transition-all"
          >
            بستن پنجره
          </button>
        </div>

      </div>
    </div>
  );
}
