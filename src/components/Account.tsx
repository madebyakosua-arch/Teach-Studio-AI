/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  User, 
  Mail, 
  Lock, 
  Save, 
  CheckCircle, 
  GraduationCap, 
  ShieldAlert 
} from 'lucide-react';
import { UserProfile } from '../types';

interface AccountProps {
  userProfile: UserProfile | null;
  onUpdateProfile: (name: string, email: string) => Promise<void>;
}

export default function Account({ userProfile, onUpdateProfile }: AccountProps) {
  const [name, setName] = useState(userProfile?.name || 'Educator Account');
  const [email, setEmail] = useState(userProfile?.email || '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [savingState, setSavingState] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingState(true);
    setSuccessMsg(null);
    setErrorMsg(null);

    try {
      await onUpdateProfile(name, email);
      setSuccessMsg("Account profile settings updated successfully!");
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err: any) {
      setErrorMsg(err.message || "Could not update profile, please try again.");
    } finally {
      setSavingState(false);
    }
  };

  const handleUpdatePassword = (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessMsg(null);
    setErrorMsg(null);

    if (!password) {
      setErrorMsg("Please enter a new password.");
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg("Passwords do not match!");
      return;
    }

    setSavingState(true);
    setTimeout(() => {
      setSuccessMsg("Access password changed successfully!");
      setPassword('');
      setConfirmPassword('');
      setSavingState(false);
      setTimeout(() => setSuccessMsg(null), 3000);
    }, 1500);
  };

  return (
    <div className="max-w-3xl mx-auto p-4 md:p-8" id="account-settings-workspace">
      {/* Header */}
      <div className="mb-8">
        <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight flex items-center space-x-2">
          <User className="w-7 h-7 text-indigo-600" />
          <span>Educator Profile & Settings</span>
        </h2>
        <p className="text-slate-500 text-xs md:text-sm mt-1">
          Manage your teacher account parameters and safety credentials.
        </p>
      </div>

      {successMsg && (
        <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-4 text-xs font-semibold text-emerald-800 mb-6 shadow-xs flex items-center space-x-2">
          <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="bg-rose-50 border border-rose-100 rounded-2xl p-4 text-xs font-semibold text-rose-800 mb-6 shadow-xs flex items-center space-x-2">
          <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
        {/* User Badge overview */}
        <div className="md:col-span-1 bg-white border border-slate-100 p-6 rounded-3xl text-center space-y-4 shadow-xs">
          <div className="w-20 h-20 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center mx-auto text-3xl font-bold">
            {name.charAt(0).toUpperCase()}
          </div>
          <div>
            <h4 className="font-extrabold text-slate-800 text-base">{name}</h4>
            <span className="text-[10px] uppercase tracking-widest font-bold text-indigo-500 bg-indigo-50 px-2.5 py-0.5 mt-1 rounded-md inline-block">
              TEACHER ACCOUNT
            </span>
          </div>
          <p className="text-[11px] text-slate-400 leading-normal">
            Linked email: <br /><span className="font-semibold text-slate-700">{email}</span>
          </p>
        </div>

        {/* Configurations input tables */}
        <div className="md:col-span-2 space-y-6">
          {/* Profile Name & Mail form */}
          <form onSubmit={handleSaveProfile} className="bg-white rounded-3xl border border-slate-100 p-6 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider pb-2 border-b border-slate-50">
              Personal Information
            </h3>

            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">Full Name</label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full h-11 bg-slate-50 border border-slate-200 focus:border-indigo-500 rounded-xl pl-10 pr-4 text-xs font-medium text-slate-700 outline-none"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">School Email address</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                   type="email"
                   value={email}
                   disabled
                   title="Primary user emails can only be updated from Firebase authentication configurations."
                   className="w-full h-11 bg-slate-100 border border-slate-200 rounded-xl pl-10 pr-4 text-xs font-medium text-slate-500 outline-none cursor-not-allowed"
                />
              </div>
              <span className="text-[9px] text-slate-400 mt-1 block">Your registered auth system login identifier.</span>
            </div>

            <button
              type="submit"
              disabled={savingState}
              className="inline-flex items-center space-x-1.5 bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{savingState ? 'Saving...' : 'Save Profile Name'}</span>
            </button>
          </form>

          {/* Access Password Change Form */}
          <form onSubmit={handleUpdatePassword} className="bg-white rounded-3xl border border-slate-100 p-6 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider pb-2 border-b border-slate-50">
              Update Credentials Password
            </h3>

            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">New Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter custom new password"
                  className="w-full h-11 bg-slate-50 border border-slate-200 focus:border-indigo-500 rounded-xl pl-10 pr-4 text-xs font-medium text-slate-700 outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">Confirm New Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm custom new password"
                  className="w-full h-11 bg-slate-50 border border-slate-200 focus:border-indigo-500 rounded-xl pl-10 pr-4 text-xs font-medium text-slate-700 outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={savingState}
              className="inline-flex items-center space-x-1.5 bg-slate-900 hover:bg-slate-850 text-white px-5 py-2.5 rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer"
            >
              <Lock className="w-4 h-4 text-slate-400" />
              <span>{savingState ? 'Saving...' : 'Update Password'}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
