/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { 
  FolderOpen, 
  Upload, 
  FileText, 
  Trash2, 
  Search, 
  Calendar, 
  Eye, 
  X, 
  FileDown, 
  Database,
  Sparkles,
  Info 
} from 'lucide-react';
import { UploadedFile } from '../types';
import { StorageService } from '../firebase';

interface MyFilesProps {
  userId: string;
  files: UploadedFile[];
  onUploadComplete: () => void;
  onDeleteFile: (id: string) => Promise<void>;
}

export default function MyFiles({ 
  userId, 
  files, 
  onUploadComplete, 
  onDeleteFile 
}: MyFilesProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [isDragOver, setIsDragOver] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [description, setDescription] = useState('');
  
  // Preview modal state
  const [previewFile, setPreviewFile] = useState<UploadedFile | null>(null);
  const [previewText, setPreviewText] = useState<string>('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const processAndUploadFile = async (file: File) => {
    if (file.size > 5 * 1024 * 1024) {
      setUploadError("The file exceeds the maximum 5MB limit. Please upload a smaller document.");
      return;
    }

    setIsUploading(true);
    setUploadError(null);

    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = async () => {
      try {
        const base64Str = reader.result as string;
        const cleanBase64 = base64Str.split(',')[1] || '';
        
        const newFile: UploadedFile = {
          id: 'file_' + Math.random().toString(36).substring(2, 11),
          userId: userId,
          name: file.name,
          size: Math.round(file.size / 1024), // Size in KB
          type: file.type || 'application/octet-stream',
          uploadDate: new Date().toISOString(),
          base64: cleanBase64,
          description: description.trim() || undefined
        };

        // Pass direct raw File as second argument for Firebase Storage!
        await StorageService.saveFile(newFile, file);
        setDescription('');
        if (fileInputRef.current) fileInputRef.current.value = '';
        
        onUploadComplete();
      } catch (err: any) {
        console.error(err);
        setUploadError(err.message || 'We could not upload your file securely. Please try again.');
      } finally {
        setIsUploading(false);
      }
    };
    reader.onerror = () => {
      setUploadError("Failed to read the file. Please check file permissions.");
      setIsUploading(false);
    };
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processAndUploadFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processAndUploadFile(e.target.files[0]);
    }
  };

  // Decode base64 to displayable text (with Storage URL download support)
  const viewFileDetails = async (file: UploadedFile) => {
    setPreviewFile(file);
    setPreviewText("Loading file preview from secure storage...");
    if (file.type.startsWith('text/') || file.name.endsWith('.txt') || file.name.endsWith('.md') || file.name.endsWith('.json')) {
      try {
        const base64Content = await StorageService.getFileContentAsBase64(file);
        try {
          const decoded = decodeURIComponent(escape(window.atob(base64Content)));
          setPreviewText(decoded);
        } catch (e) {
          try {
            const decoded = window.atob(base64Content);
            setPreviewText(decoded);
          } catch {
            setPreviewText("Contains binary content. No text-only preview is available.");
          }
        }
      } catch (err) {
        setPreviewText("Failed to download file preview from secure storage.");
      }
    } else {
      setPreviewText("Previews are only available for plain text, Markdown, or JSON documents. PDFs can be downloaded as context files directly.");
    }
  };

  const triggerDownload = async (file: UploadedFile) => {
    if (file.downloadUrl) {
      try {
        const link = document.createElement('a');
        link.href = file.downloadUrl;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.setAttribute('download', file.name);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        return;
      } catch (err) {
         console.warn("Direct download failed, falling back to new window:", err);
         window.open(file.downloadUrl, '_blank');
         return;
      }
    }

    try {
      const link = document.createElement('a');
      link.href = `data:${file.type};base64,${file.base64}`;
      link.download = file.name;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      alert("Failed to trigger file download.");
    }
  };

  const filteredFiles = files.filter(f => 
    f.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    (f.description && f.description.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="max-w-6xl mx-auto p-4 md:p-8" id="my-files-workspace">
      {/* Header */}
      <div className="mb-8">
        <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight flex items-center space-x-2">
          <FolderOpen className="w-7 h-7 text-indigo-600" />
          <span>My File Vault</span>
        </h2>
        <p className="text-slate-500 text-xs md:text-sm mt-1">
          Securely upload and manage reference materials, school curricula, and student lists for AI-guided resource generation.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Side: Upload Panel */}
        <div className="lg:col-span-1 bg-white border border-slate-100 rounded-3xl p-6 shadow-xs h-fit space-y-5">
          <h3 className="font-extrabold text-lg text-slate-800 tracking-tight flex items-center space-x-2">
            <Upload className="w-5 h-5 text-indigo-500" />
            <span>Upload New Document</span>
          </h3>

          {/* Optional file description */}
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">Optional File Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g., Grade 3 New Curriculum standards, or Week 4 pizza fractions text outline..."
              rows={3}
              className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-400 rounded-xl p-3 text-xs font-semibold text-slate-700 outline-none resize-none"
            />
          </div>

          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`
              border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all duration-150 flex flex-col items-center justify-center
              ${isDragOver 
                ? 'border-indigo-500 bg-indigo-50/30' 
                : 'border-slate-200 bg-slate-50/50 hover:bg-slate-50 hover:border-slate-300'
              }
            `}
            onClick={() => !isUploading && fileInputRef.current?.click()}
          >
            <Upload className={`w-8 h-8 ${isUploading ? 'animate-bounce text-indigo-600' : 'text-slate-400'} mb-2.5`} />
            <p className="text-xs font-bold text-slate-700">
              {isUploading ? "Uploading file..." : "Drag & drop file here, or browse"}
            </p>
            <p className="text-[10px] text-slate-400 mt-1.5 font-normal">
              Supports PDF, TXT, MD, JSON documents (Max 5MB).
            </p>
            <input
              type="file"
              ref={fileInputRef}
              className="hidden"
              accept=".pdf,.txt,.md,.json"
              onChange={handleFileChange}
              disabled={isUploading}
            />
          </div>

          {uploadError && (
            <div className="bg-rose-50 border border-rose-100 rounded-xl p-3.5 text-[11px] font-semibold text-rose-700 flex items-start space-x-2 leading-normal">
              <Info className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
              <p className="flex-1">{uploadError}</p>
            </div>
          )}

          <div className="bg-slate-50/50 border border-slate-100 rounded-2xl p-4 space-y-2">
            <div className="flex items-center space-x-1.5 text-indigo-700">
              <Database className="w-4 h-4" />
              <span className="text-xs font-bold uppercase tracking-wider">Storage Details</span>
            </div>
            <p className="text-[11px] text-slate-500 leading-normal">
              All documents are stored within a secure, user-level namespace using fine-grained Firestore safety filters. Only you can view or query these reference attachments.
            </p>
          </div>
        </div>

        {/* Right Side: File list library */}
        <div className="lg:col-span-2 space-y-4">
          {/* Search bar */}
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search documents by file name or description..."
              className="w-full h-11 bg-white border border-slate-200 focus:border-indigo-500 rounded-2xl pl-10 pr-4 text-xs font-medium text-slate-700 outline-none shadow-xs"
            />
          </div>

          {/* Files container */}
          {filteredFiles.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-150 p-12 text-center flex flex-col items-center justify-center">
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4">
                <FileText className="w-6 h-6" />
              </div>
              <h4 className="font-bold text-slate-800 text-sm">No files found</h4>
              <p className="text-slate-400 text-xs mt-1.5 max-w-xs leading-normal">
                {searchTerm ? "No documents match your filter. Try a different search query!" : "Your vault is empty. Upload reference worksheets or textbooks on the left panel."}
              </p>
            </div>
          ) : (
            <div className="bg-white rounded-3xl border border-slate-100 divide-y divide-slate-100 shadow-xs overflow-hidden">
              {filteredFiles.map((file) => (
                <div 
                  key={file.id} 
                  className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/50 transition-all"
                >
                  <div className="flex items-start space-x-3.5 min-w-0">
                    <div className="p-3 bg-indigo-50 text-indigo-600 rounded-2xl">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-bold text-xs text-slate-800 truncate">{file.name}</h4>
                      {file.description && (
                        <p className="text-[11px] text-slate-500 mt-1 font-medium leading-normal line-clamp-1">{file.description}</p>
                      )}
                      <div className="flex items-center space-x-3 mt-1.5 text-[10px] text-slate-400 font-medium">
                        <span className="flex items-center space-x-1">
                          <Calendar className="w-3.5 h-3.5" />
                          <span>{new Date(file.uploadDate).toLocaleDateString()}</span>
                        </span>
                        <span>•</span>
                        <span>{file.size} KB</span>
                        <span>•</span>
                        <span className="uppercase">{file.type.split('/')[1] || 'DOC'}</span>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center space-x-2 self-end sm:self-auto">
                    <button
                      onClick={() => viewFileDetails(file)}
                      className="p-2 text-indigo-600 hover:bg-indigo-50 bg-slate-50 rounded-xl transition-colors cursor-pointer"
                      title="Preview content metadata"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => triggerDownload(file)}
                      className="p-2 text-slate-600 hover:bg-slate-100 bg-slate-50 rounded-xl transition-colors cursor-pointer"
                      title="Download file"
                    >
                      <FileDown className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => {
                        if (confirm(`Are you sure you want to securely delete "${file.name}"?`)) {
                          onDeleteFile(file.id);
                        }
                      }}
                      className="p-2 text-rose-500 hover:bg-rose-50 bg-slate-50 rounded-xl transition-colors cursor-pointer"
                      title="Delete file"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* File Preview Modal */}
      {previewFile && (
        <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-xs">
          <div className="bg-white rounded-3xl border border-slate-150 max-w-2xl w-full max-h-[80vh] flex flex-col shadow-2xl relative">
            <button
              onClick={() => {
                setPreviewFile(null);
                setPreviewText('');
              }}
              className="absolute right-4 top-4 p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-xl transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Modal Header */}
            <div className="p-6 border-b border-slate-100 flex items-start space-x-3 pr-12">
              <div className="p-3 bg-indigo-50 text-indigo-600 rounded-2xl shrink-0">
                <FileText className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="font-extrabold text-sm text-slate-900 truncate">{previewFile.name}</h3>
                <p className="text-[11px] text-slate-500 mt-0.5 font-semibold">
                  Uploaded File Details • {previewFile.size} KB • {previewFile.type}
                </p>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto flex-1 space-y-4">
              {previewFile.description && (
                <div className="bg-indigo-50/50 border border-indigo-100 p-4 rounded-2xl">
                  <div className="flex items-center space-x-1.5 text-indigo-700 mb-1">
                    <Info className="w-4 h-4" />
                    <span className="text-2xs font-extrabold uppercase tracking-wider">File Synopsis</span>
                  </div>
                  <p className="text-xs text-indigo-900 font-semibold leading-normal">{previewFile.description}</p>
                </div>
              )}

              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">Content / Structure Preview</span>
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 overflow-x-auto">
                  <pre className="font-mono text-[11px] text-slate-600 whitespace-pre-wrap leading-relaxed max-h-60 overflow-y-auto">
                    {previewText}
                  </pre>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-50 rounded-b-3xl border-t border-slate-100 flex items-center justify-between">
              <div className="text-[10px] text-slate-400 font-semibold">
                Uploaded: {new Date(previewFile.uploadDate).toLocaleString()}
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => triggerDownload(previewFile)}
                  className="inline-flex items-center space-x-1.5 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer"
                >
                  <FileDown className="w-4 h-4" />
                  <span>Download File</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
