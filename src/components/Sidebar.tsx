/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  LayoutDashboard, 
  FilePlus, 
  Files, 
  User, 
  LogOut, 
  Menu, 
  X, 
  GraduationCap,
  FolderOpen,
  Sparkles
} from 'lucide-react';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  userEmail: string | null;
  userName: string | null;
  onLogout: () => void;
}

export default function Sidebar({ 
  activeTab, 
  setActiveTab, 
  userEmail, 
  userName, 
  onLogout 
}: SidebarProps) {
  const [isOpen, setIsOpen] = useState(false);

  const navigationGroups = [
    {
      title: 'Studio Workspace',
      items: [
        { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { id: 'create', label: 'Create New Resource', icon: FilePlus },
        { id: 'my-resources', label: 'My Resources', icon: Files },
      ]
    },
    {
      title: 'My Materials',
      items: [
        { id: 'my-files', label: 'Attached Files & Context', icon: FolderOpen },
      ]
    },
    {
      title: 'Teacher Profile',
      items: [
        { id: 'account', label: 'Account & Limits', icon: User },
      ]
    }
  ];

  const handleTabClick = (tabId: string) => {
    setActiveTab(tabId);
    setIsOpen(false);
  };

  return (
    <>
      {/* Mobile Top Bar with modern blur and dark tone matching */}
      <div className="md:hidden flex items-center justify-between bg-slate-900/95 backdrop-blur-md px-5 py-4 border-b border-slate-800 sticky top-0 z-40">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-2xl bg-amber-500/10 text-amber-400 flex items-center justify-center border border-amber-500/20">
            <GraduationCap className="w-5.5 h-5.5 text-amber-400" />
          </div>
          <div>
            <span className="font-extrabold text-base text-white tracking-tight block">Teach Studio AI</span>
            <span className="text-[10px] font-bold text-amber-400 uppercase tracking-widest block -mt-1">Teaching Companion</span>
          </div>
        </div>
        <button 
          onClick={() => setIsOpen(!isOpen)} 
          className="p-2 rounded-xl text-slate-300 hover:bg-slate-805 hover:bg-slate-800 border border-slate-700 transition-colors"
          id="mobile-menu-toggle"
        >
          {isOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Sidebar overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs z-40 md:hidden" 
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Main Sidebar (Desktop & Mobile) - Styled with Slate-900 to distinguish clearly from main template sheets */}
      <aside className={`
        fixed md:sticky top-0 left-0 bottom-0 z-50
        w-68 bg-slate-900 border-r border-slate-800 shadow-[4px_0_24px_-10px_rgba(0,0,0,0.15)]
        flex flex-col h-screen transition-all duration-300 ease-in-out
        ${isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
      `} id="app-sidebar">
        
        {/* Sidebar Header - High visual contrast and beautiful branding */}
        <div className="p-6 pb-2">
          <div className="flex items-center space-x-3.5">
            <div className="relative w-11 h-11 rounded-2xl bg-slate-800 border border-slate-700 flex items-center justify-center text-amber-400 shadow-md shadow-slate-950/20">
              <GraduationCap className="w-5.5 h-5.5" />
              <span className="absolute -top-1 -right-1 flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-amber-500"></span>
              </span>
            </div>
            <div>
              <h1 className="font-extrabold text-[16px] text-white tracking-tight leading-none">Teach Studio AI</h1>
              <span className="text-[10.5px] font-bold text-amber-400 block mt-1.5 leading-none">
                Teaching Companion
              </span>
            </div>
          </div>
        </div>

        {/* Navigation Groups */}
        <nav className="flex-1 px-4 py-6 space-y-6 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {navigationGroups.map((group) => (
            <div key={group.title} className="space-y-1.5">
              <h3 className="px-3 text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                {group.title}
              </h3>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const IconComponent = item.icon;
                  // Handle highlights properly (treat 'preview' tab as dashboard or My Resources matching)
                  const isActive = activeTab === item.id || (item.id === 'my-resources' && activeTab === 'preview');
                  
                  return (
                    <button
                      key={item.id}
                      id={`sidebar-nav-${item.id}`}
                      onClick={() => handleTabClick(item.id)}
                      className={`
                        w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-[12.5px] font-semibold tracking-tight transition-all duration-150 relative group/btn
                        ${isActive 
                          ? 'bg-amber-500/10 text-amber-300 font-bold border border-amber-500/20 shadow-[0_2px_8px_-3px_rgba(245,158,11,0.15)]' 
                          : 'text-slate-300 hover:bg-slate-800/60 hover:text-white border border-transparent'
                        }
                      `}
                    >
                      {/* Active Left Indicator Bar */}
                      {isActive && (
                        <span className="absolute left-0 top-1/4 bottom-1/4 w-1 bg-amber-500 rounded-r-md" />
                      )}

                      <div className="flex items-center space-x-3">
                        <IconComponent className={`w-4.5 h-4.5 transition-colors ${isActive ? 'text-amber-450 text-amber-400' : 'text-slate-400 group-hover/btn:text-slate-200'}`} />
                        <span>{item.label}</span>
                      </div>
                      
                      {isActive && (
                        <div className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* User profile & Log Out at the bottom in a polished contrast container */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/20">
          <div className="px-3 py-2.5 mb-3 bg-slate-900/40 rounded-xl border border-slate-800/50">
            <div className="flex items-center space-x-3">
              <div className="w-9 h-9 rounded-xl bg-slate-800 border border-slate-705 text-amber-400 flex items-center justify-center font-bold text-xs uppercase">
                {userName ? userName.charAt(0).toUpperCase() : 'E'}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-slate-100 truncate leading-tight animate-none">
                  {userName || 'Educator Account'}
                </p>
                <span className="text-[9.5px] font-bold text-amber-450 block mt-0.5 text-amber-400">
                  PRO Plan Active
                </span>
              </div>
            </div>
            <p className="text-[10px] text-slate-400 truncate mt-2.5 pl-0.5 font-mono">
              {userEmail || 'teacher@school.edu'}
            </p>
          </div>
          
          <button
            onClick={() => {
              setIsOpen(false);
              onLogout();
            }}
            id="sidebar-logout-btn"
            className="w-full flex items-center justify-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-bold text-slate-400 hover:bg-rose-950/20 hover:text-rose-450 hover:text-rose-450 border border-transparent hover:border-rose-900/20 transition-colors"
          >
            <LogOut className="w-4 h-4 text-slate-400 group-hover:text-rose-400" />
            <span>Sign Out Session</span>
          </button>
        </div>
      </aside>
    </>
  );
}
