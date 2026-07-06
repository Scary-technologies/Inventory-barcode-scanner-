import React, { useState } from 'react';
import { Settings2, Volume2, VolumeX, AlertTriangle, ShieldAlert, Plus, Trash2 } from 'lucide-react';
import { BarcodeSettings } from '../types';

interface SettingsPanelProps {
  settings: BarcodeSettings;
  onUpdateSettings: (settings: BarcodeSettings) => void;
  onClearAllData: () => void;
}

export default function SettingsPanel({ settings, onUpdateSettings, onClearAllData }: SettingsPanelProps) {
  const [newLengthInput, setNewLengthInput] = useState('');
  const [showConfirmClear, setShowConfirmClear] = useState(false);

  const handleToggleRestrict = () => {
    onUpdateSettings({
      ...settings,
      restrictLength: !settings.restrictLength
    });
  };

  const handleToggleSound = () => {
    onUpdateSettings({
      ...settings,
      soundEnabled: !settings.soundEnabled
    });
  };

  const handleModeChange = (mode: 'incoming' | 'outgoing') => {
    onUpdateSettings({
      ...settings,
      scanMode: mode
    });
  };

  const handleAddLength = (e: React.FormEvent) => {
    e.preventDefault();
    const len = parseInt(newLengthInput, 10);
    if (!isNaN(len) && len > 0 && !settings.allowedLengths.includes(len)) {
      onUpdateSettings({
        ...settings,
        allowedLengths: [...settings.allowedLengths, len].sort((a, b) => a - b)
      });
      setNewLengthInput('');
    }
  };

  const handleRemoveLength = (lenToRemove: number) => {
    onUpdateSettings({
      ...settings,
      allowedLengths: settings.allowedLengths.filter(l => l !== lenToRemove)
    });
  };

  return (
    <div id="settings_panel_card" className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm transition-all-300 hover:shadow-md mb-8">
      <div className="flex items-center gap-3 border-b border-slate-100 pb-4 mb-5">
        <div className="bg-indigo-50 text-indigo-600 rounded-xl p-2.5">
          <Settings2 className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-sm font-black text-slate-800">پیکربندی و تنظیمات هوشمند اسکنر</h2>
          <p className="text-[11px] text-slate-400 mt-0.5">شخصی‌سازی الگوریتم‌های اعتبارسنجی بارکد</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Column 1: Scanning Mode & General Settings */}
        <div className="space-y-4">
          <h3 className="text-xs font-black text-slate-700 border-r-2 border-indigo-500 pr-2">عملیات اسکن مستمر دوربین</h3>
          
          <div>
            <label className="block text-[11px] font-bold text-slate-400 mb-2">رفتار پیش‌فرض هنگام اسکن پی‌درپی</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                id="btn_mode_incoming"
                onClick={() => handleModeChange('incoming')}
                className={`py-2 px-3 rounded-xl text-[11px] font-bold border transition-all ${
                  settings.scanMode === 'incoming'
                    ? 'bg-teal-50 border-teal-200 text-teal-800'
                    : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                }`}
              >
                افزایش موجودی (ورود کالا)
              </button>
              <button
                id="btn_mode_outgoing"
                onClick={() => handleModeChange('outgoing')}
                className={`py-2 px-3 rounded-xl text-[11px] font-bold border transition-all ${
                  settings.scanMode === 'outgoing'
                    ? 'bg-rose-50 border-rose-200 text-rose-800'
                    : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                }`}
              >
                کاهش موجودی (ترخیص کالا)
              </button>
            </div>
            <p className="text-[10px] text-slate-400 mt-2">بارکدهای اسکن شده توسط دوربین مستقیماً با این فرمول به انبار اعمال می‌شوند.</p>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-50">
            <span className="text-[11px] font-bold text-slate-500">صدای بوق اسکن موفق</span>
            <button
              id="btn_toggle_sound_settings"
              onClick={handleToggleSound}
              className={`p-2 rounded-xl border transition-all ${
                settings.soundEnabled
                  ? 'bg-indigo-50 border-indigo-100 text-indigo-600'
                  : 'bg-slate-50 border-slate-100 text-slate-400'
              }`}
            >
              {settings.soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Column 2: Validation & Length Filter Settings */}
        <div className="space-y-4">
          <h3 className="text-xs font-black text-slate-700 border-r-2 border-indigo-500 pr-2">فیلتر صحت‌سنجی بارکد کالا</h3>
          
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500">محدودسازی پذیرش طول بارکد</span>
            <button
              id="btn_toggle_restrict_length"
              onClick={handleToggleRestrict}
              className={`text-[10px] font-extrabold px-3 py-1.5 rounded-xl border transition-all ${
                settings.restrictLength
                  ? 'bg-amber-50 border-amber-200 text-amber-800'
                  : 'bg-slate-50 border-slate-200 text-slate-400'
              }`}
            >
              {settings.restrictLength ? 'فعال' : 'غیرفعال'}
            </button>
          </div>

          {settings.restrictLength && (
            <div className="space-y-3">
              <form onSubmit={handleAddLength} className="flex gap-2">
                <input
                  id="input_allowed_length"
                  type="number"
                  placeholder="طول مجاز بارکد (مثلا 13)"
                  value={newLengthInput}
                  onChange={(e) => setNewLengthInput(e.target.value)}
                  className="flex-1 text-[11px] border border-slate-200 rounded-xl px-3 py-2 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-left"
                />
                <button
                  id="btn_add_allowed_length"
                  type="submit"
                  className="px-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs flex items-center justify-center transition-all"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </form>

              <div>
                <span className="text-[10px] text-slate-400 font-bold block mb-1.5">طول‌های بارکد مجاز:</span>
                <div className="flex flex-wrap gap-1.5">
                  {settings.allowedLengths.map(len => (
                    <span
                      key={len}
                      className="text-[10px] font-mono font-bold text-slate-600 bg-slate-100 border border-slate-200 rounded-lg px-2 py-0.5 flex items-center gap-1.5"
                    >
                      <span>{len} رقمی</span>
                      <button
                        id={`btn_remove_length_${len}`}
                        type="button"
                        onClick={() => handleRemoveLength(len)}
                        className="text-slate-400 hover:text-rose-600 transition-colors"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                  {settings.allowedLengths.length === 0 && (
                    <span className="text-[10px] text-rose-500 font-semibold">طولی تعریف نشده است (همه‌چیز رد می‌شود!)</span>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Column 3: Dangerous Zone / Clear Databases */}
        <div className="space-y-4">
          <h3 className="text-xs font-black text-rose-600 border-r-2 border-rose-500 pr-2">منطقه حساس و امنیتی</h3>
          
          <div className="bg-rose-50/50 rounded-2xl border border-rose-100 p-4">
            <div className="flex items-start gap-2 text-rose-800">
              <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
              <div>
                <p className="text-[10px] font-black">پاکسازی دیتابیس انبار کالاها</p>
                <p className="text-[9px] text-rose-600/80 mt-1">با فشردن این گزینه تمامی لیست محصولات و گزارش‌های تراکنش حذف خواهند شد.</p>
              </div>
            </div>

            {!showConfirmClear ? (
              <button
                id="btn_trigger_clear_data"
                onClick={() => setShowConfirmClear(true)}
                className="w-full mt-4 py-2 px-3 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-[10px] font-black flex items-center justify-center gap-1.5 transition-all"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>حذف کل اطلاعات دیتابیس</span>
              </button>
            ) : (
              <div className="mt-4 space-y-2">
                <p className="text-[10px] text-rose-700 font-black text-center">آیا از حذف مطمئن هستید؟ این عملیات غیرقابل بازگشت است!</p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    id="btn_confirm_clear"
                    onClick={() => {
                      onClearAllData();
                      setShowConfirmClear(false);
                    }}
                    className="py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-[10px] font-black flex items-center justify-center gap-1"
                  >
                    <ShieldAlert className="w-3 h-3" />
                    تایید حذف نهایی
                  </button>
                  <button
                    id="btn_cancel_clear"
                    onClick={() => setShowConfirmClear(false)}
                    className="py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg text-[10px] font-black"
                  >
                    انصراف
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
