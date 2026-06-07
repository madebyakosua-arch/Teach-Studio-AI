/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  Search, 
  Filter, 
  Trash2, 
  CopyMinus, 
  BookOpen, 
  Calendar, 
  Sparkles,
  ExternalLink,
  Plus,
  BookMarked,
  Layers,
  GraduationCap
} from 'lucide-react';
import { EducationalResource, ResourceType } from '../types';

interface MyResourcesProps {
  resources: EducationalResource[];
  onViewResource: (resource: EducationalResource) => void;
  onDeleteResource: (id: string) => Promise<void>;
  onDuplicateResource: (resource: EducationalResource) => void;
  setActiveTab: (tab: string) => void;
}

const ALL_SUBJECTS_FILTER = 'All Subjects';
const ALL_TYPES_FILTER = 'All Types';
const ALL_GRADES_FILTER = 'All Grades';

export default function MyResources({ 
  resources, 
  onViewResource, 
  onDeleteResource, 
  onDuplicateResource,
  setActiveTab
}: MyResourcesProps) {
  // Filters state
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState(ALL_TYPES_FILTER);
  const [selectedSubject, setSelectedSubject] = useState(ALL_SUBJECTS_FILTER);
  const [selectedGrade, setSelectedGrade] = useState(ALL_GRADES_FILTER);
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');

  // Gather unique subjects, types and grades listed in current items for the dynamic dropdown
  const uniqueSubjects = [ALL_SUBJECTS_FILTER, ...new Set(resources.map(r => r.promptInputs.subject))];
  const uniqueTypes = [ALL_TYPES_FILTER, 'Lesson Plan', 'Worksheet', 'Activity Sheet', 'Quiz', 'Assessment', 'Activity Book', 'Workbook', 'Powerpoints', 'Flashcards'];
  const uniqueGrades = [ALL_GRADES_FILTER, ...new Set(resources.map(r => r.promptInputs.grade))];

  // Filtering Logic
  const filteredResources = resources.filter(res => {
    const matchesSearch = res.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          res.promptInputs.topic.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = selectedType === ALL_TYPES_FILTER || res.resourceType === selectedType;
    const matchesSubject = selectedSubject === ALL_SUBJECTS_FILTER || res.promptInputs.subject === selectedSubject;
    const matchesGrade = selectedGrade === ALL_GRADES_FILTER || res.promptInputs.grade === selectedGrade;

    return matchesSearch && matchesType && matchesSubject && matchesGrade;
  }).sort((a, b) => {
    const timeA = new Date(a.createdAt).getTime();
    const timeB = new Date(b.createdAt).getTime();
    return sortOrder === 'newest' ? timeB - timeA : timeA - timeB;
  });

  return (
    <div className="max-w-6xl mx-auto p-5 md:p-8 space-y-8" id="my-resources-workspace">
      
      {/* Header section with designer focus and dynamic counts */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-slate-200/60">
        <div className="space-y-1">
          <div className="inline-flex items-center space-x-1 bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider border border-indigo-100/30">
            <BookMarked className="w-3.5 h-3.5" />
            <span>My Resources Catalog ({resources.length})</span>
          </div>
          <h2 className="text-2xl md:text-3.5xl font-extrabold text-slate-900 tracking-tight">
            My Resources
          </h2>
          <p className="text-slate-500 text-xs md:text-sm max-w-xl">
            Review, edit, duplicate, and print any of your high-fidelity educational workbooks, lesson maps, and standard test papers.
          </p>
        </div>
        
        <button
          onClick={() => setActiveTab('create')}
          className="inline-flex items-center space-x-2 bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white px-5 py-3 rounded-2xl text-xs font-bold transition-all shadow-md shadow-indigo-100 cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Generate New Asset</span>
        </button>
      </div>

      {/* Structured Search & Filters Console */}
      <div className="bg-white rounded-3xl border border-slate-200/60 p-6 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.012)] space-y-5" id="library-filters-bar">
        
        {/* Row 1: Search & Sorting */}
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search resource title, lesson objective, or target topic..."
              className="w-full h-11 bg-slate-50/75 border border-slate-200 focus:border-indigo-500 focus:bg-white rounded-xl pl-10 pr-4 text-xs font-semibold text-slate-700 outline-none transition-all placeholder:text-slate-400"
            />
          </div>

          <div className="flex items-center space-x-3 shrink-0 self-end md:self-auto w-full md:w-auto">
            <span className="text-xs text-slate-400 font-bold uppercase tracking-widest text-[10px]">Sort Order:</span>
            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as 'newest' | 'oldest')}
              className="flex-1 md:flex-none h-11 bg-slate-50 border border-slate-200 rounded-xl px-4 text-xs font-bold text-slate-700 outline-none cursor-pointer focus:border-indigo-400"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
            </select>
          </div>
        </div>

        {/* Row 2: Category Toggles (Clearly Distinguished) */}
        <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center gap-4 text-xs">
          <div className="flex items-center space-x-1 text-slate-400 font-bold uppercase tracking-widest text-[10px] mr-1 shrink-0">
            <Filter className="w-3.5 h-3.5" />
            <span>Category Filters:</span>
          </div>

          {/* Type constraint */}
          <div className="flex flex-col shrink-0 min-w-36">
            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-1 font-mono">Document Type</span>
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="h-9 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 font-bold cursor-pointer outline-none focus:border-indigo-500/50"
              id="filter-type-dropdown"
            >
              {uniqueTypes.map(t => (
                <option key={t} value={t}>{t === ALL_TYPES_FILTER ? 'All Document Formats' : t}</option>
              ))}
            </select>
          </div>

          {/* Subject constraint */}
          <div className="flex flex-col shrink-0 min-w-44">
            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-1 font-mono">Academic Subject</span>
            <select
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              className="h-9 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 font-bold cursor-pointer outline-none focus:border-indigo-500/50"
              id="filter-subject-dropdown"
            >
              {uniqueSubjects.map(s => (
                <option key={s} value={s}>{s === ALL_SUBJECTS_FILTER ? 'All Subject Areas' : s}</option>
              ))}
            </select>
          </div>

          {/* Grade constraint */}
          <div className="flex flex-col shrink-0 min-w-44">
            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-1 font-mono">Grade Level Target</span>
            <select
              value={selectedGrade}
              onChange={(e) => setSelectedGrade(e.target.value)}
              className="h-9 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 font-bold cursor-pointer outline-none focus:border-indigo-500/50"
              id="filter-grade-dropdown"
            >
              {uniqueGrades.map(g => (
                <option key={g} value={g}>{g === ALL_GRADES_FILTER ? 'All Audiences & Years' : g}</option>
              ))}
            </select>
          </div>

          {/* Reset button */}
          {(searchTerm || selectedType !== ALL_TYPES_FILTER || selectedSubject !== ALL_SUBJECTS_FILTER || selectedGrade !== ALL_GRADES_FILTER) && (
            <button
              onClick={() => {
                setSearchTerm('');
                setSelectedType(ALL_TYPES_FILTER);
                setSelectedSubject(ALL_SUBJECTS_FILTER);
                setSelectedGrade(ALL_GRADES_FILTER);
              }}
              className="mt-4 sm:mt-0 font-bold text-rose-600 hover:text-rose-700 hover:underline px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-100 transition-colors cursor-pointer text-xs"
            >
              Clear Active Filters
            </button>
          )}
        </div>
      </div>

      {/* Dynamic Grid Listing */}
      {filteredResources.length === 0 ? (
        <div className="bg-white rounded-[32px] border border-slate-200/60 p-16 text-center shadow-xs" id="empty-library-state">
          <div className="w-16 h-16 bg-indigo-50 border border-indigo-100 text-indigo-500 rounded-2xl flex items-center justify-center mx-auto mb-5 shadow-xs">
            <BookOpen className="w-8 h-8" />
          </div>
          <h4 className="text-lg font-bold text-slate-800 tracking-tight">No Matching Learning Materials Found</h4>
          <p className="text-xs text-slate-500 mt-2 max-w-sm mx-auto leading-relaxed">
            We couldn't locate any documents with your specified categories or keywords. Double-check your spelling or click below to launch the compilation generator.
          </p>
          <button
            onClick={() => setActiveTab('create')}
            className="mt-6 inline-flex items-center space-x-2 bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-3 rounded-xl text-xs font-bold transition-all shadow-xs"
          >
            <span>Create New Resource Now</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" id="resources-grid-listings">
          {filteredResources.map((res) => {
            const dateStr = new Date(res.createdAt).toLocaleDateString(undefined, {
              month: 'short',
              day: 'numeric',
              year: 'numeric'
            });

            // Set aesthetic cards borders colors based on Type to match other dashboard pages
            let accentColor = 'indigo';
            let iconBg = 'bg-indigo-50 text-indigo-700 border-indigo-150/45';
            
            if (res.resourceType === 'Lesson Plan') {
              accentColor = 'emerald';
              iconBg = 'bg-emerald-50 text-emerald-800 border-emerald-150/50';
            } else if (res.resourceType === 'Worksheet') {
              accentColor = 'indigo';
              iconBg = 'bg-indigo-50 text-indigo-800 border-indigo-150/50';
            } else if (res.resourceType === 'Activity Sheet') {
              accentColor = 'violet';
              iconBg = 'bg-violet-50 text-violet-800 border-violet-150/50';
            } else if (res.resourceType === 'Quiz') {
              accentColor = 'amber';
              iconBg = 'bg-amber-50 text-amber-800 border-amber-150/50';
            } else if (res.resourceType === 'Assessment') {
              accentColor = 'rose';
              iconBg = 'bg-rose-50 text-rose-800 border-rose-150/50';
            } else if (res.resourceType === 'Powerpoints') {
              accentColor = 'fuchsia';
              iconBg = 'bg-fuchsia-100/70 text-fuchsia-800 border-fuchsia-200/60';
            } else if (res.resourceType === 'Flashcards') {
              accentColor = 'teal';
              iconBg = 'bg-teal-50 text-teal-850 border-teal-150/55';
            }

            return (
              <div
                key={res.id}
                id={`resource-card-${res.id}`}
                className="group bg-white rounded-3xl border border-slate-200/50 hover:border-indigo-400 p-5.5 shadow-[0_2px_8px_-4px_rgba(0,0,0,0.015)] hover:shadow-[0_15px_30px_-10px_rgba(0,0,0,0.04)] transition-all duration-300 flex flex-col justify-between"
              >
                <div className="space-y-4">
                  
                  {/* Card Header metadata */}
                  <div className="flex items-center justify-between pointer-events-none">
                    <span className="text-[10px] font-bold text-slate-400 flex items-center space-x-1 font-mono">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>{dateStr}</span>
                    </span>

                    <span className={`text-[9px] font-extrabold uppercase px-2.5 py-1 rounded-lg border ${iconBg}`}>
                      {res.resourceType}
                    </span>
                  </div>

                  {/* Title and stats preview */}
                  <div className="space-y-2">
                    <h4 
                      onClick={() => onViewResource(res)}
                      className="font-extrabold text-slate-900 group-hover:text-indigo-600 transition-colors text-[15px] leading-snug cursor-pointer line-clamp-2 tracking-tight"
                    >
                      {res.title}
                    </h4>

                    <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-slate-500 font-semibold uppercase">
                      <span className="text-slate-700 bg-slate-50 px-2 py-0.5 rounded border border-slate-100">{res.promptInputs.subject}</span>
                      <span>•</span>
                      <span className="text-slate-700 bg-slate-50 px-2 py-0.5 rounded border border-slate-100">{res.promptInputs.grade}</span>
                    </div>
                  </div>

                  {/* Objective Description box */}
                  <div className="text-[11px] text-slate-500 font-medium bg-slate-50/80 rounded-2xl p-3 border border-slate-100/50 leading-relaxed font-normal">
                    <span className="font-bold text-slate-400 uppercase tracking-widest text-[9px] block mb-1">Topic:</span>
                    <span className="line-clamp-2">{res.promptInputs.topic}</span>
                  </div>
                </div>

                {/* Card Action footer (Clearly Distinguished) */}
                <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
                  <div className="flex space-x-1">
                    {/* Duplicate option */}
                    <button
                      onClick={() => onDuplicateResource(res)}
                      title="Duplicate & re-generate this layout"
                      className="p-2 text-indigo-600 hover:bg-indigo-50 border border-transparent hover:border-indigo-100/40 rounded-xl transition-all cursor-pointer"
                    >
                      <CopyMinus className="w-4 h-4" />
                    </button>
                    {/* Delete option */}
                    <button
                      onClick={() => {
                        if (confirm(`Are you sure you want to permanently delete: "${res.title}"?`)) {
                          onDeleteResource(res.id);
                        }
                      }}
                      title="Permanently remove file draft"
                      className="p-2 text-rose-500 hover:bg-rose-50 border border-transparent hover:border-rose-100/40 rounded-xl transition-all cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <button
                    onClick={() => onViewResource(res)}
                    className="inline-flex items-center space-x-1 px-3 py-1.5 text-xs font-bold text-indigo-600 hover:text-white bg-indigo-50/50 hover:bg-indigo-600 border border-indigo-100/40 hover:border-indigo-600 rounded-xl transition-all"
                  >
                    <span>Print & Share</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                </div>

              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
