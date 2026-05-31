import { useState } from 'react';
import { CheckCircle2, XCircle, Zap, AlertTriangle, Info, X } from 'lucide-react';
import { ARDUINO_PINS, type WiringPin } from '../data/sensors';

interface WiringEngineProps {
  sensorTitle: string;
  wiringPins: WiringPin[];
  darkMode: boolean;
  onSuccess: (selections: Record<string, string>) => void;
  alreadyCompleted: boolean;
}

export function WiringEngine({ sensorTitle, wiringPins, darkMode, onSuccess, alreadyCompleted }: WiringEngineProps) {
  const [selections, setSelections] = useState<Record<string, string>>(() =>
    Object.fromEntries(wiringPins.map(p => [p.sensorPin, '']))
  );
  const [status, setStatus] = useState<'idle' | 'error' | 'warning' | 'success'>(alreadyCompleted ? 'success' : 'idle');
  const [errorPins, setErrorPins] = useState<string[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [showGuide, setShowGuide] = useState(false);

  const handleChange = (sensorPin: string, value: string) => {
    setSelections(prev => ({ ...prev, [sensorPin]: value }));
    if (status !== 'idle') {
      setStatus('idle');
      setErrorPins([]);
    }
  };

  const checkWiring = () => {
    const wrong: string[] = [];
    const warn: string[] = [];

    for (const pin of wiringPins) {
      const val = selections[pin.sensorPin];
      const type = pin.sensorPin;
      const optimal = pin.correctArduinoPin;

      if (!val) {
        wrong.push(type);
        continue;
      }

      // 1. Ground wajib GND
      if (type === 'GND') {
        if (val !== 'GND') wrong.push(type);
      } 
      // 2. VCC harus Power, tapi beri peringatan jika tidak optimal
      else if (type === 'VCC') {
        if (val !== '3.3V' && val !== '5V') {
          wrong.push(type);
        } else if (val !== optimal) {
          warn.push(`Pin VCC dihubungkan ke ${val}. Sebaiknya gunakan ${optimal} sesuai datasheet agar sensor lebih stabil/aman.`);
        }
      } 
      // 3. Pin Digital (Bebas asal berawalan D)
      else if (['DATA', 'TRIG', 'ECHO', 'DOUT', 'OUT', 'SIG'].includes(type)) {
        if (!val.startsWith('D')) wrong.push(type);
      } 
      // 4. Pin Analog (Bebas asal berawalan A)
      else if (['AOUT'].includes(type)) {
        if (!val.startsWith('A')) wrong.push(type);
      } 
      // 5. I2C (Wajib A4 dan A5 secara hardware di Arduino Uno)
      else if (type === 'SDA') {
        if (val !== 'A4') wrong.push(type);
      }
      else if (type === 'SCL') {
        if (val !== 'A5') wrong.push(type);
      }
    }

    if (wrong.length > 0) {
      setStatus('error');
      setErrorPins(wrong);
      setWarnings([]);
    } else if (warn.length > 0) {
      setStatus('warning');
      setErrorPins([]);
      setWarnings(warn);
      onSuccess(selections); 
    } else {
      setStatus('success');
      setErrorPins([]);
      setWarnings([]);
      onSuccess(selections); 
    }
  };

  const pinColors: Record<string, string> = {
    VCC: darkMode ? 'text-red-400' : 'text-red-600',
    GND: darkMode ? 'text-slate-400' : 'text-slate-600',
    DATA: darkMode ? 'text-cyan-400' : 'text-cyan-600',
    TRIG: darkMode ? 'text-yellow-400' : 'text-yellow-600',
    ECHO: darkMode ? 'text-orange-400' : 'text-orange-600',
    AOUT: darkMode ? 'text-green-400' : 'text-green-600',
    DOUT: darkMode ? 'text-blue-400' : 'text-blue-600',
    OUT: darkMode ? 'text-purple-400' : 'text-purple-600',
    SIG: darkMode ? 'text-teal-400' : 'text-teal-600',
    SDA: darkMode ? 'text-pink-400' : 'text-pink-600',
    SCL: darkMode ? 'text-violet-400' : 'text-violet-600',
  };

  if (alreadyCompleted || status === 'success' || status === 'warning') {
    const isWarn = status === 'warning';
    return (
      <div className={`rounded-xl p-5 border ${
        isWarn 
          ? darkMode ? 'bg-yellow-950/30 border-yellow-900/50' : 'bg-yellow-50 border-yellow-200'
          : darkMode ? 'bg-green-950/30 border-green-900/50' : 'bg-green-50 border-green-200'
      }`}>
        <div className="flex items-center gap-3">
          {isWarn ? (
            <AlertTriangle className={`w-6 h-6 flex-shrink-0 ${darkMode ? 'text-yellow-400' : 'text-yellow-600'}`} />
          ) : (
            <CheckCircle2 className={`w-6 h-6 flex-shrink-0 ${darkMode ? 'text-green-400' : 'text-green-600'}`} />
          )}
          <div>
            <p className={`font-bold ${
              isWarn 
                ? darkMode ? 'text-yellow-300' : 'text-yellow-800' 
                : darkMode ? 'text-green-300' : 'text-green-800'
            }`}>
              {isWarn ? 'Wiring Kurang Tepat, Tapi Bisa Jalan!' : 'Wiring Benar! Modul Selesai'}
            </p>
            <p className={`text-sm mt-0.5 ${
              isWarn 
                ? darkMode ? 'text-yellow-500' : 'text-yellow-700' 
                : darkMode ? 'text-green-500' : 'text-green-600'
            }`}>
              Koneksi pin {sensorTitle} ke Arduino {isWarn ? 'berhasil dengan catatan.' : 'sudah tepat.'}
            </p>
          </div>
        </div>
        
        {/* Pesan warning edukasi jika pilihan voltase kurang optimal */}
        {isWarn && (
          <div className="mt-3 space-y-1 border-l-2 border-yellow-500/50 pl-3">
            {warnings.map((w, i) => (
              <p key={i} className={`text-xs italic ${darkMode ? 'text-yellow-400' : 'text-yellow-700'}`}>
                💡 {w}
              </p>
            ))}
          </div>
        )}

        {/* Menampilkan mapping pin yang dipilih secara dinamis */}
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-2">
          {wiringPins.map(pin => (
            <div key={pin.sensorPin} className={`flex items-center gap-2 text-xs rounded-lg px-3 py-2 ${
              darkMode ? 'bg-green-950/50' : 'bg-green-100'
            }`}>
              <span className={`font-mono font-bold ${pinColors[pin.sensorPin] ?? (darkMode ? 'text-white' : 'text-slate-800')}`}>
                {pin.sensorPin}
              </span>
              <span className={darkMode ? 'text-green-600' : 'text-green-400'}>→</span>
              <span className={`font-mono font-bold ${darkMode ? 'text-white' : 'text-slate-800'}`}>
                {/* Fallback ke nilai optimal kalau selections kosong */}
                {selections[pin.sensorPin] || pin.correctArduinoPin}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={`rounded-xl border overflow-hidden ${
      darkMode ? 'bg-dark-900/60 border-purple-900/40' : 'bg-slate-50 border-slate-200'
    }`}>
      {/* Header */}
      <div className={`px-5 py-3 border-b flex items-center gap-2 ${
        darkMode ? 'bg-purple-950/40 border-purple-900/40' : 'bg-purple-50 border-purple-100'
      }`}>
        <Zap className={`w-4 h-4 ${darkMode ? 'text-purple-400' : 'text-purple-600'}`} />
        <span className={`font-semibold text-sm ${darkMode ? 'text-purple-300' : 'text-purple-800'}`}>
          Virtual Wiring Engine
        </span>

        {/* Tombol Panduan Pin Baru */}
        <button 
          onClick={() => setShowGuide(!showGuide)}
          className={`ml-auto flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium transition-colors duration-200 ${
            showGuide 
              ? 'bg-blue-500 text-white' 
              : darkMode 
                ? 'bg-blue-900/40 text-blue-300 hover:bg-blue-800/60' 
                : 'bg-blue-100 text-blue-700 hover:bg-blue-200'
          }`}
          title="Buka Panduan Pin"
        >
          {showGuide ? <X className="w-3.5 h-3.5" /> : <Info className="w-3.5 h-3.5" />}
          <span>Panduan</span>
        </button>
      </div>

      {/* Area Teks Panduan yang bisa di-toggle */}
      {showGuide && (
        <div className={`px-5 py-4 border-b text-xs leading-relaxed space-y-2 ${
          darkMode ? 'bg-blue-950/20 border-blue-900/40 text-blue-200' : 'bg-blue-50/50 border-blue-100 text-blue-800'
        }`}>
          <p className="font-bold mb-1">Panduan Memilih Pin Arduino:</p>
          <ul className="list-disc pl-4 space-y-1">
            <li><span className="font-bold">VCC:</span> Wajib ke sumber tegangan (biasanya <span className="font-mono bg-blue-100 dark:bg-blue-900/50 px-1 rounded">5V</span> atau <span className="font-mono bg-blue-100 dark:bg-blue-900/50 px-1 rounded">3.3V</span> sesuai datasheet).</li>
            <li><span className="font-bold">GND:</span> Wajib ke pin <span className="font-mono bg-blue-100 dark:bg-blue-900/50 px-1 rounded">GND</span> (Ground).</li>
            <li><span className="font-bold">Digital (OUT, DOUT, TRIG, dll):</span> Bebas pilih pin yang berawalan <span className="font-mono bg-blue-100 dark:bg-blue-900/50 px-1 rounded">D</span> (contoh: D2, D3).</li>
            <li><span className="font-bold">Analog (AOUT):</span> Bebas pilih pin yang berawalan <span className="font-mono bg-blue-100 dark:bg-blue-900/50 px-1 rounded">A</span> (contoh: A0, A1).</li>
            <li><span className="font-bold">SDA & SCL (I2C):</span> Di Arduino Uno, SDA wajib ke <span className="font-mono bg-blue-100 dark:bg-blue-900/50 px-1 rounded">A4</span> dan SCL wajib ke <span className="font-mono bg-blue-100 dark:bg-blue-900/50 px-1 rounded">A5</span>.</li>
          </ul>
        </div>
      )}

      {/* Pin grid */}
      <div className="p-5 space-y-3">
        {/* Column labels */}
        <div className="grid grid-cols-3 gap-3 mb-1">
          <div className={`text-xs font-semibold uppercase tracking-wide ${darkMode ? 'text-purple-500' : 'text-purple-400'}`}>
            Sensor Pin
          </div>
          <div className={`text-xs font-semibold uppercase tracking-wide col-span-2 ${darkMode ? 'text-purple-500' : 'text-purple-400'}`}>
            Arduino Pin
          </div>
        </div>

        {wiringPins.map(pin => {
          const isError = errorPins.includes(pin.sensorPin);
          return (
            <div key={pin.sensorPin} className="grid grid-cols-3 gap-3 items-center">
              {/* Sensor pin */}
              <div className={`flex flex-col gap-0.5`}>
                <span className={`font-mono font-bold text-sm ${pinColors[pin.sensorPin] ?? (darkMode ? 'text-white' : 'text-slate-800')}`}>
                  {pin.sensorPin}
                </span>
                <span className={`text-xs ${darkMode ? 'text-slate-500' : 'text-slate-400'}`}>
                  {pin.label}
                </span>
              </div>

              {/* Arrow + Select */}
              <div className="col-span-2 flex items-center gap-2">
                <span className={`text-lg ${darkMode ? 'text-purple-700' : 'text-purple-300'}`}>→</span>
                <div className="flex-1 relative">
                  <select
                    value={selections[pin.sensorPin]}
                    onChange={e => handleChange(pin.sensorPin, e.target.value)}
                    className={`w-full rounded-lg px-3 py-2 text-sm font-mono appearance-none cursor-pointer transition-all duration-200 outline-none border ${
                      isError
                        ? darkMode
                          ? 'bg-red-950/40 border-red-700/60 text-red-300 focus:border-red-500'
                          : 'bg-red-50 border-red-300 text-red-700 focus:border-red-500'
                        : darkMode
                          ? 'bg-dark-800 border-purple-900/50 text-white focus:border-purple-500 hover:border-purple-700'
                          : 'bg-white border-slate-200 text-slate-800 focus:border-purple-400 hover:border-purple-300'
                    }`}
                  >
                    <option value="">-- Pilih Pin --</option>
                    {ARDUINO_PINS.map(ap => (
                      <option key={ap} value={ap}>{ap}</option>
                    ))}
                  </select>
                  {isError && (
                    <XCircle className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-red-400 pointer-events-none" />
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Error alert dengan teks panduan baru */}
      {status === 'error' && (
        <div className={`mx-5 mb-3 rounded-lg p-3 flex items-start gap-2 ${
          darkMode ? 'bg-red-950/40 border border-red-900/60' : 'bg-red-50 border border-red-200'
        }`}>
          <AlertTriangle className={`w-4 h-4 flex-shrink-0 mt-0.5 ${darkMode ? 'text-red-400' : 'text-red-600'}`} />
          <div>
            <p className={`text-sm font-semibold ${darkMode ? 'text-red-300' : 'text-red-700'}`}>
              Wiring salah!
            </p>
            <p className={`text-xs mt-0.5 leading-relaxed ${darkMode ? 'text-red-500' : 'text-red-600'}`}>
              Pin <span className="font-mono font-bold">{errorPins.join(', ')}</span> tidak tepat. Silakan klik tombol <strong>Panduan</strong> di atas atau periksa kembali datasheet.
            </p>
          </div>
        </div>
      )}

      {/* Submit */}
      <div className="px-5 pb-5">
        <button
          onClick={checkWiring}
          disabled={wiringPins.some(p => !selections[p.sensorPin])}
          className={`w-full py-3 rounded-xl font-bold text-sm transition-all duration-200
            disabled:opacity-40 disabled:cursor-not-allowed
            hover:scale-[1.02] active:scale-95
            ${darkMode
              ? 'bg-gradient-to-r from-purple-700 to-purple-500 text-white hover:from-purple-600 hover:to-purple-400 disabled:hover:scale-100 neon-glow-purple'
              : 'bg-gradient-to-r from-purple-700 to-purple-500 text-white hover:from-purple-600 hover:to-purple-400 disabled:hover:scale-100 shadow-lg shadow-purple-200'
            }`}
        >
          Cek Wiring
        </button>
      </div>
    </div>
  );
}