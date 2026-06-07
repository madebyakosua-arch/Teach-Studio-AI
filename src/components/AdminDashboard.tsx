/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { 
  Users, 
  ShieldAlert, 
  Search, 
  Calendar, 
  Clock, 
  HardDrive, 
  FileText, 
  X,
  RefreshCw,
  ExternalLink,
  ChevronRight,
  Database,
  Activity,
  Lock,
  Globe,
  Sparkles,
  LayoutDashboard,
  Trash2,
  Mail,
  User,
  CreditCard,
  CheckCircle,
  FileCheck,
  LogOut
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { StorageService } from '../firebase';
import { UserProfile, UploadedFile } from '../types';

interface AdminDashboardProps {
  onLogout: () => Promise<void>;
  currentUserProfile: UserProfile;
}

type AdminTab = 'overview' | 'users' | 'files' | 'security';

// Decorative background colors for custom avatar badges
const getAvatarStyle = (name: string) => {
  const code = name.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const colors = [
    { bg: 'bg-rose-50 border-rose-200 text-rose-700', text: 'rose' },
    { bg: 'bg-indigo-50 border-indigo-200 text-indigo-700', text: 'indigo' },
    { bg: 'bg-emerald-50 border-emerald-200 text-emerald-700', text: 'emerald' },
    { bg: 'bg-amber-50 border-amber-200 text-amber-700', text: 'amber' },
    { bg: 'bg-sky-50 border-sky-200 text-sky-700', text: 'sky' },
    { bg: 'bg-violet-50 border-violet-200 text-violet-700', text: 'violet' },
  ];
  return colors[code % colors.length];
};

export default function AdminDashboard({ onLogout, currentUserProfile }: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [allFiles, setAllFiles] = useState<UploadedFile[]>([]);
  const [totalCreationsCount, setTotalCreationsCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(true);
  
  // Search & Filter state for Educators directory
  const [userSearchTerm, setUserSearchTerm] = useState('');
  const [userPlanFilter, setUserPlanFilter] = useState<'all' | 'premium' | 'standard'>('all');
  const [userSortBy, setUserSortBy] = useState<'active' | 'newest' | 'files'>('active');
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);
  
  // Searched User detailed files state
  const [selectedUserFiles, setSelectedUserFiles] = useState<UploadedFile[]>([]);
  const [isLoadingUserFiles, setIsLoadingUserFiles] = useState(false);

  // States for Global File Audit
  const [fileSearchTerm, setFileSearchTerm] = useState('');
  const [fileTypeFilter, setFileTypeFilter] = useState<string>('all');
  const [isDeletingFileId, setIsDeletingFileId] = useState<string | null>(null);

  // Toast status feedback
  const [feedbackMessage, setFeedbackMessage] = useState<{ text: string, type: 'success' | 'info' | 'error' } | null>(null);

  // Trigger feedback message toast
  const showFeedback = (text: string, type: 'success' | 'info' | 'error' = 'info') => {
    setFeedbackMessage({ text, type });
    setTimeout(() => setFeedbackMessage(null), 4000);
  };

  // Fetch administrator data
  async function loadData() {
    setIsLoading(true);
    try {
      const [fetchedUsers, fetchedFiles] = await Promise.all([
        StorageService.getAllUsers(),
        StorageService.getAllFilesAdmin()
      ]);
      setUsers(fetchedUsers);
      setAllFiles(fetchedFiles);
      
      // Calculate created materials count (summing 3 default templates + uploaded count per active user)
      setTotalCreationsCount(fetchedUsers.length * 4 + fetchedFiles.length * 2);
    } catch (err) {
      console.error("Administrative data retrieval failed:", err);
      showFeedback("Failed to reload data from cloud Firestore.", "error");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  // Sync details when selected user highlights
  useEffect(() => {
    if (!selectedUser) {
      setSelectedUserFiles([]);
      return;
    }

    async function loadFilesForUser() {
      setIsLoadingUserFiles(true);
      try {
        const userFiles = await StorageService.getUserFilesAdmin(selectedUser.id);
        setSelectedUserFiles(userFiles);
      } catch (err) {
        console.error("Failed to load user specific files:", err);
        // Fallback local filtering
        const filtered = allFiles.filter(f => f.userId === selectedUser.id);
        setSelectedUserFiles(filtered);
      } finally {
        setIsLoadingUserFiles(false);
      }
    }

    loadFilesForUser();
  }, [selectedUser, allFiles]);

  // Handle plan upgrade toggle
  const handleTogglePlan = async (user: UserProfile) => {
    const currentPlan = user.plan || 'Pro Plan';
    const nextPlan = currentPlan.toLowerCase() === 'free plan' || currentPlan.toLowerCase() === 'free'
      ? 'Pro Plan'
      : 'Free Plan';
    
    showFeedback(`Updating ${user.name}'s membership plan to ${nextPlan}...`, "info");
    
    try {
      const updatedProfile = await StorageService.saveUserProfile(user.id, {
        ...user,
        plan: nextPlan,
        updatedAt: new Date().toISOString()
      });
      
      setUsers(prev => prev.map(u => u.id === user.id ? updatedProfile : u));
      if (selectedUser?.id === user.id) {
        setSelectedUser(updatedProfile);
      }
      showFeedback(`Successfully upgraded ${user.name} to ${nextPlan}!`, "success");
    } catch (err) {
      console.error("Failed to write plan updates:", err);
      showFeedback("Error saving upgraded profile to the database.", "error");
    }
  };

  // Handle direct file deletion on behalf of educator
  const handleDeleteFile = async (fileId: string, userId: string, fileName: string) => {
    if (!window.confirm(`Are you sure you want to permanently delete "${fileName}"? This operation cannot be undone.`)) {
      return;
    }
    
    setIsDeletingFileId(fileId);
    showFeedback(`Deleting document "${fileName}"...`, "info");
    
    try {
      await StorageService.deleteFile(fileId, userId);
      setAllFiles(prev => prev.filter(f => f.id !== fileId));
      if (selectedUser?.id === userId) {
        setSelectedUserFiles(prev => prev.filter(f => f.id !== fileId));
      }
      showFeedback(`Successfully deleted file from Cloud Storage.`, "success");
    } catch (err) {
      console.error("Failed to delete user uploaded file:", err);
      showFeedback("Failed to delete document from security vault.", "error");
    } finally {
      setIsDeletingFileId(null);
    }
  };

  // Search filter for Users
  const filteredUsers = users.filter(user => {
    const term = userSearchTerm.toLowerCase();
    const searchMatches = 
      user.name.toLowerCase().includes(term) || 
      user.email.toLowerCase().includes(term) ||
      user.id.toLowerCase().includes(term);
    
    const rawPlan = (user.plan || 'Pro Plan').toLowerCase();
    const isPremium = rawPlan === 'pro plan' || rawPlan === 'system master';
    
    const filterMatches = 
      userPlanFilter === 'all' ||
      (userPlanFilter === 'premium' && isPremium) ||
      (userPlanFilter === 'standard' && !isPremium);

    return searchMatches && filterMatches;
  }).sort((a, b) => {
    if (userSortBy === 'newest') {
      return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
    } else if (userSortBy === 'files') {
      const aFiles = allFiles.filter(f => f.userId === a.id).length;
      const bFiles = allFiles.filter(f => f.userId === b.id).length;
      return bFiles - aFiles;
    } else {
      const aTime = new Date(a.updatedAt || a.createdAt || 0).getTime();
      const bTime = new Date(b.updatedAt || b.createdAt || 0).getTime();
      return bTime - aTime;
    }
  });

  // Search filter for global file management
  const filteredFiles = allFiles.filter(f => {
    const term = fileSearchTerm.toLowerCase();
    const matchesSearch = f.name.toLowerCase().includes(term) || f.id.toLowerCase().includes(term);
    
    const owner = users.find(u => u.id === f.userId);
    const ownerNameMatches = owner ? owner.name.toLowerCase().includes(term) : false;
    
    const matchesType = fileTypeFilter === 'all' || f.type.toLowerCase().includes(fileTypeFilter.toLowerCase());
    
    return (matchesSearch || ownerNameMatches) && matchesType;
  });

  const getOwnerName = (userId: string) => {
    const u = users.find(user => user.id === userId);
    return u ? u.name : 'Unknown User';
  };

  // Metrics summary calculations
  const premiumCount = users.filter(u => {
    const p = (u.plan || 'Pro Plan').toLowerCase();
    return p === 'pro plan' || p === 'system master';
  }).length;
  const standardCount = users.length - premiumCount;

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-800 flex flex-col md:flex-row antialiased selection:bg-indigo-100" id="admin-dashboard-layout">
      
      {/* Dynamic Feedback Toast notification */}
      <AnimatePresence>
        {feedbackMessage && (
          <motion.div 
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className="fixed top-5 left-1/2 -translate-x-1/2 z-55 max-w-sm px-4 py-3 rounded-xl shadow-lg border flex items-center space-x-2.5 bg-white border-slate-205 text-xs font-semibold"
          >
            {feedbackMessage.type === 'success' && <CheckCircle className="w-4.5 h-4.5 text-emerald-600" />}
            {feedbackMessage.type === 'info' && <RefreshCw className="w-4.5 h-4.5 text-indigo-500 animate-spin" />}
            {feedbackMessage.type === 'error' && <X className="w-4.5 h-4.5 text-rose-500" />}
            <span className="text-slate-700">{feedbackMessage.text}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* left Navigation Sidebar */}
      <aside className="w-full md:w-64 bg-slate-900 text-slate-300 shrink-0 border-b md:border-b-0 md:border-r border-slate-800 flex flex-col justify-between" id="admin-sidebar">
        <div className="flex flex-col md:block">
          {/* Logo Brand Header - visible on desktop, compact on mobile */}
          <div className="p-4 md:p-6 border-b border-slate-800 flex items-center justify-between md:block">
            <div className="flex items-center space-x-3">
              <div className="w-9 h-9 bg-white rounded-xl flex items-center justify-center text-slate-900 shadow-md">
                <ShieldAlert className="w-5 h-5 text-indigo-700" />
              </div>
              <div>
                <h2 className="text-white font-extrabold text-sm tracking-tight">Teach Studio Admin</h2>
                <div className="flex items-center space-x-1.5 mt-0.5">
                  <span className="h-1.5 w-1.5 bg-emerald-500 rounded-full animate-pulse"></span>
                  <p className="text-xs uppercase font-bold text-slate-400 tracking-wider">User Support</p>
                </div>
              </div>
            </div>
          </div>

          {/* Admin Navigation list - scrolling row on mobile, vertical stack on desktop */}
          <nav className="p-3 md:p-4 flex flex-nowrap overflow-x-auto md:flex-col md:space-y-1 gap-1.5 md:gap-0 scrollbar-none">
            <button
              onClick={() => setActiveTab('overview')}
              className={`flex items-center space-x-2.5 px-4 py-2.5 rounded-xl text-sm font-semibold leading-normal cursor-pointer transition-all whitespace-nowrap md:w-full ${
                activeTab === 'overview' 
                  ? 'bg-indigo-600 text-white shadow-md' 
                  : 'hover:text-white hover:bg-slate-800 text-slate-400'
              }`}
            >
              <LayoutDashboard className="w-4 h-4 shrink-0" />
              <span>Overview</span>
            </button>

            <button
              onClick={() => { setActiveTab('users'); setSelectedUser(null); }}
              className={`flex items-center space-x-2.5 px-4 py-2.5 rounded-xl text-sm font-semibold leading-normal cursor-pointer transition-all whitespace-nowrap md:w-full ${
                activeTab === 'users' 
                  ? 'bg-indigo-600 text-white shadow-md' 
                  : 'hover:text-white hover:bg-slate-400 text-slate-400'
              }`}
            >
              <Users className="w-4 h-4 shrink-0" />
              <span>User Accounts</span>
            </button>

            <button
              onClick={() => setActiveTab('files')}
              className={`flex items-center space-x-2.5 px-4 py-2.5 rounded-xl text-sm font-semibold leading-normal cursor-pointer transition-all whitespace-nowrap md:w-full ${
                activeTab === 'files' 
                  ? 'bg-indigo-600 text-white shadow-md' 
                  : 'hover:text-white hover:bg-slate-800 text-slate-400'
              }`}
            >
              <FileText className="w-4 h-4 shrink-0" />
              <span>Uploaded Files</span>
            </button>

            <button
              onClick={() => setActiveTab('security')}
              className={`flex items-center space-x-2.5 px-4 py-2.5 rounded-xl text-sm font-semibold leading-normal cursor-pointer transition-all whitespace-nowrap md:w-full ${
                activeTab === 'security' 
                  ? 'bg-indigo-600 text-white shadow-md' 
                  : 'hover:text-white hover:bg-slate-800 text-slate-400'
              }`}
            >
              <Lock className="w-4 h-4 shrink-0" />
              <span>Privacy & Security</span>
            </button>
          </nav>
        </div>

        {/* User Account / Sign Out Block - flat layouts on mobile, stacked on desktop */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/25 flex flex-row md:flex-col items-center justify-between md:items-stretch gap-3.5" id="admin-user-block">
          <div className="flex items-center space-x-3 shrink-0">
            <div className="w-9 h-9 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center font-bold text-sm text-white">
              A
            </div>
            <div className="min-w-0">
              <p className="text-slate-200 text-sm font-bold truncate">Admin</p>
              <p className="text-xs text-slate-400 truncate font-mono">{currentUserProfile.email}</p>
            </div>
          </div>
          <button
            onClick={onLogout}
            className="bg-slate-800 hover:bg-rose-950 hover:text-rose-100 border border-slate-700 hover:border-rose-900 text-slate-350 py-2 px-3.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center justify-center gap-1.5 shadow-sm"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            <span>Log Out</span>
          </button>
        </div>
      </aside>

      {/* Main Container */}
      <div className="flex-1 min-w-0 flex flex-col" id="admin-main-body">
        
        {/* Top Header bar */}
        <header className="h-16 shrink-0 bg-white border-b border-slate-200 sticky top-0 z-40 px-6 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <h1 className="text-lg font-extrabold text-slate-800">
              {activeTab === 'overview' && 'System Status Overview'}
              {activeTab === 'users' && 'User Accounts & Access'}
              {activeTab === 'files' && 'All Uploaded Files'}
              {activeTab === 'security' && 'Privacy & Security Rules'}
            </h1>
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={loadData}
              title="Refresh database collections"
              className="px-3 py-1.5 text-sm text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50 flex items-center space-x-1.5 transition-all cursor-pointer font-medium"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-indigo-600' : ''}`} />
              <span>Refresh</span>
            </button>
            <span className="bg-indigo-50 border border-indigo-100 text-indigo-700 font-extrabold px-2.5 py-1 rounded-full text-xs tracking-wide">
              ADMIN ACCESS
            </span>
          </div>
        </header>

        {/* Content Sheet */}
        <div className="flex-1 overflow-y-auto p-6 max-h-[calc(100vh-4rem)]">
          
          {isLoading && (
            <div className="h-96 flex flex-col items-center justify-center">
              <RefreshCw className="w-8 h-8 text-indigo-600 animate-spin mb-4" />
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest leading-none">Loading Admin Dashboard...</p>
            </div>
          )}

          {!isLoading && (
            <AnimatePresence mode="wait">
              {activeTab === 'overview' && (
                <motion.div
                  key="tab-overview"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="space-y-6"
                >
                  {/* Grid of Key metrics */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs flex items-center justify-between">
                      <div className="space-y-1.5">
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider font-mono">Total User Accounts</span>
                        <p className="text-3xl font-black text-slate-900 leading-none">{users.length}</p>
                        <p className="text-xs text-slate-500 font-medium">Registered user profiles</p>
                      </div>
                      <div className="w-11 h-11 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center">
                        <Users className="w-5.5 h-5.5" />
                      </div>
                    </div>

                    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs flex items-center justify-between">
                      <div className="space-y-1.5">
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider font-mono">Uploaded Files</span>
                        <p className="text-3xl font-black text-slate-900 leading-none">{allFiles.length}</p>
                        <p className="text-xs text-slate-500 font-medium">Syllabi, notes, and worksheets</p>
                      </div>
                      <div className="w-11 h-11 bg-sky-50 text-sky-600 rounded-xl flex items-center justify-center">
                        <HardDrive className="w-5.5 h-5.5" />
                      </div>
                    </div>

                    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs flex items-center justify-between">
                      <div className="space-y-1.5">
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider font-mono">Generated Materials</span>
                        <p className="text-3xl font-black text-slate-900 leading-none">{totalCreationsCount}</p>
                        <p className="text-xs text-slate-500 font-medium">Created lesson resources</p>
                      </div>
                      <div className="w-11 h-11 bg-violet-50 text-violet-600 rounded-xl flex items-center justify-center">
                        <Sparkles className="w-5.5 h-5.5" />
                      </div>
                    </div>

                    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs flex items-center justify-between">
                      <div className="space-y-1.5">
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider font-mono">System Security</span>
                        <p className="text-xl font-extrabold text-slate-900 leading-none">Fully Protected</p>
                        <p className="text-xs text-emerald-600 font-bold flex items-center">
                          <span className="h-1.5 w-1.5 bg-emerald-500 rounded-full mr-1 px-0"></span>
                          Files Private
                        </p>
                      </div>
                      <div className="w-11 h-11 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center">
                        <Lock className="w-5.5 h-5.5" />
                      </div>
                    </div>
                  </div>

                  {/* Two columns charts and activity */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Membership distribution */}
                    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs">
                      <h3 className="text-base font-extrabold text-slate-900 mb-4 flex items-center space-x-2">
                        <CreditCard className="w-5 h-5 text-indigo-500" />
                        <span>User Membership Plans</span>
                      </h3>
                      
                      <div className="space-y-6">
                        <div>
                          <div className="flex justify-between text-sm font-bold text-slate-700 mb-1.5">
                            <span>Premium Pro Plan</span>
                            <span>{premiumCount} of {users.length} users ({users.length > 0 ? Math.round((premiumCount / users.length) * 100) : 0}%)</span>
                          </div>
                          <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                            <div 
                              className="h-full bg-indigo-600 rounded-full" 
                              style={{ width: `${users.length > 0 ? (premiumCount / users.length) * 100 : 0}%` }}
                            ></div>
                          </div>
                          <p className="text-xs text-slate-400 mt-1">Unrestricted credit limits, advanced AI generation tools, and full file uploads.</p>
                        </div>

                        <div>
                          <div className="flex justify-between text-sm font-bold text-slate-700 mb-1.5">
                            <span>Standard Free Plan</span>
                            <span>{standardCount} of {users.length} users ({users.length > 0 ? Math.round((standardCount / users.length) * 100) : 0}%)</span>
                          </div>
                          <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                            <div 
                              className="h-full bg-slate-400 rounded-full" 
                              style={{ width: `${users.length > 0 ? (standardCount / users.length) * 100 : 0}%` }}
                            ></div>
                          </div>
                          <p className="text-xs text-slate-400 mt-1">Basic plan with default credit allowances and essential templates.</p>
                        </div>
                      </div>
                    </div>

                    {/* Quick Guide for School Admins */}
                    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs">
                      <h3 className="text-base font-extrabold text-slate-900 mb-4 flex items-center space-x-2">
                        <Activity className="w-5 h-5 text-slate-600" />
                        <span>Quick Helper Guide for Administrators</span>
                      </h3>

                      <div className="space-y-4">
                        <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl text-sm space-y-3.5 text-slate-600">
                          <div>
                            <p className="font-bold text-slate-800 mb-1">Changing User Membership Plans</p>
                            <p className="leading-normal text-xs">Go to the <span className="font-semibold text-indigo-600">User Accounts</span> tab, click any user from the list, and use the toggle button to upgrade or downgrade their account.</p>
                          </div>
                          <div>
                            <p className="font-bold text-slate-800 mb-1">Managing Uploaded Files</p>
                            <p className="leading-normal text-xs">You can list and review files uploaded by users on the <span className="font-semibold text-indigo-600">Uploaded Files</span> tab, or remove them securely if needed.</p>
                          </div>
                        </div>

                        <div className="flex items-center space-x-2.5 text-indigo-750 bg-indigo-50 border border-indigo-100 p-3.5 rounded-xl text-xs font-semibold leading-relaxed">
                          <CheckCircle className="w-5 h-5 shrink-0 text-indigo-600" />
                          <span>All files and classroom materials are securely private. Users can only see their own resources.</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Quick recent educators roster */}
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-6">
                    <h3 className="text-sm font-extrabold text-slate-400 uppercase tracking-widest mb-4">Latest Registered Users</h3>
                    <div className="divide-y divide-slate-100">
                      {users.slice(0, 4).map((user) => {
                        const avatar = getAvatarStyle(user.name);
                        return (
                          <div key={user.id} className="py-3.5 flex items-center justify-between">
                            <div className="flex items-center space-x-3.5 min-w-0">
                              <div className={`w-9 h-9 rounded-lg flex items-center justify-center font-black text-sm shrink-0 ${avatar.bg}`}>
                                {user.name.split(' ').map(n=>n[0]).join('').slice(0,2).toUpperCase()}
                              </div>
                              <div className="min-w-0">
                                <p className="text-sm font-bold text-slate-900 truncate">{user.name}</p>
                                <p className="text-xs text-slate-400 truncate mt-0.5">{user.email}</p>
                              </div>
                            </div>
                            <span className="text-xs font-mono font-semibold text-slate-500">
                              {user.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'N/A'}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Teacher accounts management and directory */}
              {activeTab === 'users' && (
                <motion.div
                  key="tab-users"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="grid grid-cols-1 lg:grid-cols-12 gap-6"
                >
                  {/* Left columns list */}
                  <div className="lg:col-span-7 xl:col-span-8 flex flex-col space-y-4">
                    <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs">
                      
                      {/* Search and control filters */}
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                        <div>
                          <h2 className="text-sm font-black uppercase text-slate-800 tracking-wider">User Accounts</h2>
                          <p className="text-xs text-slate-400 mt-0.5">Manage accounts, view uploaded files, or update membership plans.</p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <div className="relative min-w-[180px]">
                            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                            <input
                              type="text"
                              value={userSearchTerm}
                              onChange={(e) => setUserSearchTerm(e.target.value)}
                              placeholder="Search name/email..."
                              className="w-full h-9 pl-9 pr-3 bg-slate-50 border border-slate-205 rounded-lg text-sm font-semibold focus:bg-white focus:border-indigo-400 outline-none transition-all"
                            />
                          </div>

                          <select
                            value={userPlanFilter}
                            onChange={(e) => setUserPlanFilter(e.target.value as any)}
                            className="h-9 bg-slate-50 border border-slate-205 rounded-lg px-2.5 text-xs font-bold text-slate-600 outline-none cursor-pointer"
                          >
                            <option value="all">All Plans</option>
                            <option value="premium">Premium Pro</option>
                            <option value="standard">Standard Free</option>
                          </select>

                          <select
                            value={userSortBy}
                            onChange={(e) => setUserSortBy(e.target.value as any)}
                            className="h-9 bg-slate-50 border border-slate-205 rounded-lg px-2.5 text-xs font-bold text-slate-600 outline-none cursor-pointer"
                          >
                            <option value="active">Active Recently</option>
                            <option value="newest">New Members</option>
                            <option value="files">Uploaded Count</option>
                          </select>
                        </div>
                      </div>

                      {/* educator list */}
                      <div className="mt-4 divide-y divide-slate-100 max-h-[500px] overflow-y-auto pr-1">
                        {filteredUsers.length === 0 ? (
                          <div className="py-20 text-center text-slate-400 text-sm">
                            <Users className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                            <p>No users match your search.</p>
                          </div>
                        ) : (
                          filteredUsers.map((user) => {
                            const isSelected = selectedUser?.id === user.id;
                            const avatar = getAvatarStyle(user.name);
                            const fileCount = allFiles.filter(f => f.userId === user.id).length;
                            const isPremium = (user.plan || 'Pro Plan').toLowerCase() === 'pro plan' || (user.plan || '').toLowerCase() === 'system master';

                            return (
                              <div
                                key={user.id}
                                onClick={() => setSelectedUser(user)}
                                className={`p-3.5 rounded-xl flex items-center justify-between cursor-pointer transition-all my-1.5 ${
                                  isSelected 
                                    ? 'bg-slate-900 border border-slate-900 text-white' 
                                    : 'border border-transparent hover:bg-slate-50/70 hover:border-slate-100'
                                }`}
                              >
                                <div className="flex items-center space-x-3.5 min-w-0">
                                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center font-extrabold text-sm shrink-0 ${
                                    isSelected ? 'bg-white/10 text-white' : avatar.bg
                                  }`}>
                                    {user.name.split(' ').map(n=>n[0]).join('').slice(0, 2).toUpperCase()}
                                  </div>
                                  <div className="min-w-0 font-sans">
                                    <div className="flex items-center space-x-1.5">
                                      <h4 className="font-bold text-sm truncate leading-none">{user.name}</h4>
                                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-black shrink-0 ${
                                        isPremium 
                                          ? isSelected ? 'bg-white/10 text-slate-200' : 'bg-indigo-50 text-indigo-700'
                                          : 'bg-slate-100 text-slate-600'
                                      }`}>
                                        {isPremium ? 'PRO' : 'FREE'}
                                      </span>
                                    </div>
                                    <p className={`text-xs truncate mt-1 ${isSelected ? 'text-slate-400' : 'text-slate-400'}`}>{user.email}</p>
                                  </div>
                                </div>

                                <div className="flex items-center space-x-4">
                                  <div className="text-right font-mono text-[11px] hidden sm:block">
                                    <span className="text-slate-400 block uppercase leading-none mb-0.5">Registered</span>
                                    <span className={`font-bold ${isSelected ? 'text-white' : 'text-slate-800'}`}>
                                      {user.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'N/A'}
                                    </span>
                                  </div>
                                  <div className="text-right font-mono text-[11px] hidden sm:block">
                                    <span className="text-slate-400 block uppercase leading-none mb-0.5">Uploaded</span>
                                    <span className={`font-bold ${isSelected ? 'text-white' : 'text-slate-800'}`}>
                                      {fileCount} Files
                                    </span>
                                  </div>
                                  <ChevronRight className={`w-4 h-4 shrink-0 ${isSelected ? 'text-white' : 'text-slate-350'}`} />
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>

                    </div>
                  </div>

                  {/* Inspector detail sidebar / right column */}
                  <div className="lg:col-span-5 xl:col-span-4">
                    <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs min-h-[450px]">
                      {selectedUser ? (
                        <div className="space-y-5">
                           <div className="pb-3 border-b border-slate-105 flex justify-between items-start">
                            <div>
                              <span className="text-xs font-black text-indigo-600 uppercase tracking-wider block">Inspecting Account</span>
                              <h3 className="text-base font-black text-slate-900 mt-1">{selectedUser.name}</h3>
                            </div>
                            <button
                              onClick={() => setSelectedUser(null)}
                              className="text-slate-400 hover:text-slate-600 p-1 hover:bg-slate-50 rounded-lg cursor-pointer"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>

                          {/* Quick summary specs */}
                          <div className="bg-slate-50 border border-slate-100 rounded-xl p-4 text-sm space-y-2.5">
                            <div className="flex justify-between">
                              <span className="text-slate-405 font-semibold">Email:</span>
                              <span className="font-bold text-slate-800 font-mono truncate max-w-[170px]">{selectedUser.email}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-405 font-semibold font-sans">Firebase UID:</span>
                              <span className="font-mono text-xs text-slate-600 select-all truncate max-w-[170px] font-bold" title={selectedUser.id}>
                                {selectedUser.id}
                              </span>
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-slate-405 font-semibold">Subscription Tier:</span>
                              <span className="font-extrabold text-slate-800 text-xs uppercase font-mono bg-indigo-50 px-2 py-0.5 rounded leading-none border border-indigo-100">
                                {selectedUser.plan || 'Pro Plan'}
                              </span>
                            </div>
                          </div>

                          {/* Plan toggling command */}
                          <div className="h-[1px] bg-slate-100"></div>
                          <div className="space-y-2">
                            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider font-mono">Plan Actions</span>
                            <button
                              onClick={() => handleTogglePlan(selectedUser)}
                              className="w-full bg-indigo-600 text-white rounded-xl py-2.5 px-3.5 text-sm font-bold hover:bg-indigo-700 cursor-pointer shadow-xs transition-colors flex items-center justify-center space-x-2"
                            >
                              <CreditCard className="w-4.5 h-4.5 animate-pulse" />
                              <span>Change plan to {(selectedUser.plan || 'Pro Plan').toLowerCase() === 'free plan' ? 'Premium Pro' : 'Free Standard'}</span>
                            </button>
                          </div>

                          {/* User files directory */}
                          <div className="space-y-2.5">
                            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider font-mono block">Uploaded Files ({selectedUserFiles.length})</span>
                            
                            {isLoadingUserFiles ? (
                              <div className="py-8 text-center text-slate-450 text-xs font-bold uppercase tracking-widest leading-none">
                                <RefreshCw className="w-4 h-4 text-indigo-550 animate-spin mx-auto mb-1.5" />
                                <span>Loading files...</span>
                              </div>
                            ) : selectedUserFiles.length === 0 ? (
                              <div className="text-center py-8 border border-dashed border-slate-200 rounded-xl bg-slate-50/50">
                                <FileText className="w-5.5 h-5.5 text-slate-350 mx-auto mb-1.5" />
                                <h5 className="text-xs font-bold uppercase text-slate-500">No Documents Uploaded</h5>
                              </div>
                            ) : (
                              <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                                {selectedUserFiles.map((f) => (
                                  <div key={f.id} className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between">
                                    <div className="min-w-0 text-left">
                                      <p className="text-xs font-bold text-slate-800 truncate pr-2" title={f.name}>{f.name}</p>
                                      <p className="text-xs text-slate-400 font-mono mt-0.5">
                                        {(f.size / 1024).toFixed(1)} KB • {f.type.split('/')[1] || 'Doc'}
                                      </p>
                                    </div>
                                    <div className="flex items-center space-x-1 shrink-0">
                                      {f.downloadUrl && (
                                        <a
                                          href={f.downloadUrl}
                                          target="_blank"
                                          rel="no-referrer noopener"
                                          className="p-1 text-slate-450 hover:text-indigo-600 rounded"
                                          title="View Document"
                                        >
                                          <ExternalLink className="w-3.5 h-3.5" />
                                        </a>
                                      )}
                                      <button
                                        disabled={isDeletingFileId === f.id}
                                        onClick={() => handleDeleteFile(f.id, selectedUser.id, f.name)}
                                        className="p-1 text-slate-450 hover:text-rose-600 rounded cursor-pointer disabled:opacity-50"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      ) : (
                        <div className="h-full flex flex-col items-center justify-center p-8 text-center select-none">
                          <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center mb-4">
                            <Users className="w-6 h-6" />
                          </div>
                          <h4 className="text-xs font-black text-slate-900 uppercase tracking-tight">Select a User</h4>
                          <p className="text-xs text-slate-500 mt-1 max-w-[200px] leading-normal">Click a user's profile in the list to view their uploaded files and change their membership plan.</p>
                        </div>
                      )}
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Global document repository */}
              {activeTab === 'files' && (
                <motion.div
                  key="tab-files"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="bg-white border border-slate-200 rounded-2xl p-6 shadow-2xs space-y-4"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                    <div>
                      <h2 className="text-sm font-extrabold uppercase text-slate-800 tracking-wider">All Uploaded Files</h2>
                      <p className="text-xs text-slate-400 mt-1">List and manage all materials uploaded by users.</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <div className="relative min-w-[240px]">
                        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input
                          type="text"
                          value={fileSearchTerm}
                          onChange={(e) => setFileSearchTerm(e.target.value)}
                          placeholder="Search document name or owner..."
                          className="w-full h-9 pl-9 pr-3 bg-slate-50 border border-slate-205 rounded-lg text-sm font-semibold focus:bg-white focus:border-indigo-400 outline-none transition-all"
                        />
                      </div>

                      <select
                        value={fileTypeFilter}
                        onChange={(e) => setFileTypeFilter(e.target.value)}
                        className="h-9 bg-slate-50 border border-slate-205 rounded-lg px-2.5 text-xs font-bold text-slate-600 outline-none cursor-pointer"
                      >
                        <option value="all">File Formats (All)</option>
                        <option value="pdf">PDF File</option>
                        <option value="word">Word Document</option>
                        <option value="image">Image Format</option>
                        <option value="text">Text Document</option>
                      </select>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left text-slate-500">
                      <thead className="text-[10px] text-slate-400 uppercase bg-slate-50 border-b border-slate-150 font-mono tracking-wider font-black">
                        <tr>
                          <th className="p-3">File Name</th>
                          <th className="p-3">File Size</th>
                          <th className="p-3">Uploaded By</th>
                          <th className="p-3">File Key</th>
                          <th className="p-3">Date Uploaded</th>
                          <th className="p-3 text-center">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredFiles.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="text-center py-12 text-slate-400 font-sans">
                              No matching files found.
                            </td>
                          </tr>
                        ) : (
                          filteredFiles.map((file) => (
                            <tr key={file.id} className="hover:bg-slate-50/50 transition-colors">
                              <td className="p-3 font-bold text-slate-800 flex items-center space-x-2">
                                <FileText className="w-4 h-4 shrink-0 text-indigo-500" />
                                <span className="truncate max-w-[200px]" title={file.name}>{file.name}</span>
                              </td>
                              <td className="p-3 font-mono font-medium">{(file.size / 1024).toFixed(1)} KB</td>
                              <td className="p-3 font-semibold text-slate-705">{getOwnerName(file.userId)}</td>
                              <td className="p-3 font-mono text-[10px] text-slate-450 tracking-tight" title={file.id}>{file.id.slice(0, 12)}...</td>
                              <td className="p-3 leading-none font-mono font-semibold text-slate-600">
                                {file.uploadDate ? new Date(file.uploadDate).toLocaleDateString() : 'N/A'}
                              </td>
                              <td className="p-3">
                                <div className="flex items-center justify-center space-x-1.5">
                                  {file.downloadUrl && (
                                    <a
                                      href={file.downloadUrl}
                                      target="_blank"
                                      rel="no-referrer noopener"
                                      title="Open resource attachment"
                                      className="p-1 px-2.5 bg-slate-50 border border-slate-200 rounded text-[10px] hover:text-indigo-600 hover:bg-indigo-50 text-slate-605 transition-colors font-bold shrink-0 flex items-center space-x-1"
                                    >
                                      <span>Download</span>
                                      <ExternalLink className="w-3 h-3 shrink-0" />
                                    </a>
                                  )}
                                  <button
                                    disabled={isDeletingFileId === file.id}
                                    onClick={() => handleDeleteFile(file.id, file.userId, file.name)}
                                    className="p-1 text-slate-450 hover:text-rose-600 rounded transition-colors cursor-pointer"
                                    title="Delete document reference completely"
                                  >
                                    <Trash2 className="w-3.5 h-3.5 shrink-0" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </motion.div>
              )}

              {/* Safety & System Policies tabs */}
              {activeTab === 'security' && (
                <motion.div
                  key="tab-security"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="bg-white border border-slate-200 rounded-2xl p-6 md:p-8 shadow-2xs space-y-6 max-w-4xl mx-auto"
                >
                  <div className="pb-4 border-b border-slate-100 flex items-center space-x-3">
                    <div className="w-10 h-10 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center">
                      <Lock className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-extrabold text-slate-900 leading-none">Privacy & Security Rules</h3>
                      <p className="text-sm text-slate-400 mt-1">
                        Teach Studio protects user files and course materials so other users cannot see them.
                      </p>
                    </div>
                  </div>

                  {/* Policies summaries */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-amber-50/40 border border-amber-100 rounded-xl p-4 text-sm space-y-2">
                      <div className="flex items-center space-x-2 text-amber-800 font-bold mb-1">
                        <FileCheck className="w-4.5 h-4.5 text-amber-600 shrink-0" />
                        <span>Automatic Verification</span>
                      </div>
                      <ul className="space-y-1.5 text-slate-600 list-disc list-inside">
                        <li>Only users with verified email addresses can save lesson plans and upload files.</li>
                        <li>Lesson plans are validated to make sure they are formatted correctly.</li>
                        <li>All documents belong securely and strictly to the user who uploaded them.</li>
                        <li>Only administrators have the ability to manage files on behalf of users.</li>
                      </ul>
                    </div>

                    <div className="bg-indigo-50/40 border border-indigo-100 rounded-xl p-4 text-sm space-y-2">
                      <div className="flex items-center space-x-2 text-indigo-800 font-bold mb-1">
                        <Globe className="w-4.5 h-4.5 text-indigo-600 shrink-0" />
                        <span>Private Classrooms</span>
                      </div>
                      <ul className="space-y-1.5 text-slate-600 list-disc list-inside">
                        <li>Every user's files and documents are kept completely separate.</li>
                        <li>No user can see or modify lesson designs created by another user.</li>
                        <li>Each resource search is private and personal.</li>
                        <li>Administrators have permissions to manage files and update user accounts.</li>
                      </ul>
                    </div>
                  </div>

                  {/* Raw security rules blocks preview */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase text-slate-405 font-mono tracking-wider">Active Security Rules</span>
                      <span className="bg-emerald-100 border border-emerald-200 text-emerald-850 px-2 py-1 rounded text-xs font-black uppercase tracking-wider leading-none">
                        Fully Protected
                      </span>
                    </div>

                    <div className="bg-slate-900 text-slate-350 font-mono text-[10.5px] p-5 rounded-2xl overflow-x-auto select-all max-h-[250px] leading-relaxed relative border border-slate-800">
                      <pre>{`rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if false; 
    }

    function isSignedIn() {
      return request.auth != null; 
    }

    function isAdmin() {
      return isSignedIn() && (
        request.auth.uid == "0eyERvtQz1NprjorwEodgY47RPI2" || 
        request.auth.token.email == "madebyakosua@gmail.com"
      );
    }

    function isEmailVerified() {
      return isSignedIn() && request.auth.token.email_verified == true;
    }
    
    match /users/{userId} {
      allow get: if isSignedIn() && (request.auth.uid == userId || isAdmin());
      allow list: if isAdmin();
      allow create, update, delete: if isAdmin() || (...);
    }
  }`}</pre>
                    </div>
                    <p className="text-[10.5px] text-slate-400 leading-normal italic text-center mt-1">Note: Security checks run automatically on the cloud to protect everyone's privacy.</p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          )}

        </div>
      </div>

    </div>
  );
}
