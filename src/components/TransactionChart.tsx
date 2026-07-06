import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import { TrendingUp, TrendingDown, Activity } from 'lucide-react';
import { InventoryLog } from '../types';

interface TransactionChartProps {
  logs: InventoryLog[];
}

export default function TransactionChart({ logs }: TransactionChartProps) {
  // Generate last 7 days (including today)
  const last7Days = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    return d;
  });

  // Prepare chart data
  const chartData = last7Days.map(date => {
    // Standardize to YYYY-MM-DD
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const dateKey = `${year}-${month}-${day}`;

    // Jalali/Persian Day and Month Names for visual representation
    const weekday = date.toLocaleDateString('fa-IR', { weekday: 'short' });
    const dayOfMonth = date.toLocaleDateString('fa-IR', { day: 'numeric', month: 'short' });
    const label = `${weekday} ${dayOfMonth}`;

    // Filter logs belonging to this day (using local date comparison to keep it precise)
    const dayLogs = logs.filter(log => {
      if (!log.timestamp) return false;
      const logDate = new Date(log.timestamp);
      const ly = logDate.getFullYear();
      const lm = String(logDate.getMonth() + 1).padStart(2, '0');
      const ld = String(logDate.getDate()).padStart(2, '0');
      const logDateKey = `${ly}-${lm}-${ld}`;
      return logDateKey === dateKey;
    });

    const incoming = dayLogs
      .filter(l => l.type === 'incoming')
      .reduce((sum, l) => sum + (l.quantity || 1), 0);

    const outgoing = dayLogs
      .filter(l => l.type === 'outgoing')
      .reduce((sum, l) => sum + (l.quantity || 1), 0);

    return {
      name: label,
      'ورودی (Incoming)': incoming,
      'خروجی (Outgoing)': outgoing,
    };
  });

  // Calculate totals for summary headers
  const totalIncoming7Days = chartData.reduce((sum, d) => sum + d['ورودی (Incoming)'], 0);
  const totalOutgoing7Days = chartData.reduce((sum, d) => sum + d['خروجی (Outgoing)'], 0);

  // Custom tooltips styling matching Persian/Jalali style
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white border border-slate-100 rounded-xl p-3 shadow-lg text-right" dir="rtl">
          <p className="text-xs font-black text-slate-800 mb-2 border-b border-slate-50 pb-1">{label}</p>
          <div className="space-y-1.5">
            {payload.map((entry: any, index: number) => (
              <p key={index} className="text-[11px] font-bold flex items-center gap-2 justify-between">
                <span className="flex items-center gap-1.5" style={{ color: entry.color }}>
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }}></span>
                  {entry.name}:
                </span>
                <span className="font-mono text-slate-900 font-extrabold">{entry.value} عدد</span>
              </p>
            ))}
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div id="transaction_chart_container" className="bg-white border border-slate-100 rounded-2xl p-5 lg:p-6 shadow-sm transition-all duration-300 hover:shadow-md">
      {/* Header section with icons and summary */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4 mb-5" dir="rtl">
        <div className="flex items-center gap-3">
          <div className="bg-indigo-50 text-indigo-600 rounded-xl p-2.5">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-black text-slate-800">تحلیل هوشمند تراکنش‌های ۷ روز اخیر</h2>
            <p className="text-[11px] text-slate-400 mt-0.5">نمودار مقایسه‌ای اقلام ورودی و خروجی انبار</p>
          </div>
        </div>

        {/* 7-day stats badge summary */}
        <div className="flex items-center gap-3">
          <div className="bg-teal-50/50 border border-teal-100/40 rounded-xl px-3 py-1.5 flex items-center gap-2">
            <TrendingUp className="w-3.5 h-3.5 text-teal-600" />
            <div className="text-right">
              <span className="block text-[9px] text-slate-400 font-bold">ورودی ۷ روز</span>
              <span className="text-xs font-black text-teal-600 font-mono">{totalIncoming7Days}</span>
            </div>
          </div>
          <div className="bg-rose-50/50 border border-rose-100/40 rounded-xl px-3 py-1.5 flex items-center gap-2">
            <TrendingDown className="w-3.5 h-3.5 text-rose-500" />
            <div className="text-right">
              <span className="block text-[9px] text-slate-400 font-bold">خروجی ۷ روز</span>
              <span className="text-xs font-black text-rose-500 font-mono">{totalOutgoing7Days}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Chart container */}
      <div className="w-full h-[320px] mt-2" dir="ltr">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={chartData}
            margin={{ top: 10, right: 10, left: -20, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
            <XAxis
              dataKey="name"
              stroke="#94a3b8"
              fontSize={10}
              fontWeight="bold"
              tickLine={false}
              axisLine={false}
              dy={10}
            />
            <YAxis
              stroke="#94a3b8"
              fontSize={10}
              fontWeight="bold"
              tickLine={false}
              axisLine={false}
              dx={-5}
            />
            <Tooltip content={<CustomTooltip />} />
            <Legend
              verticalAlign="top"
              height={36}
              iconType="circle"
              iconSize={8}
              wrapperStyle={{ fontSize: '11px', fontWeight: 'bold', direction: 'rtl', paddingBottom: '10px' }}
            />
            <Line
              type="monotone"
              dataKey="ورودی (Incoming)"
              stroke="#0d9488" // Teal-600 matching incoming stats
              strokeWidth={3}
              dot={{ r: 4, strokeWidth: 1, fill: '#0d9488' }}
              activeDot={{ r: 6, strokeWidth: 0 }}
              animationDuration={1200}
            />
            <Line
              type="monotone"
              dataKey="خروجی (Outgoing)"
              stroke="#f43f5e" // Rose-500 matching outgoing stats
              strokeWidth={3}
              dot={{ r: 4, strokeWidth: 1, fill: '#f43f5e' }}
              activeDot={{ r: 6, strokeWidth: 0 }}
              animationDuration={1200}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
