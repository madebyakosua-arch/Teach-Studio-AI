/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { 
  BookOpen, 
  FileText, 
  Sparkles, 
  ListChecks, 
  ClipboardCheck, 
  ArrowRight, 
  Plus, 
  Clock, 
  Calendar 
} from 'lucide-react';
import { EducationalResource, ResourceType } from '../types';

interface DashboardProps {
  userName: string | null;
  resources: EducationalResource[];
  onCreateType: (type: ResourceType) => void;
  onViewResource: (resource: EducationalResource) => void;
  setActiveTab: (tab: string) => void;
}

export default function Dashboard({ 
  userName, 
  resources, 
  onCreateType, 
  onViewResource,
  setActiveTab
}: DashboardProps) {
  const [greeting, setGreeting] = useState('Welcome');

  useEffect(() => {
    const hrs = new Date().getHours();
    if (hrs < 12) setGreeting('Good morning');
    else if (hrs < 18) setGreeting('Good afternoon');
    else setGreeting('Good evening');
  }, []);

  const resourceCards = [
    {
      type: 'Lesson Plan' as ResourceType,
      title: 'Lesson Plan Generator',
      description: 'Quickly structure comprehensive lessons with objectives, timing benchmarks, warm-ups, and differentiated activities.',
      icon: BookOpen,
      color: 'bg-emerald-50 text-emerald-700 border-emerald-100 hover:border-emerald-300',
      badge: 'Teacher Guided'
    },
    {
      type: 'Worksheet' as ResourceType,
      title: 'Worksheet Builder',
      description: 'Generate high-fidelity, visually organized sheets with custom writing blocks, math grids, matching tables, and vocabulary.',
      icon: FileText,
      color: 'bg-indigo-50 text-indigo-700 border-indigo-100 hover:border-indigo-300',
      badge: 'Printer Friendly'
    },
    {
      type: 'Activity Sheet' as ResourceType,
      title: 'Activity Sheet Planner',
      description: 'Create engaging templates including word challenges, drawing spaces, and bold graphic puzzle sheets containing line-art accents.',
      icon: Sparkles,
      color: 'bg-violet-50 text-violet-700 border-violet-100 hover:border-violet-300',
      badge: 'Interactive & Fun'
    },
    {
      type: 'Quiz' as ResourceType,
      title: 'Quiz Constructor',
      description: 'Assemble robust multiple choice questions, correct options, standard revision quizzes, and student answer keys.',
      icon: ListChecks,
      color: 'bg-amber-50 text-amber-700 border-amber-100 hover:border-amber-300',
      badge: 'Check Understanding'
    },
    {
      type: 'Assessment' as ResourceType,
      title: 'Unit Assessment Creator',
      description: 'Formulate deeper tests, short answer challenges, rubrics, exam papers, and comprehensive evaluation matrices.',
      icon: ClipboardCheck,
      color: 'bg-rose-50 text-rose-700 border-rose-100 hover:border-rose-300',
      badge: 'Grading Ready'
    },
    {
      type: 'Activity Book' as ResourceType,
      title: 'Activity Book Generator',
      description: 'Design themed compilation booklets containing coloring, puzzles, matches, mazes, and child-tested graphic stories.',
      icon: Sparkles,
      color: 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-100 hover:border-fuchsia-300',
      badge: 'Bundle Resource'
    },
    {
      type: 'Workbook' as ResourceType,
      title: 'Workbook Designer',
      description: 'Build structured learning paths with repeated exercises, concept reviews, deep drill questions, and vocabulary lists.',
      icon: BookOpen,
      color: 'bg-cyan-50 text-cyan-700 border-cyan-100 hover:border-cyan-300',
      badge: 'Structured Study'
    },
  ];

  // Get up to 3 most recent resources
  const recents = resources.slice(0, 3);

  return (
    <div className="space-y-10 max-w-6xl mx-auto p-5 md:p-8" id="dashboard-container">
      
      {/* Welcome Card with a clean minimal aesthetic */}
      <div className="relative overflow-hidden bg-white rounded-3xl p-8 md:p-10 text-slate-800 border border-slate-200/80 shadow-[0_2px_12px_-4px_rgba(0,0,0,0.02)]">
        {/* Subtle decorative mesh background dot grids */}
        <div className="absolute inset-0 bg-child-grid opacity-35 pointer-events-none" />
        <div className="absolute -top-12 -right-12 w-64 h-64 bg-indigo-50 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 space-y-4">
          <div className="inline-flex items-center space-x-2 bg-indigo-50 text-indigo-700 border border-indigo-100/50 px-3.5 py-1.5 rounded-xl text-[10px] font-bold uppercase tracking-widest leading-none">
            <Sparkles className="w-3.5 h-3.5 text-indigo-500 animate-pulse" />
            <span>AI Studio Active</span>
          </div>
          
          <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight leading-tight max-w-2xl text-slate-900 animate-none">
            {greeting}, <span className="text-indigo-650 font-black">{userName || 'Educator'}</span>
          </h2>
          
          <p className="text-slate-500 text-xs md:text-sm max-w-xl leading-relaxed font-medium">
            Empower your teaching flows with beautiful, highly differentiated lesson printables. Define your curriculum guidelines to generate studio-grade custom worksheets, assessments, and books instantly.
          </p>
          
          <div className="pt-3 flex flex-wrap gap-2.5">
            <button
              onClick={() => setActiveTab('create')}
              className="inline-flex items-center space-x-2 bg-indigo-600 hover:bg-indigo-700 text-white px-5.5 py-3 rounded-xl text-xs font-bold transition-all shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Create a Resource</span>
            </button>
            <button
              onClick={() => setActiveTab('my-resources')}
              className="inline-flex items-center space-x-2 bg-slate-50 hover:bg-slate-105 text-slate-700 border border-slate-200/60 px-5.5 py-3 rounded-xl text-xs font-bold transition-all"
            >
              <span>Browse Library</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Grid Launcher Section - Differentiated categories with clean section outline */}
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-200/60">
          <div>
            <h3 className="text-lg font-bold text-slate-900 tracking-tight">Interactive Creators Desk</h3>
            <p className="text-xs text-slate-500 mt-0.5">Choose a primary instructional document format to begin drafting your lesson materials.</p>
          </div>
          <span className="text-[10px] font-extrabold uppercase bg-slate-100 text-slate-500 px-3 py-1.5 rounded-xl border border-slate-200/50 self-start sm:self-auto">
            {resourceCards.length} Design Presets Available
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {resourceCards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.type}
                onClick={() => onCreateType(card.type)}
                id={`launcher-card-${card.type.replace(/\s+/g, '-').toLowerCase()}`}
                className="group bg-white rounded-3xl border border-slate-200/60 hover:border-indigo-400/80 p-6 shadow-[0_2px_8px_-4px_rgba(0,0,0,0.02)] hover:shadow-[0_20px_40px_-15px_rgba(99,102,241,0.08)] transition-all duration-300 cursor-pointer flex flex-col justify-between"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className={`p-3 rounded-2xl ${card.color.split(' ')[0]} ${card.color.split(' ')[1]} border border-transparent group-hover:scale-105 transition-transform duration-200`}>
                      <Icon className="w-5.5 h-5.5" />
                    </div>
                    <span className="text-[9px] font-bold uppercase tracking-wider bg-slate-55 bg-slate-50 text-slate-500 px-2.5 py-1 rounded-lg border border-slate-150/40 font-mono">
                      {card.badge}
                    </span>
                  </div>
                  
                  <div className="space-y-1.5">
                    <h4 className="font-bold text-slate-900 group-hover:text-indigo-600 transition-colors text-base tracking-tight">
                      {card.title}
                    </h4>
                    <p className="text-xs text-slate-500 leading-relaxed font-normal line-clamp-3">
                      {card.description}
                    </p>
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-50 flex items-center justify-between text-xs font-bold text-slate-400 group-hover:text-indigo-600 transition-colors">
                  <span className="font-semibold text-slate-400 group-hover:text-indigo-500 transition-colors">Configure Guidelines</span>
                  <div className="flex items-center space-x-1 translate-x-0 group-hover:translate-x-1.5 transition-transform duration-200">
                    <span className="text-indigo-600 font-extrabold text-[11px] opacity-0 group-hover:opacity-100 transition-all">Begin</span>
                    <ArrowRight className="w-4 h-4 text-indigo-600" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recent Resources and Stats - Distinguished Sidebar Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 pt-2">
        
        {/* Recents Widget with clear border framing */}
        <div className="lg:col-span-2 bg-white rounded-[28px] border border-slate-200/60 p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-6 pb-3 border-b border-slate-100">
              <h3 className="font-extrabold text-slate-900 tracking-tight text-[15px] flex items-center space-x-2.5">
                <div className="p-1.5 bg-slate-50 border border-slate-150/50 rounded-lg text-slate-500">
                  <Clock className="w-4 h-4" />
                </div>
                <span>Workspace Activity Log</span>
              </h3>
              {resources.length > 0 && (
                <button
                  onClick={() => setActiveTab('my-resources')}
                  className="text-xs font-bold text-indigo-600 hover:text-indigo-700 bg-indigo-50/50 px-3 py-1.5 rounded-lg border border-indigo-100/30 hover:underline transition-colors"
                >
                  View Library
                </button>
              )}
            </div>

            {recents.length === 0 ? (
              <div className="text-center py-12 px-4 bg-slate-50/40 rounded-2xl border border-dashed border-slate-100">
                <p className="text-xs text-slate-400 font-bold uppercase tracking-wider">No active drafts found</p>
                <p className="text-xs text-slate-400 mt-1 max-w-xs mx-auto leading-relaxed">Let AI build your worksheets, plans or slides in high-fidelity formats.</p>
                <button
                  onClick={() => setActiveTab('create')}
                  className="mt-4 text-xs font-bold text-indigo-600 hover:text-indigo-700 bg-white border border-slate-200 px-4 py-2 rounded-xl"
                >
                  Create First Asset
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {recents.map((res) => {
                  const dateStr = new Date(res.createdAt).toLocaleDateString(undefined, {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric'
                  });
                  return (
                    <div
                      key={res.id}
                      className="flex items-center justify-between p-3 bg-slate-50/40 hover:bg-slate-50 rounded-2xl border border-slate-100/60 hover:border-indigo-100 transition-all cursor-pointer group"
                      onClick={() => onViewResource(res)}
                    >
                      <div className="flex items-center space-x-3.5 min-w-0">
                        <div className="p-2.5 bg-white border border-slate-150/40 rounded-xl text-slate-700 font-bold text-[10px] uppercase font-mono tracking-tight shrink-0 shadow-2xs">
                          {res.resourceType.split(' ')[0]}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-800 truncate group-hover:text-indigo-600 transition-colors">
                            {res.title}
                          </p>
                          <div className="flex items-center space-x-2 mt-1 text-[10px] text-slate-400 font-medium">
                            <span className="text-slate-500 font-bold text-[9px] uppercase px-1.5 py-0.5 rounded bg-slate-100">{res.resourceType}</span>
                            <span>•</span>
                            <span>{dateStr}</span>
                          </div>
                        </div>
                      </div>
                      <div className="p-1.5 bg-white rounded-lg border border-slate-100 group-hover:border-indigo-100 group-hover:text-indigo-600 text-slate-400 transition-all shrink-0">
                        <ArrowRight className="w-3.5 h-3.5 transform group-hover:translate-x-0.5 transition-transform" />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
          
          <div className="mt-5 text-center">
            <p className="text-[10px] text-slate-400 font-medium">Synced with Firebase Firestore • All modifications save automatically</p>
          </div>
        </div>

        {/* Tip / Education Highlight Widget - Minimal and elegant light block */}
        <div className="bg-indigo-50/50 text-slate-800 rounded-[28px] p-6.5 relative overflow-hidden flex flex-col justify-between border border-indigo-100/50 shadow-2xs">
          {/* Subtle line background */}
          <div className="absolute inset-0 bg-child-grid opacity-20 pointer-events-none" />
          
          <div className="relative z-10 space-y-4">
            <span className="inline-block text-[9px] font-black uppercase tracking-widest text-indigo-700 bg-indigo-100/70 border border-indigo-150/40 px-2.5 py-1 rounded-lg leading-none">
              Syllabus Standard Tip
            </span>
            
            <h4 className="font-extrabold text-[15px] text-slate-900 leading-snug tracking-tight">
              Seamless Curriculum Integration
            </h4>
            
            <p className="text-xs text-slate-500 leading-relaxed font-normal">
              Activate the <strong>Curriculum Match Option</strong> under step 4 of the generator. Our AI agent compiles precise UK National Curriculum directives, Common Core benchmarks, or Next Gen Science Standards directly into the resource footer metadata. Keep student layouts strictly printable while retaining curriculum oversight!
            </p>
          </div>

          <div className="relative z-10 mt-8 pt-5 border-t border-indigo-100/40 flex items-center space-x-2 text-[10px] text-slate-450 font-mono">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            <span>Academic Sync: September 2026</span>
          </div>
        </div>

      </div>
    </div>
  );
}
