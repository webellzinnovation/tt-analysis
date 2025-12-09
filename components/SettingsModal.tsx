import React, { useRef } from 'react';
import { Settings, Zap, Scale, Database, X, Check, Download, Upload, Key } from 'lucide-react';
import { AppSettings } from '../types';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AppSettings;
  onSave: (newSettings: AppSettings) => void;
  onResetData: () => void;
  onExportData: () => void;
  onImportData: (file: File) => void;
}

const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  settings,
  onSave,
  onResetData,
  onExportData,
  onImportData
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleToggleThinking = (level: 'standard' | 'deep') => {
    onSave({ ...settings, thinkingLevel: level });
  };

  const handleToggleUnits = (units: 'metric' | 'imperial') => {
    onSave({ ...settings, units: units });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      onImportData(e.target.files[0]);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity animate-in fade-in duration-200"
        onClick={onClose}
      />

      {/* Modal Card */}
      <div className="relative bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden transform transition-all animate-in zoom-in-95 duration-200 scale-100">
        
        {/* Header */}
        <div className="p-5 border-b border-gray-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
                <div className="bg-gray-100 p-2 rounded-lg">
                    <Settings className="w-5 h-5 text-gray-700" />
                </div>
                <h3 className="text-lg font-bold text-gray-900">Application Settings</h3>
            </div>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
                <X className="w-5 h-5" />
            </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-8 max-h-[70vh] overflow-y-auto">
            
            {/* API Key Configuration */}
            <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                    <Key className="w-4 h-4 text-emerald-500" />
                    <span>Gemini API Key</span>
                </div>
                <div className="bg-gray-50 p-3 rounded-xl border border-gray-200">
                    <input
                        type="password"
                        value={settings.apiKey || ''}
                        onChange={(e) => onSave({ ...settings, apiKey: e.target.value })}
                        placeholder="Enter your Gemini API Key (starts with AIza...)"
                        className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 mb-2"
                    />
                    <p className="text-xs text-gray-500 leading-relaxed">
                        Leave empty to use the system default key. 
                        <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer" className="text-emerald-600 hover:underline ml-1">
                            Get a key here.
                        </a>
                    </p>
                </div>
            </div>

            {/* Thinking Depth */}
            <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                    <Zap className="w-4 h-4 text-emerald-500" />
                    <span>AI Analysis Depth</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                    <button
                        onClick={() => handleToggleThinking('standard')}
                        className={`p-3 rounded-xl border text-left transition-all ${
                            settings.thinkingLevel === 'standard' 
                            ? 'bg-emerald-50 border-emerald-500 ring-1 ring-emerald-500' 
                            : 'bg-white border-gray-200 hover:border-emerald-200'
                        }`}
                    >
                        <div className="font-semibold text-sm mb-1 text-gray-900">Standard</div>
                        <div className="text-xs text-gray-500">Fast responses. Good for quick gear checks.</div>
                    </button>
                    <button
                        onClick={() => handleToggleThinking('deep')}
                        className={`p-3 rounded-xl border text-left transition-all ${
                            settings.thinkingLevel === 'deep' 
                            ? 'bg-purple-50 border-purple-500 ring-1 ring-purple-500' 
                            : 'bg-white border-gray-200 hover:border-purple-200'
                        }`}
                    >
                        <div className="flex items-center gap-1.5 font-semibold text-sm mb-1 text-gray-900">
                            Deep Physics
                            <span className="text-[10px] bg-purple-100 text-purple-700 px-1 rounded font-bold">PRO</span>
                        </div>
                        <div className="text-xs text-gray-500">Complex mechanical reasoning (slower).</div>
                    </button>
                </div>
            </div>

            {/* Units */}
            <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                    <Scale className="w-4 h-4 text-blue-500" />
                    <span>Measurement Units</span>
                </div>
                <div className="flex bg-gray-100 p-1 rounded-lg">
                    <button 
                        onClick={() => handleToggleUnits('metric')}
                        className={`flex-1 py-1.5 text-sm font-medium rounded-md transition-all ${
                            settings.units === 'metric' ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500 hover:text-gray-700'
                        }`}
                    >
                        Metric (g, mm)
                    </button>
                    <button 
                        onClick={() => handleToggleUnits('imperial')}
                        className={`flex-1 py-1.5 text-sm font-medium rounded-md transition-all ${
                            settings.units === 'imperial' ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500 hover:text-gray-700'
                        }`}
                    >
                        Imperial (oz, in)
                    </button>
                </div>
            </div>

            {/* Data Management */}
            <div className="pt-6 border-t border-gray-100 space-y-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                    <Database className="w-4 h-4 text-gray-500" />
                    <span>Data Management</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                    <button
                        onClick={onExportData}
                        className="flex items-center justify-center gap-2 py-2.5 px-4 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors text-sm font-medium text-gray-700"
                    >
                        <Download className="w-4 h-4" /> Export JSON
                    </button>
                    <button
                        onClick={() => fileInputRef.current?.click()}
                        className="flex items-center justify-center gap-2 py-2.5 px-4 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors text-sm font-medium text-gray-700"
                    >
                        <Upload className="w-4 h-4" /> Import JSON
                    </button>
                    <input
                        type="file"
                        ref={fileInputRef}
                        onChange={handleFileChange}
                        accept="application/json"
                        className="hidden"
                    />
                </div>
            </div>

            {/* Danger Zone */}
            <div className="pt-4 border-t border-gray-100">
                <button 
                    onClick={onResetData}
                    className="w-full py-2 px-4 border border-red-200 text-red-600 rounded-xl hover:bg-red-50 transition-colors text-sm font-medium"
                >
                    Reset All Application Data
                </button>
            </div>

        </div>
      </div>
    </div>
  );
};

export default SettingsModal;