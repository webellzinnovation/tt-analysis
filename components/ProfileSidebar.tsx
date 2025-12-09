import React, { useState } from 'react';
import { PlayerProfile } from '../types';
import { Settings, Shield, ChevronRight, Zap, PenTool, History } from 'lucide-react';

interface ProfileSidebarProps {
  profile: PlayerProfile;
  setProfile: React.Dispatch<React.SetStateAction<PlayerProfile>>;
  isOpen: boolean;
  onClose: () => void;
  onQuickPrompt: (text: string) => void;
  onAnalyzeLoadout: () => void;
}

const ProfileSidebar: React.FC<ProfileSidebarProps> = ({ profile, setProfile, isOpen, onClose, onQuickPrompt, onAnalyzeLoadout }) => {
  const [isEditing, setIsEditing] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setProfile(prev => ({ ...prev, [name]: value }));
  };

  const suggestions = [
    { label: "Analyze my Blade", prompt: "Analyze the mechanics of my current blade. Is it suitable for looping?" },
    { label: "Suggest Forehand Upgrade", prompt: "I need more arc and spin on my forehand. Suggest a rubber upgrade." },
    { label: "Inner vs Outer Carbon", prompt: "Explain the difference between Innerforce ALC and Viscaria structures." },
    { label: "Backhand Punch Mechanics", prompt: "What rubber properties help with backhand punching against backspin?" },
    { label: "Chinese vs Euro Rubber", prompt: "Compare the throw angle of Hurricane 3 vs Tenergy 05." }
  ];

  return (
    <div
      className={`fixed inset-y-0 right-0 z-50 w-80 bg-white shadow-xl transform transition-transform duration-300 ease-in-out ${
        isOpen ? 'translate-x-0' : 'translate-x-full'
      } lg:relative lg:translate-x-0 lg:w-[340px] lg:shadow-none border-l border-gray-200 flex flex-col h-full`}
    >
      <div className="p-6 flex-1 overflow-y-auto">
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
            <History className="w-5 h-5 text-gray-400" />
            <span className="flex flex-col">
                <span>Recent</span>
                <span className="text-gray-400 font-normal text-sm">Analysis Topics</span>
            </span>
          </h2>
          <button onClick={onClose} className="lg:hidden text-gray-400">Close</button>
          <div className="p-2 bg-gray-100 rounded-lg cursor-pointer hover:bg-gray-200 transition-colors">
             <Settings className="w-5 h-5 text-gray-500" />
          </div>
        </div>

        {/* Quick Actions / History Mimic */}
        <div className="space-y-4 mb-8">
            {suggestions.map((item, idx) => (
                <button 
                    key={idx}
                    onClick={() => onQuickPrompt(item.prompt)}
                    className="w-full text-left p-4 bg-gray-50 hover:bg-emerald-50 rounded-2xl border border-transparent hover:border-emerald-100 transition-all group flex items-start gap-3"
                >
                    <div className="mt-0.5 bg-white p-1.5 rounded-lg shadow-sm text-gray-400 group-hover:text-emerald-500">
                        <Zap className="w-4 h-4" />
                    </div>
                    <div>
                        <p className="text-sm font-medium text-gray-700 group-hover:text-gray-900 leading-snug">
                            {item.label}
                        </p>
                        <p className="text-xs text-gray-400 mt-1 line-clamp-2">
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