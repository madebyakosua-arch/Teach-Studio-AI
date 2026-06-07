/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  GraduationCap, 
  Mail, 
  Lock, 
  User, 
  ArrowRight, 
  Sparkles, 
  ShieldAlert,
  Fingerprint
} from 'lucide-react';
import { 
  auth, 
  googleProvider, 
  db, 
  StorageService 
} from '../firebase';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signInWithPopup 
} from 'firebase/auth';

interface LoginProps {
  onAuthSuccess: (uid: string, email: string, name: string) => void;
}

export default function Login({ onAuthSuccess }: LoginProps) {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  
  const [authError, setAuthError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setAuthError(null);

    try {
      if (isSignUp) {
        if (!name.trim()) throw new Error("Please enter your name.");
        // Standard firebase createUser
        const credential = await createUserWithEmailAndPassword(auth, email, password);
        const user = credential.user;
        
        // Save profile structure in storage service
        const profile = await StorageService.saveUserProfile(user.uid, {
          name,
          email
        });
        
        onAuthSuccess(user.uid, user.email || email, profile.name);
      } else {
        // Standard firebase login
        const credential = await signInWithEmailAndPassword(auth, email, password);
        const user = credential.user;
        
        // Pull profile
        let profile = await StorageService.getUserProfile(user.uid);
        if (!profile) {
          // In case profile missing, save a placeholder
          profile = await StorageService.saveUserProfile(user.uid, {
            name: email.split('@')[0] || 'Teacher',
            email
          });
        }
        
        onAuthSuccess(user.uid, user.email || email, profile.name);
      }
    } catch (err: any) {
      console.warn("Firebase Auth Error:", err);
      // Give standard clear messaging
      let errMsg = err.message || "Authentication failed. Please verify credentials.";
      if (err.code === 'auth/popup-blocked') {
        errMsg = "Popup sign in was blocked by your browser. Please allow popups or try Standard Email Sign Up.";
      } else if (err.code === 'auth/weak-password') {
        errMsg = "The password should be at least 6 characters long.";
      }
      setAuthError(errMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setAuthError(null);
    try {
      // Direct signInWithPopup
      const credential = await signInWithPopup(auth, googleProvider);
      const user = credential.user;
      
      // Pull profile / or register profile
      let profile = await StorageService.getUserProfile(user.uid);
      if (!profile) {
        profile = await StorageService.saveUserProfile(user.uid, {
          name: user.displayName || 'Google Educator',
          email: user.email || ''
        });
      }
      
      onAuthSuccess(user.uid, user.email || '', profile.name);
    } catch (err: any) {
      console.warn("Google popup exception: ", err);
      setAuthError("Google Popup blocked or cancelled. Please try starting a standard email sign in.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center p-4 md:p-8 relative overflow-hidden" id="auth-gateway-frame">
      {/* Decorative Grid and blobs */}
      <div className="absolute inset-0 bg-child-grid opacity-25 pointer-events-none" />
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-amber-100/30 rounded-full blur-3xl pointer-events-none opacity-40" />
      <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-amber-100/30 rounded-full blur-3xl pointer-events-none opacity-40" />

      <div className="bg-white rounded-3xl border border-slate-200/60 shadow-[0_8px_30px_rgb(0,0,0,0.02)] max-w-md w-full p-6 md:p-8 relative z-10 flex flex-col items-center">
        {/* Banner icon - Graduation cap outline logo */}
        <div className="relative w-14 h-14 bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600 mb-4 shadow-sm rounded-2xl">
          <GraduationCap className="w-8 h-8" />
          <span className="absolute -top-0.5 -right-0.5 flex h-2 w-2">
            <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
          </span>
        </div>
        <h3 className="font-extrabold text-2xl text-slate-900 tracking-tight text-center">Teach Studio AI</h3>
        <p className="text-xs text-slate-500 text-center mt-1.5 max-w-xs font-normal leading-relaxed">
          Classroom ready resource generation suite. Custom printable lesson plans, worksheets, and quizzes in seconds.
        </p>

        {authError && (
          <div className="bg-rose-50 border border-rose-100 rounded-xl p-3.5 mt-5 text-[11px] font-semibold text-rose-700 flex items-start space-x-2 w-full leading-normal">
            <ShieldAlert className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
            <p className="flex-1">{authError}</p>
          </div>
        )}

        {/* Email form */}
        <form onSubmit={handleFormSubmit} className="mt-6 w-full space-y-4" id="credentials-login-form">
          {isSignUp && (
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">Full Name</label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ms. Akosua"
                  className="w-full h-11 bg-slate-50 border border-slate-200 focus:border-amber-500 rounded-xl pl-10 pr-4 text-xs font-semibold text-slate-700 outline-none"
                  required={isSignUp}
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="teacher@school.org"
                className="w-full h-11 bg-slate-50 border border-slate-200 focus:border-amber-500 rounded-xl pl-10 pr-4 text-xs font-semibold text-slate-700 outline-none"
                required
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">Password</label>
              {!isSignUp && (
                <button
                  type="button"
                  onClick={() => alert("Please sign up with a new account if you have forgotten your password.")}
                  className="text-[9px] font-bold text-amber-600 hover:underline"
                >
                  Forgot Password?
                </button>
              )}
            </div>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="******"
                className="w-full h-11 bg-slate-50 border border-slate-200 focus:border-amber-500 rounded-xl pl-10 pr-4 text-xs font-semibold text-slate-700 outline-none"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-12 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center space-x-1 shadow-sm px-4 cursor-pointer"
          >
            <span>{loading ? 'Please wait...' : isSignUp ? 'Create Educator Account' : 'Sign In'}</span>
            {!loading && <ArrowRight className="w-4 h-4" />}
          </button>
        </form>

        {/* Divider */}
        <div className="relative flex py-4 items-center w-full">
          <div className="flex-grow border-t border-slate-100"></div>
          <span className="flex-shrink mx-3 text-[10px] font-bold text-slate-300 uppercase">Or alternative sign ins</span>
          <div className="flex-grow border-t border-slate-100"></div>
        </div>

        {/* Oauth and Google Single Sign On */}
        <div className="grid grid-cols-1 gap-2 w-full">
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={loading}
            id="google-sso-login-btn"
            className="w-full h-11 bg-white hover:bg-slate-50 text-slate-700 border border-slate-155 rounded-xl text-xs font-bold transition-all flex items-center justify-center space-x-2 cursor-pointer"
          >
            {/* Simple colored G logo visual */}
            <svg className="w-4 h-4" viewBox="0 0 24 24">
              <path fill="#EA4335" d="M12 5.04c1.62 0 3.08.56 4.22 1.66l3.15-3.15C17.45 1.72 14.9 1 12 1 7.35 1 3.4 3.65 1.57 7.5l3.87 3C6.35 7.42 8.94 5.04 12 5.04z"/>
              <path fill="#4285F4" d="M23.5 12.25c0-.82-.07-1.62-.21-2.38H12v4.51h6.46c-.28 1.47-1.11 2.71-2.36 3.55l3.66 2.84c2.14-1.98 3.34-4.89 3.34-8.52z"/>
              <path fill="#FBBC05" d="M5.44 14.5c-.24-.72-.38-1.49-.38-2.3s.14-1.58.38-2.3L1.57 6.9c-.8 1.6-1.25 3.4-1.25 5.3s.45 3.7 1.25 5.3l3.87-3z"/>
              <path fill="#34A853" d="M12 23c3.24 0 5.95-1.07 7.94-2.91l-3.66-2.84c-1.01.68-2.3 1.09-3.79 1.09-3.06 0-5.65-2.38-6.56-5.46L1.06 15.9C2.89 19.75 6.84 23 12 23z"/>
            </svg>
            <span>Log In with Google</span>
          </button>
        </div>

        {/* Dynamic toggle */}
        <p className="mt-6 text-xs text-slate-500 font-medium text-center">
          {isSignUp ? 'Already have an educator account?' : 'New educator to Teach Studio AI?'}
          <button
            type="button"
            onClick={() => setIsSignUp(!isSignUp)}
            className="text-amber-600 hover:underline font-bold ml-1 cursor-pointer"
            id="toggle-auth-views"
          >
            {isSignUp ? 'Sign In Here' : 'Create Account Here'}
          </button>
        </p>
      </div>
    </div>
  );
}
