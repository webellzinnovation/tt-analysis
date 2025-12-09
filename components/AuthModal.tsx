import React, { useState } from 'react';
import { Activity, LogIn, AlertCircle, User, ArrowRight, UserPlus, Lock, Mail, ShieldAlert, ShieldCheck } from 'lucide-react';
import { loginWithEmail, registerWithEmail } from '../services/firebase';

interface AuthModalProps {
  onLoginSuccess: () => void;
  onContinueGuest: () => void;
  onCreateLocalAdmin: () => void;
}

const AuthModal: React.FC<AuthModalProps> = ({ onLoginSuccess, onContinueGuest, onCreateLocalAdmin }) => {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  const [error, setError] = useState<string>('');
  const [showAdminOption, setShowAdminOption] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    setShowAdminOption(false);

    try {
      if (isSignUp) {
        await registerWithEmail(email, password);
      } else {
        await loginWithEmail(email, password);
      }
      onLoginSuccess();
    } catch (e: any) {
      console.error("Auth Failed", e);
      // Map common firebase errors to user friendly messages
      if (e.code === 'auth/email-already-in-use') {
        setError("This email is already registered. Please sign in.");
      } else if (e.code === 'auth/wrong-password' || e.code === 'auth/user-not-found' || e.code === 'auth/invalid-credential') {
        // IMPROVED: Handle invalid credential (user not found) during Sign In
        if (!isSignUp) {
             setError("User not found or password incorrect.");
        } else {
             setError("Invalid email or password.");
        }
      } else if (e.code === 'auth/weak-password') {
        setError("Password should be at least 6 characters.");
      } else if (e.code === 'auth/invalid-email') {
        setError("Please enter a valid email address.");
      } else if (e.code === 'auth/operation-not-allowed') {
        setError("Firebase Email/Password login is currently disabled.");
        setShowAdminOption(true);
      } else if (e.code === 'auth/unauthorized-domain') {
        setError("Domain not authorized.");
        setShowAdminOption(true);
      } else {
        setError(e.message || "Authentication failed. Please try again.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-gray-900">
      {/* Background decoration */}
      <div className="absolute inset-0 overflow-hidden">
         <div className="absolute top-0 left-0 w-96 h-96 bg-emerald-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-pulse"></div>
         <div className="absolute bottom-0 right-0 w-96 h-96 bg-blue-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-pulse delay-1000"></div>
      </div>

      <div className="relative bg-white rounded-3xl shadow-2xl max-w-md w-full p-8 animate-in zoom-in-95 duration-500">
          
          <div className="text-center mb-8">
            <div className="w-14 h-14 bg-emerald-500 rounded-2xl flex items-center justify-center text-white mx-auto mb-4 shadow-xl shadow-emerald-200">
                <Activity className="w-7 h-7" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900">
                {isSignUp ? "Create Account" : "Welcome Back"}
            </h1>
            <p className="text-sm text-gray-500 mt-2">
                {isSignUp ? "Start analyzing your table tennis gear today." : "Sign in to access your saved player profiles."}
            </p>
          </div>

          {showAdminOption ? (
             <div className="bg-amber-50 border border-amber-200 p-4 rounded-xl mb-6 animate-in fade-in slide-in-from-top-2">
                <div className="flex items-start gap-3 text-amber-800 text-sm mb-3">
                    <div className="bg-amber-100 p-1.5 rounded-full mt-0.5">
                         <ShieldAlert className="w-5 h-5 text-amber-600" />
                    </div>
                    <div>
                        <p className="font-bold mb-1">Backend Configuration Issue</p>
                        <p className="text-xs opacity-90 leading-relaxed">
                            The cloud authentication service is currently disabled (Error: auth/operation-not-allowed). 
                        </p>
                        <p className="text-xs opacity-90 leading-relaxed mt-2">
                            You can create a <strong>Local Admin Account</strong> to bypass this. Your data will be saved securely on this device.
                        </p>
                    </div>
                </div>
                <button
                    onClick={onCreateLocalAdmin}
                    className="w-full py-3 bg-amber-500 text-white font-bold rounded-xl hover:bg-amber-600 transition-colors text-sm shadow-lg shadow-amber-200 flex items-center justify-center gap-2"
                >
                    <UserPlus className="w-4 h-4" />
                    Create Local Admin Account
                </button>
            </div>
          ) : (
            error && (
                <div className="bg-red-50 border border-red-100 text-red-600 text-sm p-3 rounded-lg mb-6 flex flex-col items-start gap-2 animate-in fade-in">
                    <div className="flex items-start gap-2">
                        <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                        <span>{error}</span>
                    </div>
                    {!isSignUp && (error.includes('User not found') || error.includes('Invalid login')) && (
                        <button 
                            onClick={() => { setIsSignUp(true); setError(''); }}
                            className="text-xs font-bold underline ml-6 hover:text-red-800"
                        >
                            Click here to Create Account
                        </button>
                    )}
                </div>
            )
          )}

          {!showAdminOption && (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1">
                    <label className="text-xs font-semibold text-gray-700 ml-1">Email</label>
                    <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                            <Mail className="h-4 w-4 text-gray-400" />
                        </div>
                        <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                            className="block w-full pl-10 pr-3 py-2.5 border border-gray-200 rounded-xl text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all"
                            placeholder="you@example.com"
                        />
                    </div>
                </div>

                <div className="space-y-1">
                    <label className="text-xs font-semibold text-gray-700 ml-1">Password</label>
                    <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                            <Lock className="h-4 w-4 text-gray-400" />
                        </div>
                        <input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                            className="block w-full pl-10 pr-3 py-2.5 border border-gray-200 rounded-xl text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all"
                            placeholder="••••••••"
                        />
                    </div>
                </div>

                <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full flex items-center justify-center gap-2 bg-black text-white py-3 rounded-xl hover:bg-gray-800 transition-all font-medium text-sm shadow-lg hover:shadow-xl disabled:opacity-70 disabled:cursor-not-allowed mt-6"
                >
                    {isLoading ? (
                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                    ) : (
                        <>
                            {isSignUp ? <UserPlus className="w-4 h-4" /> : <LogIn className="w-4 h-4" />}
                            {isSignUp ? "Create Account" : "Sign In"}
                        </>
                    )}
                </button>
              </form>
          )}

          <div className="mt-6 flex items-center justify-between text-sm">
             <button 
                onClick={() => { setIsSignUp(!isSignUp); setError(''); setShowAdminOption(false); }}
                className="text-emerald-600 hover:text-emerald-700 font-medium transition-colors"
             >
                {isSignUp ? "Already have an account?" : "Need an account?"}
             </button>
          </div>
          
          <div className="relative py-6">
                <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-gray-100"></div>
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-white px-2 text-gray-400">Or continue without saving</span>
                </div>
          </div>

          <button
                onClick={onContinueGuest}
                className="w-full flex items-center justify-center gap-2 bg-white border border-gray-200 text-gray-600 py-2.5 rounded-xl hover:bg-gray-50 transition-colors font-medium text-sm"
            >
                <User className="w-4 h-4" />
                Guest Mode (Temporary)
          </button>
          
          <div className="mt-4 flex justify-center">
            <button 
                onClick={onCreateLocalAdmin}
                className="text-xs text-gray-400 hover:text-emerald-600 font-medium transition-colors flex items-center gap-1"
            >
                <ShieldCheck className="w-3 h-3" /> Local Admin Access
            </button>
          </div>
      </div>
    </div>
  );
};

export default AuthModal;