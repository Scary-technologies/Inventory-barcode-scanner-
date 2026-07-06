import { useState, useEffect, useRef } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, CameraOff, RefreshCw, Volume2, VolumeX, AlertCircle, CheckCircle2 } from 'lucide-react';
import { BarcodeSettings } from '../types';

interface BarcodeScannerProps {
  onScanSuccess: (barcode: string) => void;
  settings: BarcodeSettings;
}

export default function BarcodeScanner({ onScanSuccess, settings }: BarcodeScannerProps) {
  const [cameras, setCameras] = useState<any[]>([]);
  const [selectedCameraId, setSelectedCameraId] = useState<string>('');
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [scanWarning, setScanWarning] = useState<string | null>(null);
  const [lastScannedCode, setLastScannedCode] = useState<string | null>(null);
  const [soundMuted, setSoundMuted] = useState<boolean>(!settings.soundEnabled);

  const qrCodeRegionId = "html5-qr-code-full-region";
  const html5QrcodeRef = useRef<Html5Qrcode | null>(null);
  const lastScanTimeRef = useRef<number>(0);

  // Sync mute state from settings
  useEffect(() => {
    setSoundMuted(!settings.soundEnabled);
  }, [settings.soundEnabled]);

  // Enumerate cameras on mount
  useEffect(() => {
    Html5Qrcode.getCameras()
      .then((devices) => {
        if (devices && devices.length > 0) {
          setCameras(devices);
          // Auto-select the back/environment camera if available
          const backCam = devices.find(
            (device) =>
              device.label.toLowerCase().includes('back') ||
              device.label.toLowerCase().includes('rear') ||
              device.label.toLowerCase().includes('environment')
          );
          setSelectedCameraId(backCam ? backCam.id : devices[0].id);
        }
      })
      .catch((err) => {
        console.log('Camera enumeration postponed until interaction:', err.message || err);
      });

    return () => {
      if (html5QrcodeRef.current && html5QrcodeRef.current.isScanning) {
        html5QrcodeRef.current.stop().catch(console.error);
      }
    };
  }, []);

  // Web Audio API beep generator (no static asset required, works everywhere!)
  const playBeep = () => {
    if (soundMuted) return;
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);

      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(880, audioCtx.currentTime); // A5 note (pleasant high beep)
      gainNode.gain.setValueAtTime(0, audioCtx.currentTime);
      gainNode.gain.linearRampToValueAtTime(0.1, audioCtx.currentTime + 0.05);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.25);

      oscillator.start(audioCtx.currentTime);
      oscillator.stop(audioCtx.currentTime + 0.25);
    } catch (e) {
      console.error('Audio beep generation error:', e);
    }
  };

  const startScanner = async (cameraId: any) => {
    if (!cameraId) return;
    setScanError(null);
    setScanWarning(null);

    // Stop existing scanner if running
    if (html5QrcodeRef.current) {
      try {
        await html5QrcodeRef.current.stop();
      } catch (e) {
        // Safe to ignore
      }
    }

    const html5Qrcode = new Html5Qrcode(qrCodeRegionId);
    html5QrcodeRef.current = html5Qrcode;

    setIsScanning(true);

    try {
      await html5Qrcode.start(
        cameraId,
        {
          fps: 15,
          qrbox: (width, height) => {
            // Rectangular box suitable for standard barcodes (wider than tall)
            const boxWidth = Math.min(width * 0.8, 320);
            const boxHeight = Math.min(height * 0.4, 160);
            return { width: boxWidth, height: boxHeight };
          },
          aspectRatio: 1.777778, // 16:9 widescreen
        },
        (decodedText) => {
          const now = Date.now();
          // Debounce continuous scanning (prevent scan double triggers within 2 seconds for the same barcode)
          if (decodedText === lastScannedCode && now - lastScanTimeRef.current < 2000) {
            return;
          }

          // Length filter validation
          if (settings.restrictLength && settings.allowedLengths.length > 0) {
            if (!settings.allowedLengths.includes(decodedText.length)) {
              setScanWarning(`طول بارکد اسکن شده (${decodedText.length}) مجاز نیست.`);
              return;
            }
          }

          setScanWarning(null);
          setLastScannedCode(decodedText);
          lastScanTimeRef.current = now;
          playBeep();
          onScanSuccess(decodedText);
        },
        (_errorMessage) => {
          // Silent callback, html5-qrcode scans frames very rapidly
        }
      );
    } catch (err: any) {
      console.error('Failed to start scanner', err);
      setScanError(`عدم امکان اجرای دوربین: ${err.message || err}`);
      setIsScanning(false);
    }
  };

  const stopScanner = async () => {
    if (html5QrcodeRef.current) {
      try {
        await html5QrcodeRef.current.stop();
        setIsScanning(false);
      } catch (err) {
        console.error('Failed to stop scanner', err);
      }
    }
  };

  const toggleScanState = () => {
    setScanError(null);
    if (isScanning) {
      stopScanner();
    } else {
      if (selectedCameraId) {
        startScanner(selectedCameraId);
      } else {
        // Fallback to direct environment selection
        startScanner({ facingMode: 'environment' }).catch((err) => {
          console.warn('Failed environment mode scanner, enumerating devices...', err);
          Html5Qrcode.getCameras().then((devices) => {
            if (devices && devices.length > 0) {
              setCameras(devices);
              const backCam = devices.find(
                (device) =>
                  device.label.toLowerCase().includes('back') ||
                  device.label.toLowerCase().includes('rear') ||
                  device.label.toLowerCase().includes('environment')
              );
              const defaultId = backCam ? backCam.id : devices[0].id;
              setSelectedCameraId(defaultId);
              startScanner(defaultId);
            } else {
              setScanError('هیچ دوربینی یافت نشد.');
            }
          }).catch((enumErr) => {
            console.error('Error getting cameras on click', enumErr);
            setScanError('خطا در دسترسی به دوربین. لطفاً مجوز دسترسی را بررسی نمایید.');
          });
        });
      }
    }
  };

  return (
    <div id="barcode_scanner_container" className="bg-white border border-slate-100 rounded-2xl shadow-sm overflow-hidden p-6 transition-all-300 hover:shadow-md">
      <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-5">
        <div className="flex items-center gap-3">
          <div className="bg-indigo-50 text-indigo-600 rounded-xl p-2.5">
            <Camera className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-black text-slate-800">اسکنر آنلاین و زنده بارکد</h2>
            <p className="text-[11px] text-slate-400 mt-0.5">اسکن مستقیم با استفاده از دوربین گوشی یا وب‌کم</p>
          </div>
        </div>
        <button
          id="btn_toggle_audio"
          onClick={() => setSoundMuted(!soundMuted)}
          className={`p-2.5 rounded-xl border border-slate-100 transition-all ${
            soundMuted ? 'text-slate-400 bg-slate-50' : 'text-indigo-600 bg-indigo-50 border-indigo-100'
          }`}
          title={soundMuted ? "بی‌صدا" : "صدای بوق فعال"}
        >
          {soundMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>
      </div>

      {/* Camera Selection Dropdown */}
      <div className="mb-4 flex items-center gap-2">
        <select
          id="select_camera_device"
          value={selectedCameraId}
          onChange={(e) => {
            const nextCamId = e.target.value;
            setSelectedCameraId(nextCamId);
            if (isScanning) {
              startScanner(nextCamId);
            }
          }}
          className="flex-1 text-xs border border-slate-200 rounded-xl px-3 py-2.5 bg-slate-50 text-slate-700 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
          disabled={cameras.length === 0}
        >
          {cameras.length === 0 ? (
            <option value="">درحال بارگذاری لیست دوربین‌ها...</option>
          ) : (
            cameras.map((cam) => (
              <option key={cam.id} value={cam.id}>
                {cam.label || `دوربین شماره ${cameras.indexOf(cam) + 1}`}
              </option>
            ))
          )}
        </select>
        <button
          id="btn_refresh_cameras"
          onClick={() => {
            Html5Qrcode.getCameras().then((devices) => {
              if (devices && devices.length > 0) {
                setCameras(devices);
                if (!selectedCameraId) setSelectedCameraId(devices[0].id);
              }
            });
          }}
          className="p-2.5 rounded-xl border border-slate-200 bg-white text-slate-500 hover:text-indigo-600 hover:bg-indigo-50/50 hover:border-indigo-100 transition-all"
          title="بروزرسانی لیست دوربین‌ها"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* Scanner Visual Container */}
      <div className="relative bg-slate-900 rounded-2xl aspect-[1.777778] overflow-hidden flex flex-col items-center justify-center border border-slate-800">
        <div 
          id={qrCodeRegionId} 
          className="w-full h-full absolute top-0 left-0" 
          style={{ display: isScanning ? 'block' : 'none' }}
        ></div>

        {!isScanning && (
          <div className="flex flex-col items-center text-center p-6 z-10">
            <div className="bg-slate-800/80 rounded-full p-4 mb-3 border border-slate-700 animate-pulse">
              <CameraOff className="w-8 h-8 text-indigo-400" />
            </div>
            <p className="text-xs font-bold text-slate-300">دوربین غیرفعال است</p>
            <p className="text-[10px] text-slate-400 mt-1 max-w-[240px]">برای استفاده از دوربین در حالت پی‌درپی دکمه فعال‌سازی را فشار دهید</p>
          </div>
        )}

        {/* Dynamic laser scan line overlay when scanning */}
        {isScanning && (
          <div className="absolute top-0 left-0 w-full h-full pointer-events-none z-10 flex flex-col justify-between">
            {/* Visual Red Laser Line */}
            <div className="w-full h-[2px] bg-red-500 shadow-[0_0_10px_#ef4444] animate-[bounce_3s_infinite] absolute top-1/2"></div>
            {/* Corner styling widgets */}
            <div className="absolute top-4 right-4 w-4 h-4 border-t-2 border-r-2 border-indigo-500 rounded-tr"></div>
            <div className="absolute top-4 left-4 w-4 h-4 border-t-2 border-l-2 border-indigo-500 rounded-tl"></div>
            <div className="absolute bottom-4 right-4 w-4 h-4 border-b-2 border-r-2 border-indigo-500 rounded-br"></div>
            <div className="absolute bottom-4 left-4 w-4 h-4 border-b-2 border-l-2 border-indigo-500 rounded-bl"></div>
          </div>
        )}
      </div>

      {/* Controller Buttons */}
      <div className="mt-5">
        <button
          id="btn_start_stop_scan"
          onClick={toggleScanState}
          className={`w-full py-3 px-4 rounded-xl text-xs font-black flex items-center justify-center gap-2 shadow-sm transition-all ${
            isScanning
              ? 'bg-rose-500 hover:bg-rose-600 text-white shadow-rose-100'
              : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-100'
          }`}
        >
          {isScanning ? (
            <>
              <CameraOff className="w-4 h-4" />
              <span>توقف اسکن زنده دوربین</span>
            </>
          ) : (
            <>
              <Camera className="w-4 h-4" />
              <span>فعال‌سازی دوربین و شروع اسکن</span>
            </>
          )}
        </button>
      </div>

      {/* Scanner Notifications and Feedback */}
      {scanError && (
        <div id="scan_error_alert" className="mt-4 bg-rose-50 border border-rose-100 rounded-xl p-3 flex items-start gap-2 text-[11px] text-rose-800 font-bold">
          <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
          <span>{scanError}</span>
        </div>
      )}

      {scanWarning && (
        <div id="scan_warning_alert" className="mt-4 bg-amber-50 border border-amber-100 rounded-xl p-3 flex items-start gap-2 text-[11px] text-amber-800 font-bold">
          <AlertCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
          <span>{scanWarning}</span>
        </div>
      )}

      {lastScannedCode && (
        <div id="last_scanned_badge" className="mt-4 bg-emerald-50 border border-emerald-100 rounded-xl p-3 flex items-center justify-between text-[11px] font-bold">
          <div className="flex items-center gap-2 text-emerald-800">
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            <span>آخرین اسکن موفق:</span>
          </div>
          <span className="font-mono text-emerald-700 bg-white border border-emerald-100 px-2 py-1 rounded-md text-xs">{lastScannedCode}</span>
        </div>
      )}
    </div>
  );
}
