import { Package, TrendingUp, TrendingDown, AlertTriangle, Database } from 'lucide-react';
import { Product, InventoryLog } from '../types';

interface DashboardStatsProps {
  products: Product[];
  logs: InventoryLog[];
}

export default function DashboardStats({ products, logs }: DashboardStatsProps) {
  // Statistics calculations
  const totalProducts = products.length;
  const totalStock = products.reduce((sum, p) => sum + (p.quantity || 0), 0);
  
  const incomingCount = logs.filter(l => l.type === 'incoming').reduce((sum, l) => sum + (l.quantity || 1), 0);
  const outgoingCount = logs.filter(l => l.type === 'outgoing').reduce((sum, l) => sum + (l.quantity || 1), 0);

  const outOfStockCount = products.filter(p => p.quantity === 0).length;
  const lowStockCount = products.filter(p => p.quantity > 0 && p.quantity <= 10).length;

  return (
    <div id="dashboard_stats_grid" className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
      
      {/* Total Unique Products */}
      <div id="stat_card_total_products" className="bg-white border border-slate-100 rounded-2xl p-4 lg:p-5 shadow-sm transition-all-300 hover:shadow-md">
        <div className="flex items-center justify-between">
          <span className="text-[11px] lg:text-xs font-bold text-slate-400">کل تنوع کالاها</span>
          <div className="bg-indigo-50 text-indigo-600 rounded-xl p-2.5">
            <Package className="w-4 h-4 lg:w-5 h-5" />
          </div>
        </div>
        <div className="mt-3 lg:mt-4">
          <h3 className="text-xl lg:text-2xl font-black text-slate-800">{totalProducts} <span className="text-xs font-normal text-slate-400">قلم کالا</span></h3>
          <p className="text-[10px] text-slate-400 mt-1">تعداد محصولات متمایز در انبار</p>
        </div>
      </div>

      {/* Total Items in Stock */}
      <div id="stat_card_total_stock" className="bg-white border border-slate-100 rounded-2xl p-4 lg:p-5 shadow-sm transition-all-300 hover:shadow-md">
        <div className="flex items-center justify-between">
          <span className="text-[11px] lg:text-xs font-bold text-slate-400">کل موجودی فیزیکی انبار</span>
          <div className="bg-emerald-50 text-emerald-600 rounded-xl p-2.5">
            <Database className="w-4 h-4 lg:w-5 h-5" />
          </div>
        </div>
        <div className="mt-3 lg:mt-4">
          <h3 className="text-xl lg:text-2xl font-black text-slate-800">{totalStock} <span className="text-xs font-normal text-slate-400">عدد</span></h3>
          <p className="text-[10px] text-slate-400 mt-1">مجموع کل موجودی‌ها در دیتابیس</p>
        </div>
      </div>

      {/* Total Traffic / Incoming-Outgoing Logs */}
      <div id="stat_card_traffic" className="bg-white border border-slate-100 rounded-2xl p-4 lg:p-5 shadow-sm transition-all-300 hover:shadow-md">
        <div className="flex items-center justify-between">
          <span className="text-[11px] lg:text-xs font-bold text-slate-400">مجموع تراکنش‌های ورود/خروج</span>
          <div className="flex gap-1">
            <div className="bg-teal-50 text-teal-600 rounded-lg p-1.5" title="کل ورودی">
              <TrendingUp className="w-3.5 h-3.5" />
            </div>
            <div className="bg-rose-50 text-rose-600 rounded-lg p-1.5" title="کل خروجی">
              <TrendingDown className="w-3.5 h-3.5" />
            </div>
          </div>
        </div>
        <div className="mt-3 lg:mt-4">
          <div className="flex items-baseline gap-2">
            <span className="text-lg font-black text-teal-600">+{incomingCount}</span>
            <span className="text-slate-300 text-xs">/</span>
            <span className="text-lg font-black text-rose-500">-{outgoingCount}</span>
          </div>
          <p className="text-[10px] text-slate-400 mt-1.5">مجموع عملیات ثبت‌شده</p>
        </div>
      </div>

      {/* Warnings / Low Stock and Out of Stock */}
      <div id="stat_card_warnings" className="bg-white border border-slate-100 rounded-2xl p-4 lg:p-5 shadow-sm transition-all-300 hover:shadow-md">
        <div className="flex items-center justify-between">
          <span className="text-[11px] lg:text-xs font-bold text-slate-400">کالاهای رو به اتمام و ناموجود</span>
          <div className="bg-amber-50 text-amber-600 rounded-xl p-2.5">
            <AlertTriangle className="w-4 h-4 lg:w-5 h-5" />
          </div>
        </div>
        <div className="mt-3 lg:mt-4">
          <div className="flex items-baseline gap-2">
            <span className="text-lg font-black text-rose-600" title="ناموجود">{outOfStockCount} <span className="text-[10px] font-normal text-slate-400">ناموجود</span></span>
            <span className="text-slate-300 text-xs">|</span>
            <span className="text-lg font-black text-amber-600" title="رو به اتمام">{lowStockCount} <span className="text-[10px] font-normal text-slate-400">رو به اتمام</span></span>
          </div>
          <p className="text-[10px] text-slate-400 mt-1.5">نیاز مبرم به تامین موجودی</p>
        </div>
      </div>

    </div>
  );
}
