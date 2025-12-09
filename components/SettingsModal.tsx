import React from 'react';
import { Settings, Zap, Scale, Database, X, Check } from 'lucide-react';
import { AppSettings } from '../types';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AppSettings;
  onSave: (newSettings: AppSettings) => void;
  onResetData: () => void;
}

const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  settings,
  onSave,
  onResetData
}) => {
  if (!isOpen) return null;

  const handleToggleThinking = (level: 'standard' | 'deep') => {
    onSave({ ...settings, thinkingLevel: level });
  };

  const handleToggleUnits = (units: 'metric' | 'imperial') => {
    onSave({ ...settings, units: units });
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
        <div className="p-6 space-y-8">
            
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

            {/* Danger Zone */}
            <div className="pt-6 border-t border-gray-100">
                <div className="flex items-center gap-2 text-sm font-semibold text-red-600 mb-3">
                    <Database className="w-4 h-4" />
                    <span>Danger Zone</span>
                </div>
                <button 
                    onClick={onResetData}
                    className="w-full py-2 px-4 border border-red-200 text-red-600 rounded-xl hover:bg-red-50 transition-colors text-sm font-medium"
                >
                    Reset All Application Data
                </button>
                <p className="text-xs text-gray-400 mt-2 text-center">
                    This will delete all player profiles and chat history permanently.
                </p>
            </div>

        </div>
      </div>
    </div>
  );
};

export default SettingsModal;
