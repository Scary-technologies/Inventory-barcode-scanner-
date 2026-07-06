import React, { useState, useEffect } from 'react';
import {
  Package,
  Clock,
  WifiOff,
  Database,
  Trash2,
  Edit2,
  FileSpreadsheet,
  PackageOpen,
  ArrowDownLeft,
  ArrowUpRight,
  ListPlus,
  X,
  LayoutDashboard,
  QrCode,
  Printer
} from 'lucide-react';
import { Product, InventoryLog, BarcodeSettings } from './types';
import BarcodeScanner from './components/BarcodeScanner';
import DashboardStats from './components/DashboardStats';
import ProductForm from './components/ProductForm';
import ProductRegisterForm from './components/ProductRegisterForm';
import SettingsPanel from './components/SettingsPanel';
import TransactionChart from './components/TransactionChart';
import QRCodeModal from './components/QRCodeModal';
import PrintReportModal from './components/PrintReportModal';

export default function App() {
  const [products, setProducts] = useState<Product[]>([]);
  const [logs, setLogs] = useState<InventoryLog[]>([]);
  const [settings, setSettings] = useState<BarcodeSettings>({
    restrictLength: true,
    allowedLengths: [13, 17],
    soundEnabled: true,
    scanMode: 'incoming',
  });

  // Navigation Section State (Dashboard vs. Live Scanner)
  const [activeTab, setActiveTab] = useState<'dashboard' | 'scanner'>('dashboard');

  // Database connection status
  const [dbStatus, setDbStatus] = useState<'connected' | 'offline'>('connected');

  // Real-time Persian calendar clock
  const [currentTime, setCurrentTime] = useState('');

  // Scanner integrations
  const [scannedBarcode, setScannedBarcode] = useState<string | null>(null);
  const [sessionScans, setSessionScans] = useState<{ barcode: string; timestamp: string; status: string }[]>([]);

  // Search and filters
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchingWithCamera, setIsSearchingWithCamera] = useState(false);
  const [isSerialMode, setIsSerialMode] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [stockFilter, setStockFilter] = useState<'all' | 'out' | 'low'>('all');

  // Edit Product Modal
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // QR Code Printable Modal
  const [qrProduct, setQrProduct] = useState<Product | null>(null);

  // Print Report Modal
  const [showPrintReportModal, setShowPrintReportModal] = useState(false);

  // Success/Alert messages
  const [transactionAlert, setTransactionAlert] = useState<{
    message: string;
    type: 'success' | 'info' | 'error';
  } | null>(null);

  // Initialize clock and data loaders
  useEffect(() => {
    const updateTime = () => {
      try {
        const formatter = new Intl.DateTimeFormat('fa-IR', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          year: 'numeric',
          month: 'long',
          day: 'numeric'
        });
        setCurrentTime(formatter.format(new Date()));
      } catch (err) {
        setCurrentTime(new Date().toLocaleTimeString());
      }
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);

    // Load from central API
    const loadCentralData = async () => {
      try {
        const [productsRes, logsRes, settingsRes] = await Promise.all([
          fetch('/api/products'),
          fetch('/api/logs'),
          fetch('/api/settings')
        ]);

        if (productsRes.ok && logsRes.ok && settingsRes.ok) {
          const fetchedProducts = await productsRes.json();
          const fetchedLogs = await logsRes.json();
          const fetchedSettings = await settingsRes.json();

          setProducts(fetchedProducts);
          setLogs(fetchedLogs);
          setSettings(fetchedSettings);
          setDbStatus('connected');

        } else {
          throw new Error('Server returned invalid status');
        }
      } catch (err) {
        console.warn('اتصال به سرور برقرار نشد:', err);
        setDbStatus('offline');
      }
    };

    loadCentralData();

    return () => clearInterval(interval);
  }, []);

  // Show auto-dismiss alerts
  const showNotification = (message: string, type: 'success' | 'info' | 'error' = 'success') => {
    setTransactionAlert({ message, type });
    setTimeout(() => {
      setTransactionAlert(null);
    }, 4000);
  };

  // Sync helpers (Real-time updates directly to backend server)
  const saveProductsToStorage = async (newProducts: Product[]) => {
    setProducts(newProducts);

    try {
      const res = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newProducts)
      });
      if (res.ok) setDbStatus('connected');
      else throw new Error();
    } catch (e) {
      setDbStatus('offline');
    }
  };

  const saveLogsToStorage = async (newLogs: InventoryLog[]) => {
    setLogs(newLogs);

    try {
      const res = await fetch('/api/logs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newLogs)
      });
      if (res.ok) setDbStatus('connected');
      else throw new Error();
    } catch (e) {
      setDbStatus('offline');
    }
  };

  const saveSettingsToStorage = async (newSettings: BarcodeSettings) => {
    setSettings(newSettings);

    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newSettings)
      });
      if (res.ok) setDbStatus('connected');
      else throw new Error();
    } catch (e) {
      setDbStatus('offline');
    }
  };

  // Handle Scanning Success
  const handleBarcodeScanned = (barcode: string) => {
    setScannedBarcode(barcode);

    if (isSerialMode) {
      // In sequential serial registration mode, registration form handles the scan.
      return;
    }

    // Continuous scanning logic: alter stock based on selected mode
    const existingIndex = products.findIndex(p => p.barcode === barcode);

    if (existingIndex !== -1) {
      const existing = products[existingIndex];
      const changeType = settings.scanMode;
      let newQty = existing.quantity;

      if (changeType === 'incoming') {
        newQty += 1;
      } else {
        newQty = Math.max(0, newQty - 1);
      }

      // Update product list
      const updatedList = [...products];
      updatedList[existingIndex] = {
        ...existing,
        quantity: newQty,
        updatedAt: new Date().toISOString()
      };

      // Add a dynamic transaction log
      const newLog: InventoryLog = {
        id: Math.random().toString(36).substr(2, 9),
        barcode,
        productName: existing.name,
        type: changeType,
        quantity: 1,
        timestamp: new Date().toISOString()
      };

      saveProductsToStorage(updatedList);
      saveLogsToStorage([newLog, ...logs]);

      setSessionScans(prev => [
        {
          barcode,
          timestamp: new Date().toLocaleTimeString('fa-IR'),
          status: `بروزرسانی موفق (${changeType === 'incoming' ? 'ورود' : 'خروج'})`
        },
        ...prev
      ]);

      showNotification(
        `تراکنش موفق: موجودی کالا "${existing.name}" به ${newQty} تغییر یافت.`,
        'success'
      );
    } else {
      // Product not found in database: notify user to define it
      setSessionScans(prev => [
        {
          barcode,
          timestamp: new Date().toLocaleTimeString('fa-IR'),
          status: 'کالای تعریف نشده (نیاز به ثبت)'
        },
        ...prev
      ]);

      showNotification(
        `بارکد اسکن‌شده (${barcode}) در سیستم تعریف نشده است. جهت ثبت اقدام نمایید.`,
        'info'
      );
    }
  };

  // Create Product Submit Handler
  const handleCreateProduct = (productData: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>) => {
    const existingIndex = products.findIndex(p => p.barcode === productData.barcode);

    if (existingIndex !== -1) {
      // Overwrite existing product
      const updated = [...products];
      updated[existingIndex] = {
        ...updated[existingIndex],
        ...productData,
        updatedAt: new Date().toISOString()
      };
      saveProductsToStorage(updated);
      showNotification(`کالای "${productData.name}" با موفقیت ویرایش و بروزرسانی شد.`, 'success');
    } else {
      // New product
      const newProduct: Product = {
        id: Math.random().toString(36).substr(2, 9),
        ...productData,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      saveProductsToStorage([newProduct, ...products]);
      showNotification(`کالای جدید "${productData.name}" با موفقیت به انبار افزوده شد.`, 'success');
    }
  };

  // Adjust product quantity manually from form
  const handleUpdateProductQuantity = (barcode: string, quantityToAlter: number, type: 'incoming' | 'outgoing') => {
    const index = products.findIndex(p => p.barcode === barcode);
    if (index === -1) return;

    const existing = products[index];
    let newQty = existing.quantity;

    if (type === 'incoming') {
      newQty += quantityToAlter;
    } else {
      newQty = Math.max(0, newQty - quantityToAlter);
    }

    const updated = [...products];
    updated[index] = {
      ...existing,
      quantity: newQty,
      updatedAt: new Date().toISOString()
    };

    const newLog: InventoryLog = {
      id: Math.random().toString(36).substr(2, 9),
      barcode,
      productName: existing.name,
      type,
      quantity: quantityToAlter,
      timestamp: new Date().toISOString()
    };

    saveProductsToStorage(updated);
    saveLogsToStorage([newLog, ...logs]);

    showNotification(
      `موجودی کالا "${existing.name}" با موفقیت بروزرسانی شد (جدید: ${newQty} عدد)`,
      'success'
    );
  };

  // Delete product completely from table
  const handleDeleteProduct = (id: string) => {
    const nextList = products.filter(p => p.id !== id);
    saveProductsToStorage(nextList);
    showNotification('محصول به طور کامل حذف شد.', 'info');
  };

  // Complete clean up
  const handleClearAllData = async () => {
    setProducts([]);
    setLogs([]);
    setSessionScans([]);
    setScannedBarcode(null);
    setTransactionAlert(null);

    try {
      const res = await fetch('/api/clear-all', { method: 'POST' });
      if (res.ok) setDbStatus('connected');
      else throw new Error();
    } catch (e) {
      setDbStatus('offline');
    }

    showNotification('دیتابیس سیستم با موفقیت ریست شد.', 'info');
  };

  // Edit action modal submit
  const handleSaveEditProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;

    const updated = products.map(p => p.id === editingProduct.id ? editingProduct : p);
    saveProductsToStorage(updated);
    setEditingProduct(null);
    showNotification('تغییرات کالا ذخیره گردید.', 'success');
  };

  // CSV Exporter helper
  const handleExportCSV = () => {
    if (products.length === 0) {
      showNotification('دیتابیس خالی است، محصولی جهت خروجی وجود ندارد.', 'error');
      return;
    }

    let csvContent = 'شناسه,بارکد,عنوان کالا,موجودی,دسته‌بندی,قیمت (تومان),تاریخ ایجاد,آخرین بروزرسانی\r\n';

    products.forEach((p) => {
      const row = [
        p.id,
        p.barcode,
        `"${p.name.replace(/"/g, '""')}"`,
        p.quantity,
        `"${(p.category || '').replace(/"/g, '""')}"`,
        p.price || 0,
        new Date(p.createdAt).toLocaleDateString('fa-IR'),
        new Date(p.updatedAt).toLocaleDateString('fa-IR')
      ].join(',');
      csvContent += row + '\r\n';
    });

    // Write Persian CSV BOM to avoid excel arabic/persian scrambled display
    const blob = new Blob([new Uint8Array([0xEF, 0xBB, 0xBF]), csvContent], {
      type: 'text/csv;charset=utf-8;'
    });

    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.setAttribute('download', `انبار_بارکد_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showNotification('فایل اکسل (CSV) با استاندارد یونیکد دانلود شد.', 'success');
  };

  // Filter listings
  const filteredProducts = products.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.barcode.includes(searchQuery);

    const matchesCategory = categoryFilter ? p.category === categoryFilter : true;

    let matchesStock = true;
    if (stockFilter === 'out') matchesStock = p.quantity === 0;
    else if (stockFilter === 'low') matchesStock = p.quantity > 0 && p.quantity <= 10;

    return matchesSearch && matchesCategory && matchesStock;
  });

  const categories = Array.from(new Set(products.map(p => p.category).filter(Boolean)));

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between" dir="rtl">
      
      {/* 1. Header component */}
      <header id="app_header" className="bg-white border-b border-slate-100 shadow-sm sticky top-0 z-40 py-4 px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-tr from-indigo-500 to-indigo-600 text-white p-3 rounded-2xl shadow-md shadow-indigo-100">
              <Package className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <h1 className="text-lg font-black text-slate-900 tracking-tight">سامانه بارکد و برچسب‌گذاری هوشمند کالا</h1>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="flex h-2 w-2 rounded-full bg-indigo-500 animate-pulse"></span>
                <span className="text-[11px] text-slate-500 font-bold">همگام‌سازی زنده با بانک اطلاعاتی مرکزی</span>
              </div>
            </div>
          </div>

          {/* Running Clock & Database Status Indicators */}
          <div className="flex items-center gap-3 flex-wrap justify-center">
            
            {/* Database Status Badge */}
            {dbStatus === 'connected' ? (
              <div className="bg-emerald-50 text-emerald-800 border border-emerald-100 rounded-xl px-3.5 py-2 text-xs flex items-center gap-1.5 font-bold">
                <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
                <Database className="w-3.5 h-3.5 text-emerald-600" />
                <span>بانک مرکزی: متصل</span>
              </div>
            ) : (
              <div className="bg-amber-50 text-amber-800 border border-amber-100 rounded-xl px-3.5 py-2 text-xs flex items-center gap-1.5 font-bold animate-pulse">
                <span className="flex h-1.5 w-1.5 rounded-full bg-amber-500"></span>
                <WifiOff className="w-3.5 h-3.5 text-amber-600" />
                <span>بانک مرکزی: آفلاین (ذخیره محلی)</span>
              </div>
            )}

            {/* Clock */}
            <div className="bg-slate-50 text-slate-600 border border-slate-100 rounded-xl px-4 py-2 text-xs flex items-center gap-2 font-semibold">
              <Clock className="w-4 h-4 text-indigo-500" />
              <span>{currentTime || 'درحال بارگذاری زمان...'}</span>
            </div>

          </div>

        </div>
      </header>

      {/* 2. Main Content Frame */}
      <main className="max-w-7xl w-full mx-auto px-6 py-8 flex-grow">
        
        {/* Alerts Center */}
        {transactionAlert && (
          <div
            id="notification_banner"
            className={`mb-6 p-4 rounded-2xl border text-xs font-black transition-all duration-300 animate-bounce flex items-center justify-between shadow-sm ${
              transactionAlert.type === 'success'
                ? 'bg-emerald-50 border-emerald-100 text-emerald-800'
                : transactionAlert.type === 'error'
                ? 'bg-rose-50 border-rose-100 text-rose-800'
                : 'bg-indigo-50 border-indigo-100 text-indigo-800'
            }`}
          >
            <div className="flex items-center gap-2">
              <span className="text-lg">⚡</span>
              <span>{transactionAlert.message}</span>
            </div>
            <button id="btn_dismiss_notification" onClick={() => setTransactionAlert(null)} className="opacity-60 hover:opacity-100">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Navigation Tabs Bar */}
        <div id="navigation_tabs" className="mb-8 flex justify-center">
          <div className="bg-slate-200/60 p-1.5 rounded-2xl border border-slate-300/30 flex gap-2 w-full max-w-lg shadow-inner">
            <button
              id="tab_dashboard"
              onClick={() => setActiveTab('dashboard')}
              className={`flex-1 py-3 px-4 rounded-xl text-xs font-black flex items-center justify-center gap-2 transition-all-300 ${
                activeTab === 'dashboard'
                  ? 'bg-white text-indigo-600 shadow-md shadow-indigo-100 font-bold'
                  : 'text-slate-500 hover:text-slate-800 hover:bg-white/40'
              }`}
            >
              <LayoutDashboard className="w-4.5 h-4.5" />
              <span>داشبورد و مدیریت کالا</span>
            </button>
            <button
              id="tab_scanner"
              onClick={() => setActiveTab('scanner')}
              className={`flex-1 py-3 px-4 rounded-xl text-xs font-black flex items-center justify-center gap-2 transition-all-300 ${
                activeTab === 'scanner'
                  ? 'bg-white text-indigo-600 shadow-md shadow-indigo-100 font-bold'
                  : 'text-slate-500 hover:text-slate-800 hover:bg-white/40'
              }`}
            >
              <QrCode className="w-4.5 h-4.5 animate-pulse" />
              <span>اسکن هوشمند بارکد (دوربین)</span>
            </button>
          </div>
        </div>

        {/* Tab Content Rendering */}
        {activeTab === 'dashboard' ? (
          <div className="space-y-8 animate-fadeIn">
            {/* Dashboard statistics section */}
            <DashboardStats products={products} logs={logs} />

            {/* 7 Days Transaction Analysis Chart */}
            <TransactionChart logs={logs} />

            {/* Product Adjustment Form */}
            <ProductForm
              onUpdateProductQuantity={handleUpdateProductQuantity}
              products={products}
              autoFilledBarcode={scannedBarcode}
              onClearAutoFilledBarcode={() => setScannedBarcode(null)}
            />

            {/* Configurations controller panel */}
            <SettingsPanel
              settings={settings}
              onUpdateSettings={saveSettingsToStorage}
              onClearAllData={handleClearAllData}
            />

            {/* 3. Central Registered Products Inventory Table */}
            <div id="central_inventory_card" className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm transition-all-300 hover:shadow-md">
              
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b border-slate-100 pb-5 mb-6">
                <div className="flex items-center gap-3">
                  <div className="bg-gradient-to-tr from-slate-700 to-slate-800 text-white p-2.5 rounded-xl shadow-sm">
                    <ListPlus className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-sm font-black text-slate-800">بانک اطلاعاتی و قفسه کالاهای تعریف‌شده</h2>
                    <p className="text-[11px] text-slate-400 mt-0.5">کل محصولات همگام با دیتابیس مرکزی</p>
                  </div>
                </div>

                {/* Export & Actions button row */}
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <button
                    id="btn_print_inventory_report"
                    onClick={() => setShowPrintReportModal(true)}
                    className="flex-1 sm:flex-none py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black flex items-center justify-center gap-2 transition-all shadow-sm shadow-indigo-50"
                  >
                    <Printer className="w-4 h-4" />
                    <span>تهیه گزارش چاپی (PDF)</span>
                  </button>
                  <button
                    id="btn_export_excel"
                    onClick={handleExportCSV}
                    className="flex-1 sm:flex-none py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black flex items-center justify-center gap-2 transition-all shadow-sm shadow-emerald-50"
                  >
                    <FileSpreadsheet className="w-4 h-4" />
                    <span>دریافت خروجی اکسل (CSV)</span>
                  </button>
                </div>
              </div>

              {/* Search, Filter, Query Row */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 mb-6">
                
                {/* Search inputs with scan option */}
                <div className="sm:col-span-2 flex gap-2">
                  <div className="relative flex-grow">
                    <input
                      id="input_table_search"
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="جستجو بر اساس نام محصول یا شناسه بارکد..."
                      className="w-full text-xs font-semibold border border-slate-200 rounded-xl px-4 py-2.5 bg-slate-50 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-right"
                    />
                  </div>
                  <button
                    id="btn_search_scan"
                    type="button"
                    onClick={() => setIsSearchingWithCamera(true)}
                    className="py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-all shadow-sm shadow-indigo-100 whitespace-nowrap"
                    title="اسکن بارکد جهت جستجو"
                  >
                    <QrCode className="w-4 h-4" />
                    <span>اسکن جستجو</span>
                  </button>
                </div>

                {/* Category selection */}
                <div>
                  <select
                    id="select_table_category"
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    className="w-full text-xs font-semibold border border-slate-200 rounded-xl px-3 py-2.5 bg-slate-50 text-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  >
                    <option value="">همه دسته‌بندی‌ها</option>
                    {categories.map((cat, idx) => (
                      <option key={idx} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                {/* Stock status filter */}
                <div>
                  <select
                    id="select_table_stock_status"
                    value={stockFilter}
                    onChange={(e) => setStockFilter(e.target.value as any)}
                    className="w-full text-xs font-semibold border border-slate-200 rounded-xl px-3 py-2.5 bg-slate-50 text-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  >
                    <option value="all">موجودی: کلی</option>
                    <option value="low">فقط رو به اتمام (کمتر از 10)</option>
                    <option value="out">فقط ناموجود</option>
                  </select>
                </div>

              </div>

              {/* Real responsive Table grid */}
              <div className="overflow-x-auto border border-slate-100 rounded-2xl">
                <table className="w-full text-right border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 text-slate-500 font-extrabold border-b border-slate-150">
                      <th className="p-4">بارکد</th>
                      <th className="p-4">نام کالا</th>
                      <th className="p-4">دسته‌بندی</th>
                      <th className="p-4 text-center">موجودی</th>
                      <th className="p-4 text-center">قیمت (تومان)</th>
                      <th className="p-4">آخرین تغییر</th>
                      <th className="p-4 text-center">عملیات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                    {filteredProducts.map((p) => {
                      const isOutOfStock = p.quantity === 0;
                      const isLowStock = p.quantity > 0 && p.quantity <= 10;

                      return (
                        <tr
                          key={p.id}
                          className={`hover:bg-slate-50/50 transition-colors ${
                            isOutOfStock ? 'bg-rose-50/10' : isLowStock ? 'bg-amber-50/10' : ''
                          }`}
                        >
                          <td className="p-4 font-mono font-bold text-slate-600">{p.barcode}</td>
                          <td className="p-4 font-black text-slate-800">{p.name}</td>
                          <td className="p-4 text-slate-500">
                            {p.category ? (
                              <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded-lg font-bold">{p.category}</span>
                            ) : (
                              <span className="text-slate-300">-</span>
                            )}
                          </td>
                          <td className="p-4 text-center">
                            <span
                              className={`font-black px-2.5 py-1 rounded-xl text-[11px] ${
                                isOutOfStock
                                  ? 'bg-rose-50 text-rose-800 border border-rose-100 font-black'
                                  : isLowStock
                                  ? 'bg-amber-50 text-amber-800 border border-amber-100 font-black'
                                  : 'bg-emerald-50 text-emerald-800 border border-emerald-100'
                              }`}
                            >
                              {p.quantity} عدد
                            </span>
                          </td>
                          <td className="p-4 text-center font-bold text-slate-600">
                            {p.price ? p.price.toLocaleString('fa-IR') : <span className="text-slate-300">-</span>}
                          </td>
                          <td className="p-4 text-slate-400">
                            {new Date(p.updatedAt).toLocaleDateString('fa-IR', {
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </td>
                          <td className="p-4 text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                id={`btn_edit_product_${p.id}`}
                                onClick={() => setEditingProduct(p)}
                                className="p-1.5 text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50 rounded-lg transition-colors"
                                title="ویرایش مشخصات"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                id={`btn_qr_product_${p.id}`}
                                onClick={() => setQrProduct(p)}
                                className="p-1.5 text-teal-600 hover:text-teal-800 hover:bg-teal-50 rounded-lg transition-colors"
                                title="بارکد و کد QR"
                              >
                                <QrCode className="w-3.5 h-3.5" />
                              </button>
                              <button
                                id={`btn_delete_product_${p.id}`}
                                onClick={() => handleDeleteProduct(p.id)}
                                className="p-1.5 text-rose-600 hover:text-rose-800 hover:bg-rose-50 rounded-lg transition-colors"
                                title="حذف کالا"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}

                    {filteredProducts.length === 0 && (
                      <tr>
                        <td colSpan={7} className="p-12 text-center text-slate-400 font-bold">
                          <div className="flex flex-col items-center justify-center">
                            <span className="text-3xl mb-2">📥</span>
                            <p>هیچ محصول منطبقی در سیستم یافت نشد.</p>
                            <p className="text-[10px] text-slate-300 font-semibold mt-1">با فرم ثبت کالا نسبت به تعریف محصول اقدام نمایید.</p>
                          </div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* 4. Live Operation Logs (Historical Activity Feed) */}
            <div id="live_logs_card" className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm transition-all-300 hover:shadow-md">
              <div className="flex items-center gap-3 border-b border-slate-100 pb-4 mb-5">
                <div className="bg-indigo-50 text-indigo-600 rounded-xl p-2.5">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm font-black text-slate-800">تاریخچه کامل گردش تراکنش‌های انبار</h2>
                  <p className="text-[11px] text-slate-400 mt-0.5">ثبت لاگ تمامی عملیات‌های بارکد اسکنر به تفکیک زمان</p>
                </div>
              </div>

              <div className="overflow-y-auto max-h-[300px] divide-y divide-slate-50 space-y-2 pr-1">
                {logs.length === 0 ? (
                  <div className="py-12 text-center text-slate-300 font-bold">
                    <p className="text-xs">هیچ تاریخچه تراکنشی در سیستم ثبت نشده است.</p>
                  </div>
                ) : (
                  logs.map((log) => (
                    <div key={log.id} className="py-3.5 flex items-center justify-between text-xs font-semibold">
                      <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-xl border ${
                          log.type === 'incoming' 
                            ? 'bg-teal-50 border-teal-100 text-teal-600' 
                            : 'bg-rose-50 border-rose-100 text-rose-600'
                        }`}>
                          {log.type === 'incoming' ? <ArrowDownLeft className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                        </div>
                        <div>
                          <p className="text-slate-800 font-black">{log.productName}</p>
                          <p className="text-[10px] text-slate-400 mt-1 font-bold">بارکد: <span className="font-mono">{log.barcode}</span></p>
                        </div>
                      </div>

                      <div className="text-left">
                        <span className={`font-black ${log.type === 'incoming' ? 'text-teal-600' : 'text-rose-600'}`}>
                          {log.type === 'incoming' ? '+' : '-'}{log.quantity} عدد
                        </span>
                        <p className="text-[9px] text-slate-400 font-bold mt-1">
                          {new Date(log.timestamp).toLocaleDateString('fa-IR', {
                            hour: '2-digit',
                            minute: '2-digit',
                            second: '2-digit'
                          })}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-8 animate-fadeIn">
            
            {/* Action Reminder if a barcode was scanned and is not in DB */}
            {scannedBarcode && !products.some(p => p.barcode === scannedBarcode) && (
              <div className="bg-amber-50 border border-amber-200 text-amber-900 p-5 rounded-2xl text-xs font-semibold flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm animate-pulse">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">⚠️</span>
                  <div>
                    <span className="font-black">بارکد اسکن شده اخیر تعریف نشده است: </span>
                    <span className="font-mono bg-amber-100 px-2 py-0.5 rounded text-amber-800 font-bold">{scannedBarcode}</span>
                    <span className="block mt-1 text-[11px] text-amber-700 font-bold">این کالا هنوز در بانک اطلاعاتی قفسه‌ها ثبت نشده است.</span>
                  </div>
                </div>
                <button
                  id="btn_go_register_barcode"
                  onClick={() => {
                    const el = document.getElementById('product_register_card');
                    if (el) {
                      el.scrollIntoView({ behavior: 'smooth' });
                    }
                    showNotification('لطفا عنوان محصول را در فرم زیر وارد و ثبت نمایید.', 'info');
                  }}
                  className="w-full sm:w-auto py-2.5 px-5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black transition-all shadow-md shadow-indigo-100"
                >
                  تعریف شناسنامه و ثبت این کالا در همین صفحه 👈
                </button>
              </div>
            )}

            {/* Interactive Barcode scanning & Session Live Logs */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              {/* Scanner column */}
              <div className="lg:col-span-2 space-y-6">
                <BarcodeScanner
                  onScanSuccess={handleBarcodeScanned}
                  settings={settings}
                />

                {/* Register New Product Form placed directly in Scan tab */}
                <ProductRegisterForm
                  onAddProduct={handleCreateProduct}
                  products={products}
                  autoFilledBarcode={scannedBarcode}
                  onClearAutoFilledBarcode={() => setScannedBarcode(null)}
                  isSerialMode={isSerialMode}
                  setIsSerialMode={setIsSerialMode}
                />
              </div>

              {/* Scans Traffic session column */}
              <div id="session_scans_card" className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm flex flex-col justify-between h-[420px] lg:h-auto">
                <div className="flex items-center gap-3 border-b border-slate-100 pb-3.5">
                  <div className="bg-indigo-50 text-indigo-600 rounded-xl p-2">
                    <PackageOpen className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-xs font-black text-slate-800">تراکنش‌های اسکنر این نشست</h3>
                    <p className="text-[10px] text-slate-400 mt-0.5">بارکدهایی که در این دقایق اسکن شده‌اند</p>
                  </div>
                </div>

                <div className="flex-grow overflow-y-auto my-4 space-y-2.5 pr-1">
                  {sessionScans.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center text-slate-300 py-10">
                      <span className="text-2xl mb-2">📸</span>
                      <p className="text-[11px] font-bold">منتظر اولین اسکن با دوربین...</p>
                      <p className="text-[9px] mt-1 max-w-[160px]">موقعیت بارکد کالا را روبروی دوربین قرار دهید</p>
                    </div>
                  ) : (
                    sessionScans.map((scan, i) => (
                      <div
                        key={i}
                        className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between text-[11px]"
                      >
                        <div>
                          <span className="font-mono text-xs font-black text-indigo-600 block">{scan.barcode}</span>
                          <span className="text-[9px] text-slate-400 font-semibold block mt-1">{scan.timestamp}</span>
                        </div>
                        <span
                          className={`font-black text-[9px] px-2.5 py-1 rounded-lg ${
                            scan.status.includes('تعریف نشده')
                              ? 'bg-amber-50 text-amber-800 border border-amber-100'
                              : 'bg-emerald-50 text-emerald-800 border border-emerald-100'
                          }`}
                        >
                          {scan.status}
                        </span>
                      </div>
                    ))
                  )}
                </div>

                <button
                  id="btn_clear_session_log"
                  onClick={() => setSessionScans([])}
                  disabled={sessionScans.length === 0}
                  className="w-full py-2 bg-slate-50 hover:bg-slate-100 text-slate-500 rounded-xl text-[10px] font-bold border border-slate-150 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  تمیز کردن این گزارش نشست
                </button>
              </div>

            </div>

            {/* Scanning Guidelines Box */}
            <div className="bg-indigo-50/50 border border-indigo-100 rounded-2xl p-5 text-xs text-indigo-950 flex items-center gap-3.5">
              <span className="text-xl">💡</span>
              <div>
                <span className="font-black">راهنمای اسکن سریع و پی‌درپی:</span>
                <p className="text-[11px] text-slate-500 mt-1 font-semibold leading-relaxed">
                  هنگامی که وضعیت اسکن را روی «تراکنش ورود کالا» یا «تراکنش خروج کالا» در تنظیمات قرار دهید، اسکن کردن متوالی بارکد بلافاصله تعداد کالا را کم یا زیاد کرده و لاگ تراکنش را ثبت می‌کند. این یعنی نیاز به فرآیند زمان‌بر ورود و خروج دستی کالا نیست!
                </p>
              </div>
            </div>

          </div>
        )}
      </main>

      {/* 5. Footer credits */}
      <footer className="bg-white border-t border-slate-100 py-6 text-center text-xs text-slate-400 font-bold">
        <p>سامانه پی‌درپی اسکنر بارکد و برچسب‌گذاری هوشمند کالا</p>
        <p className="mt-1 font-medium opacity-80">همگام‌سازی شده با پایگاه داده مرکزی با لایه پشتیبان آفلاین محلی (LocalStorage)</p>
      </footer>

      {/* ==================== MODALS & OVERLAYS ==================== */}
      
      {/* 1. Edit Product Specification Modal Overlay */}
      {editingProduct && (
        <div id="modal_edit_overlay" className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-100 w-full max-w-md p-6 shadow-xl animate-scaleIn" dir="rtl">
            
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-5">
              <h3 className="text-sm font-black text-slate-800">ویرایش شناسنامه کالا</h3>
              <button
                id="btn_modal_close"
                onClick={() => setEditingProduct(null)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-50 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditProduct} className="space-y-4">
              
              <div>
                <label className="block text-[10px] font-bold text-slate-400 mb-1.5">بارکد کالا (غیرقابل تغییر)</label>
                <input
                  type="text"
                  value={editingProduct.barcode}
                  disabled
                  className="w-full text-xs font-mono font-bold border border-slate-100 rounded-xl px-4 py-2.5 bg-slate-100 text-slate-400 text-left"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 mb-2">نام یا عنوان کالا</label>
                <input
                  id="modal_input_name"
                  type="text"
                  value={editingProduct.name}
                  onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                  className="w-full text-xs font-semibold border border-slate-200 rounded-xl px-4 py-2.5 bg-slate-50 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-2">موجودی کالا</label>
                  <input
                    id="modal_input_quantity"
                    type="number"
                    min="0"
                    value={editingProduct.quantity}
                    onChange={(e) => setEditingProduct({ ...editingProduct, quantity: Number(e.target.value) })}
                    className="w-full text-xs font-semibold border border-slate-200 rounded-xl px-4 py-2.5 bg-slate-50 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-left"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-2">دسته‌بندی</label>
                  <input
                    id="modal_input_category"
                    type="text"
                    value={editingProduct.category || ''}
                    onChange={(e) => setEditingProduct({ ...editingProduct, category: e.target.value })}
                    className="w-full text-xs font-semibold border border-slate-200 rounded-xl px-4 py-2.5 bg-slate-50 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                    placeholder="مثال: شوینده"
                  />
                </div>

              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 mb-2">قیمت (تومان)</label>
                <input
                  id="modal_input_price"
                  type="number"
                  min="0"
                  value={editingProduct.price || ''}
                  onChange={(e) => setEditingProduct({ ...editingProduct, price: e.target.value ? Number(e.target.value) : undefined })}
                  className="w-full text-xs font-semibold border border-slate-200 rounded-xl px-4 py-2.5 bg-slate-50 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-left"
                  placeholder="مثال: 12000"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  id="btn_modal_save"
                  type="submit"
                  className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black transition-all shadow-sm"
                >
                  ذخیره تغییرات شناسنامه کالا
                </button>
                <button
                  id="btn_modal_cancel"
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="px-5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-xs font-black transition-all"
                >
                  انصراف
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* 2. Search Scanner Modal Overlay */}
      {isSearchingWithCamera && (
        <div id="modal_search_scan_overlay" className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-100 w-full max-w-md p-6 shadow-xl animate-scaleIn animate-fadeIn" dir="rtl">
            
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-5">
              <h3 className="text-sm font-black text-slate-800">اسکن بارکد جهت جستجو</h3>
              <button
                id="btn_modal_search_scan_close"
                onClick={() => setIsSearchingWithCamera(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-50 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="space-y-4">
              <p className="text-[11px] text-slate-500 font-semibold leading-relaxed">
                بارکد محصول مورد نظر را روبروی دوربین دستگاه خود قرار دهید تا بلافاصله در بانک اطلاعاتی جستجو شود.
              </p>
              
              <div className="rounded-2xl overflow-hidden border border-slate-100 bg-slate-950 aspect-video relative">
                <BarcodeScanner
                  onScanSuccess={(barcode) => {
                    setSearchQuery(barcode);
                    setIsSearchingWithCamera(false);
                    showNotification(`بارکد کالا (${barcode}) اسکن و جستجو شد.`, 'success');
                  }}
                  settings={{
                    ...settings,
                    soundEnabled: settings.soundEnabled,
                    restrictLength: false
                  }}
                />
              </div>
              
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsSearchingWithCamera(false)}
                  className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-xs font-black transition-all"
                >
                  بستن دوربین جستجو
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* 3. Printable QR Code Label Modal */}
      {qrProduct && (
        <QRCodeModal
          product={qrProduct}
          onClose={() => setQrProduct(null)}
        />
      )}

      {/* 4. Printable Inventory Report Modal */}
      {showPrintReportModal && (
        <PrintReportModal
          filteredProducts={filteredProducts}
          categoryFilter={categoryFilter}
          stockFilter={stockFilter}
          searchQuery={searchQuery}
          onClose={() => setShowPrintReportModal(false)}
        />
      )}

    </div>
  );
}
