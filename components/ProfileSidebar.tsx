import React, { useState, useRef } from 'react';
import { PlayerProfile } from '../types';
import { Settings, Shield, ChevronRight, Zap, PenTool, History, Video, Upload, Activity, AlertCircle, Crosshair, Map, X, Check } from 'lucide-react';

interface ProfileSidebarProps {
  profile: PlayerProfile;
  setProfile: React.Dispatch<React.SetStateAction<PlayerProfile>>;
  isOpen: boolean;
  onClose: () => void;
  onQuickPrompt: (text: string) => void;
  onAnalyzeLoadout: () => void;
  onOpenSettings: () => void;
  onAnalyzeVideo: (file: File, description: string) => void;
  isAnalyzingVideo: boolean;
}

const ProfileSidebar: React.FC<ProfileSidebarProps> = ({ 
  profile, 
  setProfile, 
  isOpen, 
  onClose, 
  onQuickPrompt, 
  onAnalyzeLoadout,
  onOpenSettings,
  onAnalyzeVideo,
  isAnalyzingVideo
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [playerDescription, setPlayerDescription] = useState('');
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setProfile(prev => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
      // Do not trigger upload yet, wait for user to confirm identity
    }
  };

  const handleStartAnalysis = () => {
      if (selectedFile) {
          onAnalyzeVideo(selectedFile, playerDescription);
          // Cleanup
          setSelectedFile(null);
          setPlayerDescription('');
          if (fileInputRef.current) fileInputRef.current.value = '';
      }
  };

  const handleCancelAnalysis = () => {
      setSelectedFile(null);
      setPlayerDescription('');
      if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const suggestions = [
    { label: "Analyze my Blade", prompt: "Analyze the mechanics of my current blade. Is it suitable for looping?" },
    { label: "Suggest Forehand Upgrade", prompt: "I need more arc and spin on my forehand. Suggest a rubber upgrade." },
    { label: "Inner vs Outer Carbon", prompt: "Explain the difference between Innerforce ALC and Viscaria structures." },
  ];

  return (
    <div
      className={`fixed inset-y-0 right-0 z-50 w-80 bg-white shadow-xl transform transition-transform duration-300 ease-in-out ${
        isOpen ? 'translate-x-0' : 'translate-x-full'
      } lg:relative lg:translate-x-0 lg:w-[340px] lg:shadow-none border-l border-gray-200 flex flex-col h-full overflow-hidden`}
    >
      <div className="flex-1 overflow-y-auto scrollbar-hide">
        {/* Header */}
        <div className="p-6 pb-2 flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
            <History className="w-5 h-5 text-gray-400" />
            <span className="flex flex-col">
                <span>Player</span>
                <span className="text-gray-400 font-normal text-sm">DNA & History</span>
            </span>
          </h2>
          <div className="flex items-center gap-2">
             <button onClick={onClose} className="lg:hidden text-gray-400">Close</button>
             <button 
                onClick={onOpenSettings}
                className="p-2 bg-gray-100 rounded-lg cursor-pointer hover:bg-gray-200 transition-colors"
                title="Application Settings"
             >
                <Settings className="w-5 h-5 text-gray-500" />
             </button>
          </div>
        </div>

        {/* Player DNA Section */}
        <div className="px-6 py-4">
             <div className="flex items-center justify-between mb-3">
                 <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Analysis Profile</h3>
                 
                 {/* Default Upload Button (Only show if not selecting file) */}
                 {!selectedFile && (
                    <button 
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isAnalyzingVideo}
                        className="flex items-center gap-1.5 text-xs bg-emerald-50 text-emerald-700 px-2 py-1 rounded-md font-medium hover:bg-emerald-100 transition-colors disabled:opacity-50"
                    >
                        {isAnalyzingVideo ? (
                            <span className="animate-spin">⌛</span>
                        ) : (
                            <Video className="w-3.5 h-3.5" />
                        )}
                        {isAnalyzingVideo ? "Analyzing..." : "Analyze Video"}
                    </button>
                 )}

                 <input 
                    type="file" 
                    ref={fileInputRef} 
                    onChange={handleFileChange} 
                    accept="video/mp4,video/quicktime,video/webm" 
                    className="hidden" 
                 />
             </div>

             {/* Identification Step UI */}
             {selectedFile && !isAnalyzingVideo && (
                 <div className="bg-emerald-50/50 border border-emerald-100 rounded-xl p-3 mb-4 animate-in fade-in zoom-in-95 duration-200">
                     <p className="text-xs font-semibold text-gray-700 mb-1 truncate">
                        File: {selectedFile.name}
                     </p>
                     <p className="text-[10px] text-gray-500 mb-2">
                        Identify the player (e.g. "Red Shirt", "Near Side")
                     </p>
                     <input 
                        type="text"
                        value={playerDescription}
                        onChange={(e) => setPlayerDescription(e.target.value)}
                        placeholder="Who are you in the video?"
                        className="w-full text-xs p-2 rounded border border-gray-200 mb-2 focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                     />
                     <div className="flex gap-2">
                         <button 
                            onClick={handleCancelAnalysis}
                            className="flex-1 py-1.5 bg-white border border-gray-200 rounded-lg text-xs font-medium text-gray-500 hover:text-gray-700"
                         >
                            Cancel
                         </button>
                         <button 
                            onClick={handleStartAnalysis}
                            className="flex-1 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-medium hover:bg-emerald-700 shadow-sm"
                         >
                            Analyze
                         </button>
                     </div>
                 </div>
             )}

             {profile.analysis ? (
                 <div className="space-y-3">
                    {/* Strengths */}
                    <div className="bg-gray-50 rounded-xl p-3 border border-gray-100">
                        <div className="flex items-center gap-2 mb-2">
                             <Activity className="w-3.5 h-3.5 text-emerald-500" />
                             <span className="text-xs font-bold text-gray-700">Strengths</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                            {profile.analysis.strengths.map((s, i) => (
                                <span key={i} className="text-[10px] bg-white border border-gray-200 px-1.5 py-0.5 rounded text-gray-600">
                                    {s}
                                </span>
                            ))}
                        </div>
                    </div>

                    {/* Weaknesses */}
                    <div className="bg-gray-50 rounded-xl p-3 border border-gray-100">
                        <div className="flex items-center gap-2 mb-2">
                             <AlertCircle className="w-3.5 h-3.5 text-amber-500" />
                             <span className="text-xs font-bold text-gray-700">Areas to Improve</span>
                        </div>
                         <div className="flex flex-wrap gap-1.5">
                            {profile.analysis.weaknesses.map((s, i) => (
                                <span key={i} className="text-[10px] bg-white border border-gray-200 px-1.5 py-0.5 rounded text-gray-600">
                                    {s}
                                </span>
                            ))}
                        </div>
                    </div>

                    {/* Strategy */}
                    <div className="bg-gray-50 rounded-xl p-3 border border-gray-100">
                        <div className="flex items-center gap-2 mb-1">
                             <Crosshair className="w-3.5 h-3.5 text-blue-500" />
                             <span className="text-xs font-bold text-gray-700">Strategy</span>
                        </div>
                        <p className="text-[11px] text-gray-500 leading-snug">
                            {profile.analysis.strategy}
                        </p>
                    </div>
                 </div>
             ) : (
                 !selectedFile && (
                    <div className="bg-gray-50 border border-dashed border-gray-200 rounded-xl p-4 text-center">
                        <p className="text-xs text-gray-400 mb-3">No deep analysis yet.</p>
                        <button 
                            onClick={() => fileInputRef.current?.click()}
                            className="w-full py-2 bg-white border border-gray-200 shadow-sm rounded-lg text-xs font-medium text-gray-700 hover:text-emerald-600 flex items-center justify-center gap-2"
                        >
                            <Upload className="w-3.5 h-3.5" /> Upload Gameplay
                        </button>
                        <p className="text-[10px] text-gray-400 mt-2">
                            Or chat with PingPongPro to generate profile.
                        </p>
                    </div>
                 )
             )}
        </div>

        {/* Quick Actions / History Mimic */}
        <div className="px-6 py-2 space-y-3 mb-6">
            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Recent Topics</h3>
            {suggestions.map((item, idx) => (
                <button 
                    key={idx}
                    onClick={() => onQuickPrompt(item.prompt)}
                    className="w-full text-left p-3 bg-white hover:bg-emerald-50 rounded-xl border border-gray-100 hover:border-emerald-100 transition-all group flex items-start gap-3 shadow-sm"
                >
                    <div className="mt-0.5 bg-gray-50 p-1.5 rounded-lg text-gray-400 group-hover:text-emerald-500">
                        <Zap className="w-3.5 h-3.5" />
                    </div>
                    <div>
                        <p className="text-xs font-bold text-gray-700 group-hover:text-gray-900 leading-snug">
                            {item.label}
                        </p>
                        <p className="text-[10px] text-gray-400 mt-0.5 line-clamp-2">
                            {item.prompt}
                        </p>
                    </div>
                </button>
            ))}
        </div>
      </div>

      {/* "Pro Plan" Style Loadout Card */}
      <div className="p-6 bg-white border-t border-gray-100">
        <div className="bg-gradient-to-br from-emerald-400 to-emerald-600 rounded-3xl p-6 text-white shadow-lg relative overflow-hidden">
            {/* Decorative circles */}
            <div className="absolute top-0 right-0 -mt-4 -mr-4 w-24 h-24 bg-white opacity-10 rounded-full blur-xl"></div>
            <div className="absolute bottom-0 left-0 -mb-4 -ml-4 w-20 h-20 bg-black opacity-10 rounded-full blur-xl"></div>
            
            <div className="flex items-center justify-between mb-4 relative z-10">
                <div className="flex items-center gap-2">
                    <Shield className="w-5 h-5 text-emerald-100" />
                    <span className="font-semibold tracking-wide">Active Loadout</span>
                </div>
                <button 
                    onClick={() => setIsEditing(!isEditing)}
                    className="text-xs bg-white/20 hover:bg-white/30 px-3 py-1 rounded-full transition-colors backdrop-blur-sm"
                >
                    {isEditing ? 'Save' : 'Edit'}
                </button>
            </div>

            <div className="space-y-3 relative z-10">
                {isEditing ? (
                    <div className="space-y-2">
                         <input 
                            name="name"
                            value={profile.name}
                            onChange={handleChange}
                            placeholder="Player Name"
                            className="w-full bg-white/10 border border-white/20 rounded px-2 py-1 text-sm placeholder-emerald-100 focus:outline-none focus:bg-white/20 mb-2"
                         />
                         <input 
                            name="blade"
                            value={profile.blade}
                            onChange={handleChange}
                            placeholder="Blade Name"
                            className="w-full bg-white/10 border border-white/20 rounded px-2 py-1 text-sm placeholder-emerald-100 focus:outline-none focus:bg-white/20"
                         />
                         <input 
                            name="forehandRubber"
                            value={profile.forehandRubber}
                            onChange={handleChange}
                            placeholder="Forehand Rubber"
                            className="w-full bg-white/10 border border-white/20 rounded px-2 py-1 text-sm placeholder-emerald-100 focus:outline-none focus:bg-white/20"
                         />
                         <input 
                            name="backhandRubber"
                            value={profile.backhandRubber}
                            onChange={handleChange}
                            placeholder="Backhand Rubber"
                            className="w-full bg-white/10 border border-white/20 rounded px-2 py-1 text-sm placeholder-emerald-100 focus:outline-none focus:bg-white/20"
                         />
                         
                         {/* Player Level Selector */}
                         <select
                            name="level"
                            value={profile.level}
                            onChange={handleChange}
                            className="w-full bg-white/10 border border-white/20 rounded px-2 py-1 text-sm text-white focus:outline-none focus:bg-white/20 [&>option]:text-gray-900"
                        >
                            <option value="Beginner">Beginner</option>
                            <option value="Intermediate">Intermediate</option>
                            <option value="Advanced">Advanced</option>
                            <option value="Professional">Professional</option>
                        </select>

                         <select
                            name="style"
                            value={profile.style}
                            onChange={handleChange}
                            className="w-full bg-white/10 border border-white/20 rounded px-2 py-1 text-sm text-white focus:outline-none focus:bg-white/20 [&>option]:text-gray-900"
                        >
                            <option value="Offensive Looper">Offensive Looper</option>
                            <option value="Aggressive Allround Attacker">Aggressive Allround Attacker</option>
                            <option value="All-Round">All-Round</option>
                            <option value="Fast Attacker">Fast Attacker</option>
                            <option value="Modern Defender">Modern Defender</option>
                            <option value="Chopper">Chopper</option>
                            <option value="Blocker">Blocker</option>
                            <option value="Penhold Specialist">Penhold Specialist</option>
                        </select>
                    </div>
                ) : (
                    <>
                        <div>
                            <p className="text-emerald-100 text-xs uppercase font-medium">Blade</p>
                            <p className="font-medium truncate">{profile.blade || "Not set"}</p>
                        </div>
                        <div className="flex gap-4">
                            <div className="flex-1 min-w-0">
                                <p className="text-emerald-100 text-xs uppercase font-medium">Forehand</p>
                                <p className="font-medium truncate text-sm">{profile.forehandRubber || "Not set"}</p>
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="text-emerald-100 text-xs uppercase font-medium">Backhand</p>
                                <p className="font-medium truncate text-sm">{profile.backhandRubber || "Not set"}</p>
                            </div>
                        </div>
                         <div className="pt-2 border-t border-white/20 flex justify-between items-center">
                            <p className="text-xs text-emerald-100 truncate w-2/3">{profile.name} • {profile.style}</p>
                            <span className="text-xs bg-white/20 px-1.5 py-0.5 rounded">{profile.level}</span>
                        </div>
                    </>
                )}
            </div>

            <button 
                onClick={onAnalyzeLoadout}
                className="w-full mt-6 bg-gray-900 hover:bg-gray-800 text-white text-sm font-medium py-3 rounded-xl transition-colors shadow-lg flex items-center justify-center gap-2"
            >
                Analyze Setup <ChevronRight className="w-4 h-4" />
            </button>
        </div>
      </div>
    </div>
  );
};

export default ProfileSidebar;