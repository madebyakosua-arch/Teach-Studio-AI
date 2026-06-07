/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import html2canvas from 'html2canvas';
import pptxgen from 'pptxgenjs';
import { 
  Printer, 
  FileDown, 
  Copy, 
  Save, 
  CopyMinus, 
  Edit, 
  Check, 
  BookmarkCheck, 
  ArrowLeft, 
  Info,
  Maximize2,
  Minimize2,
  Presentation,
  Eye,
  FileText,
  Sliders
} from 'lucide-react';
import { EducationalResource } from '../types';

interface ResourcePreviewProps {
  resource: EducationalResource;
  onBack: () => void;
  onSave: (id: string, updatedTitle: string, updatedContent: string) => Promise<void>;
  onDuplicate: (resource: EducationalResource) => void;
}

export default function ResourcePreview({ 
  resource, 
  onBack, 
  onSave, 
  onDuplicate 
}: ResourcePreviewProps) {
  const [title, setTitle] = useState(resource.title);
  const [content, setContent] = useState(resource.content);
  const [isEditable, setIsEditable] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isZoomed, setIsZoomed] = useState(false);
  const [isExportingWord, setIsExportingWord] = useState(false);

  // Custom high-fidelity Print Preview state metrics
  const [previewMode, setPreviewMode] = useState<'interactive' | 'print'>(
    resource.resourceType === 'Powerpoints' ? 'interactive' : 'print'
  );
  const [printOrientation, setPrintOrientation] = useState<'portrait' | 'landscape'>(
    resource.orientation === 'landscape' ? 'landscape' : 'portrait'
  );
  const [simulateGrayscale, setSimulateGrayscale] = useState(resource.colorScheme === 'blackWhite');
  const [printZoom, setPrintZoom] = useState(80);

  // Synchronize separate page-by-page edits back into the main continuous content state
  const handlePageEditBlur = (index: number, updatedPageHtml: string) => {
    const rawContent = content;
    const parsedPages = getParsedPages(rawContent);
    parsedPages[index] = updatedPageHtml;
    const mergedHTML = parsedPages.join('\n<div class="page-break my-6"><span class="hidden">Page Break</span></div>\n');
    setContent(mergedHTML);
  };

  // States for PowerPoint slides-specific viewer
  const [slides, setSlides] = useState<string[]>([]);
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);

  const documentRef = useRef<HTMLDivElement>(null);
  const activeSlideRef = useRef<HTMLDivElement>(null);

  // Programmatic page partitioner to separate pages beautifully and insert illustrated page numbers
  const getParsedPages = (html: string): string[] => {
    const docWrapper = document.createElement('div');
    docWrapper.innerHTML = html;

    let targetContainer: HTMLElement = docWrapper;
    const firstEl = docWrapper.firstElementChild as HTMLElement;
    if (firstEl && (firstEl.id === 'printable-document' || firstEl.classList.contains('printable-document'))) {
      targetContainer = firstEl;
    }

    const pagesHtmlList: string[] = [];
    let currentPageHtml = "";

    const children = Array.from(targetContainer.childNodes);
    children.forEach((node) => {
      let isPageBreak = false;
      if (node.nodeType === Node.ELEMENT_NODE) {
        const el = node as HTMLElement;
        if (el.classList.contains('page-break') || el.querySelector('.page-break')) {
          isPageBreak = true;
        }
      }

      if (isPageBreak) {
        if (currentPageHtml.trim()) {
          pagesHtmlList.push(currentPageHtml);
        }
        currentPageHtml = "";
      } else {
        const outerHTML = node.nodeType === Node.ELEMENT_NODE 
          ? (node as HTMLElement).outerHTML 
          : node.textContent || '';
        currentPageHtml += outerHTML;
      }
    });

    if (currentPageHtml.trim()) {
      pagesHtmlList.push(currentPageHtml);
    }

    if (pagesHtmlList.length === 0) {
      pagesHtmlList.push(html);
    }

    return pagesHtmlList;
  };

  // Sync active slide edits back to the main content buffer
  const syncActiveSlideContent = (): string => {
    if (resource.resourceType === 'Powerpoints' && activeSlideRef.current) {
      const currentHtml = activeSlideRef.current.innerHTML;
      const updatedSlides = [...slides];
      updatedSlides[activeSlideIndex] = currentHtml;
      setSlides(updatedSlides);
      
      const mergedHTML = updatedSlides.map(s => s.trim()).join('\n<div class="page-break my-6"><span class="hidden">Page Break</span></div>\n');
      setContent(mergedHTML);
      return mergedHTML;
    }
    return content;
  };

  useEffect(() => {
    setTitle(resource.title);
    setContent(resource.content);
    if (resource.resourceType === 'Powerpoints') {
      const parsed = getParsedPages(resource.content);
      setSlides(parsed);
      setActiveSlideIndex(0);
    }
  }, [resource]);


  // Download PDF uses the low-cost print option formatting and standalone compiled preview popup
  const handleDownloadPDF = () => {
    // If the teacher was currently editing, update the component's state before printing
    let rawContent = content;
    if (isEditable) {
      if (resource.resourceType === 'Powerpoints') {
        rawContent = syncActiveSlideContent();
      } else if (documentRef.current) {
        rawContent = documentRef.current.innerHTML;
      }
    }

    const curriculumIndicator = resource.promptInputs.hasCurriculumMatch && resource.promptInputs.matchedObjective
      ? `<div style="margin-top: 35px; font-size: 11px; font-family: 'Poppins', Arial, sans-serif; color: #475569; border-top: 1px dashed #cbd5e1; padding-top: 15px;">
          <strong>Curriculum Match Standard:</strong> Aligned with ${resource.promptInputs.curriculumRegion} Guidelines: <strong>${resource.promptInputs.matchedObjective}</strong>
         </div>`
      : '';

    const isPowerpoint = resource.resourceType === 'Powerpoints';
    const isLandscape = isPowerpoint || resource.orientation === 'landscape';
    const minHeightValue = isPowerpoint ? '167.06mm' : (isLandscape ? '210mm' : '297mm');
    const aspectRatioValue = isPowerpoint ? '16/9' : (isLandscape ? '1.414' : 'auto');
    const pageClass = isPowerpoint ? 'print-page-powerpoint' : (isLandscape ? 'print-page-landscape' : 'print-page-portrait');

    const parsedPages = getParsedPages(rawContent);

    // Render pages beautifully styled with illustrated headers, footers and page numbering
    const compiledPagesMarkup = parsedPages.map((pageContent, index) => {
      const isFirstPage = index === 0;
      const pageNum = index + 1;
      const totalPages = parsedPages.length;

      return `
        <div class="print-page ${pageClass} flex flex-col justify-between bg-white border border-slate-100 rounded-2xl shadow-xs p-8 mb-8 relative" style="min-height: ${minHeightValue}; aspect-ratio: ${aspectRatioValue}; box-sizing: border-box;">
          
          <!-- Illustrated Top Border Decoration -->
          <div class="absolute top-0 left-0 right-0 h-1.5 bg-indigo-600 rounded-t-2xl"></div>

          <!-- Illustrated Sub Header (On consecutive pages) -->
          ${!isFirstPage ? `
            <div class="flex items-center justify-between border-b border-slate-100 pb-3 mb-6 text-[10px] text-slate-400 font-extrabold tracking-wider uppercase">
              <div class="flex items-center space-x-2">
                <svg class="w-4 h-4 text-indigo-500 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M22 10v6M2 10l10-5 10 5-10 5z"/>
                  <path d="M6 12v5c0 2 2 3 6 3s6-1 6-3v-5"/>
                </svg>
                <span>${resource.resourceType} • Topic: ${resource.promptInputs.topic}</span>
              </div>
              <div class="flex items-center space-x-1">
                <span class="bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-md font-extrabold text-[9px]">${resource.promptInputs.abilityLevel}</span>
              </div>
            </div>
          ` : ''}

          <!-- Page Content Block -->
          <div class="flex-1 min-w-0">
            ${pageContent}
            ${index === totalPages - 1 ? curriculumIndicator : ''}
          </div>

          <!-- Professionally Illustrated page navigation footers -->
          <div class="mt-8 border-t border-slate-100 pt-4 flex items-center justify-between text-[11px] text-slate-400 font-bold uppercase tracking-wider">
            <div class="flex items-center space-x-2">
              <svg class="w-4 h-4 text-emerald-500 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20M4 19.5A2.5 2.5 0 0 0 6.5 22H20M4 19.5V3.5A2.5 2.5 0 0 1 6.5 1M20 3.5V17M14 3v14"/>
              </svg>
              <span>Subject: <span class="text-slate-600 font-extrabold">${resource.promptInputs.subject}</span> • Audience: <span class="text-slate-600 font-extrabold">${resource.promptInputs.grade}</span></span>
            </div>
            
            <div class="flex items-center space-x-4 normal-case tracking-normal">
              <span class="text-[10px] font-mono text-slate-400 italic">Created with Teach Studio AI</span>
              <div class="flex items-center space-x-1.5 px-3 py-1 bg-slate-50 border border-slate-150 text-slate-700 font-extrabold rounded-xl">
                <!-- Illustrated Star Graphic -->
                <svg class="w-3.5 h-3.5 text-amber-500 fill-amber-500 shrink-0" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
                </svg>
                <span>Page ${pageNum} of ${totalPages}</span>
              </div>
            </div>
          </div>
        </div>
      `;
    }).join('');

    // Create a self-contained, print-perfect HTML page
    const printHtml = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>${title}</title>
          <script src="https://cdn.tailwindcss.com"></script>
          <script>
            tailwind.config = {
              theme: {
                extend: {
                  fontFamily: {
                    sans: ['Poppins', 'Inter', 'sans-serif'],
                  }
                }
              }
            }
          </script>
          <style>
            @import url('https://fonts.googleapis.com/css2?family=Poppins:ital,wght=0,300;0,400;0,500;0,600;0,700;1,400&family=Inter:wght@300;400;500;600;700&display=swap');
            
            body {
              font-family: 'Poppins', 'Inter', system-ui, -apple-system, sans-serif;
              background-color: #f8fafc;
              color: #0d1527;
              -webkit-font-smoothing: antialiased;
              padding: 0;
              margin: 0;
            }

            /* Custom illustration and design classes for worksheets */
            .thick-outline {
              border: 3px solid #000000 !important;
            }

            .medium-outline {
              border: 2px solid #1e293b !important;
            }

            /* Education visual element highlights */
            .child-grid {
              background-image: radial-gradient(#cbd5e1 1.5px, transparent 1.5px) !important;
              background-size: 20px 20px !important;
            }

            .child-lines {
              background-image: linear-gradient(#cbd5e1 1px, transparent 1px) !important;
              background-size: 100% 24px !important;
            }

            /* Overrides to support naturally expanding content inside student activity cells */
            .printable-document [style*="height"],
            .print-page [style*="height"] {
              height: auto !important;
              min-height: inherit !important;
            }

            * {
              box-sizing: border-box;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }

            /* Prevent any text overflow from cut off boxes */
            p, div, span, h1, h2, h3, h4, h5, h6, table, tr, td, th {
              overflow-wrap: break-word !important;
              word-break: break-word !important;
            }

            @page {
              size: ${resource.resourceType === 'Powerpoints' ? '297mm 167.06mm' : (resource.orientation === 'landscape' ? 'landscape' : 'portrait')};
              margin: 0;
            }

            @media print {
              .no-print {
                display: none !important;
              }
              body {
                margin: 0 !important;
                padding: 0 !important;
                background-color: white !important;
              }
              .print-page {
                page-break-inside: avoid !important;
                break-inside: avoid !important;
                page-break-before: always !important;
                break-before: page !important;
                page-break-after: avoid !important;
                break-after: avoid !important;
                box-shadow: none !important;
                border: none !important;
                margin: 0 !important;
                padding: 1.2cm !important;
                display: flex !important;
                flex-direction: column !important;
                justify-content: space-between !important;
                box-sizing: border-box !important;
                border-radius: 0 !important;
                overflow: hidden !important;
              }
              .print-page:first-child {
                page-break-before: avoid !important;
                break-before: avoid !important;
              }
              .print-page-portrait {
                width: 210mm !important;
                height: 297mm !important;
                min-height: 297mm !important;
                max-height: 297mm !important;
              }
              .print-page-landscape {
                width: 297mm !important;
                height: 210mm !important;
                min-height: 210mm !important;
                max-height: 210mm !important;
              }
              .print-page-powerpoint {
                width: 297mm !important;
                height: 167.06mm !important;
                min-height: 167.06mm !important;
                max-height: 167.06mm !important;
              }
            }
          </style>
        </head>
        <body class="p-4 md:p-8">
          
          <!-- Interactive floating helper console for single standalone printed document -->
          <div class="no-print bg-slate-50 border border-slate-200 p-4 mb-8 rounded-2xl flex items-center justify-between max-w-4xl mx-auto shadow-xs">
            <div>
              <h2 class="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5 animate-pulse">
                <span class="inline-block w-2.5 h-2.5 bg-emerald-500 rounded-full"></span>
                <span>Print Preview Console</span>
              </h2>
              <p class="text-[10px] text-slate-500 mt-0.5">Your high-fidelity educational sheet is ready. Select 'Save as PDF' in the destination menu.</p>
            </div>
            <div class="flex items-center space-x-2">
              <button 
                onclick="window.print()" 
                class="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-sm transition-all cursor-pointer"
              >
                Print / Save PDF
              </button>
              <button 
                onclick="window.close()" 
                class="px-3 py-2 bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 rounded-xl text-xs font-bold transition-all cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>

          <div id="printable-document" class="max-w-4xl mx-auto">
            ${compiledPagesMarkup}
          </div>

          <script>
            window.onload = function() {
              setTimeout(function() {
                window.print();
              }, 700);
            };
          </script>
        </body>
      </html>
    `;

    try {
      const printWindow = window.open('', '_blank');
      if (printWindow) {
        printWindow.document.write(printHtml);
        printWindow.document.close();
      } else {
        // Fallback popup if browser blocks popup
        console.warn("Popup blocked. Printing locally within standard iframe viewport.");
        window.print();
      }
    } catch (e) {
      console.error("Exception opening printed popup window, falling back:", e);
      window.print();
    }
  };

  // Download as Word .doc with ultra-precise high-fidelity, editable native layouts and page breaks
  const handleDownloadWord = async () => {
    if (!documentRef.current) return;
    
    setIsExportingWord(true);
    
    try {
      let rawContent = content;
      if (isEditable) {
        if (resource.resourceType === 'Powerpoints') {
          rawContent = syncActiveSlideContent();
        } else if (documentRef.current) {
          rawContent = documentRef.current.innerHTML;
        }
      }

      const curriculumIndicator = resource.promptInputs.hasCurriculumMatch && resource.promptInputs.matchedObjective
        ? `<div style="margin-top: 30px; font-size: 11px; font-family: Arial, sans-serif; color: #475569; position: relative;">
            <strong>Curriculum Match Indicator:</strong> Aligned with ${resource.promptInputs.curriculumRegion} Standards: ${resource.promptInputs.matchedObjective}
           </div>`
        : '';

      const isLandscape = resource.resourceType === 'Powerpoints' || resource.orientation === 'landscape';
      const parsedPages = getParsedPages(rawContent);

      const compiledWordPages = parsedPages.map((pageContent, index) => {
        const pageNum = index + 1;
        const totalPages = parsedPages.length;

        return `
          <div class="word-page" style="margin-bottom: 30px;">
            ${pageContent}
            
            ${index === totalPages - 1 ? curriculumIndicator : ''}

            <!-- Clear any floated layout elements to prevent overlap or page cutoff inside Word section -->
            <div style="clear: both; height: 1px; overflow: hidden;"></div>

            <!-- Professional Word Footer with illustrated layout -->
            <div style="margin-top: 35px; border-top: 2px solid #e2e8f0; padding-top: 10px; font-size: 11px; font-family: 'Poppins', Arial, sans-serif; color: #64748b; font-weight: bold;">
              <table border="0" cellpadding="0" cellspacing="0" style="width: 100%; border: none !important;">
                <tr style="border: none !important;">
                  <td style="border: none !important; padding: 0; font-size: 11px; text-align: left; color: #475569;">
                    Subject: ${resource.promptInputs.subject} • Audience: ${resource.promptInputs.grade}
                  </td>
                  <td style="border: none !important; padding: 0; font-size: 11px; text-align: right; color: #475569; font-weight: bold;">
                    Page ${pageNum} of ${totalPages}
                  </td>
                </tr>
              </table>
            </div>
          </div>

          <!-- Strict Word Page Break Definition -->
          ${index < totalPages - 1 ? '<br style="page-break-before: always; clear: both; mso-break-type: section-break;" />' : ''}
        `;
      }).join('');

      const docContent = `
        <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
          <head>
            <meta charset="utf-8">
            <title>${title}</title>
            <!--[if gte mso 9]>
            <xml>
              <w:WordDocument>
                <w:View>Print</w:View>
                <w:Zoom>100</w:Zoom>
                <w:DoNotOptimizeForBrowser/>
              </w:WordDocument>
            </xml>
            <![endif]-->
            <style>
              @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700&family=Inter:wght@300;400;500;600;700&display=swap');
              
              @page WordSection1 {
                size: ${resource.resourceType === 'Powerpoints' ? '10in 5.625in' : (isLandscape ? '11in 8.5in' : '8.5in 11in')};
                margin: ${resource.resourceType === 'Powerpoints' ? '0.5in' : '1in'};
              }
              div.WordSection1 {
                page: WordSection1;
              }

              body {
                font-family: 'Poppins', 'Inter', 'Segoe UI', Arial, sans-serif;
                color: #1a202c;
                margin: 40px;
                line-height: 1.5;
                background-color: #ffffff;
              }
              p, p span, span, h1, h2, h3, h4, h5, h6, li, td, th {
                font-family: 'Poppins', 'Inter', 'Segoe UI', Arial, sans-serif !important;
              }
              .printable-document {
                max-width: ${isLandscape ? '1000px' : '800px'};
                margin: 0 auto;
                background: #ffffff;
              }
              
              /* Responsive columns layout translation for MS Word HTML engine (Flexbox & CSS Grid) */
              .grid {
                display: block !important;
                width: 100% !important;
                clear: both !important;
              }
              
              /* Support cards, grids and tables grids */
              .grid-cols-2 > *, .grid-cols-1.sm\\:grid-cols-2 > * {
                display: inline-block !important;
                width: 48% !important;
                margin-right: 1.5% !important;
                margin-bottom: 15px !important;
                vertical-align: top !important;
                float: left !important;
              }
              .grid-cols-3 > *, .grid-cols-1.sm\\:grid-cols-3 > * {
                display: inline-block !important;
                width: 31% !important;
                margin-right: 1.5% !important;
                margin-bottom: 15px !important;
                vertical-align: top !important;
                float: left !important;
              }
              .flex {
                display: block !important;
                clear: both !important;
                width: 100% !important;
              }
              
              /* Standard high-fidelity decoration styles and colors */
              .border-4 { border: 4px solid #1e293b !important; }
              .border-3 { border: 3px solid #1e293b !important; }
              .border-2 { border: 2px solid #cbd5e1 !important; }
              .border { border: 1px solid #e2e8f0 !important; }
              .border-dashed { border-style: dashed !important; }
              .rounded-2xl { border-radius: 16px !important; }
              .rounded-xl { border-radius: 12px !important; }
              .p-4 { padding: 16px !important; }
              .p-5 { padding: 20px !important; }
              .p-6 { padding: 24px !important; }
              .p-8 { padding: 32px !important; }
              .m-2 { margin: 8px !important; }
              .mt-4 { margin-top: 16px !important; }
              .mb-4 { margin-bottom: 16px !important; }
              
              /* Custom palette backgrounds */
              .bg-slate-50\\/50, .bg-slate-50, .bg-slate-50\\/70 { background-color: #f8fafc !important; }
              .bg-slate-100 { background-color: #f1f5f9 !important; }
              .bg-indigo-50\\/50, .bg-indigo-50, .bg-indigo-50\\/10 { background-color: #f0f2ff !important; }
              .bg-emerald-50, .bg-emerald-50\\/50 { background-color: #ecfdf5 !important; }
              .bg-rose-50, .bg-rose-50\\/50 { background-color: #fff1f2 !important; }
              .bg-amber-50 { background-color: #fef3c7 !important; }
              .bg-teal-50\\/40, .bg-teal-50, .bg-teal-50\\/30 { background-color: #f0fdfa !important; }
              
              /* Font colors */
              .text-indigo-700 { color: #4338ca !important; }
              .text-indigo-600 { color: #4f46e5 !important; }
              .text-slate-600 { color: #475569 !important; }
              .text-slate-800 { color: #1e293b !important; }
              .font-bold { font-weight: bold !important; }
              .font-semibold { font-weight: bold !important; }
              
              /* SVG container handling inside MS Word */
              svg {
                max-width: 35px !important;
                height: auto !important;
                display: inline-block !important;
                vertical-align: middle !important;
              }
              
              /* Word table borders styling */
              table {
                width: 100%;
                border-collapse: collapse;
                margin: 20px 0;
              }
              th, td {
                border: 1px solid #cbd5e1 !important;
                padding: 10px 14px;
                text-align: left;
              }
              h1, h2, h3, h4, h5, h6 {
                color: #111827;
                font-weight: bold;
                margin-top: 15px;
                margin-bottom: 10px;
              }
              h1 { font-size: 24px !important; }
              h2 { font-size: 20px !important; }
              h3 { font-size: 16px !important; }
              
              .page-break {
                page-break-before: always;
                margin-top: 40px;
                border-top: 3px dashed #94a3b8;
                padding-top: 15px;
                clear: both;
              }
            </style>
          </head>
          <body>
            <div class="printable-document WordSection1">
              ${compiledWordPages}
            </div>
          </body>
        </html>
      `;

      const blob = new Blob(['\ufeff' + docContent], { type: 'application/msword;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${title.replace(/[\s\W]+/g, '_').toLowerCase()}.doc`;
      document.body.appendChild(link);
      link.click();
      setTimeout(() => {
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      }, 150);
    } catch (err) {
      console.error("HTML-to-Canvas Word Snapshot creation failed:", err);
    } finally {
      setIsExportingWord(false);
    }
  };

  // Download as PowerPoint presentation (Genuine native PPTX format!)
  const handleDownloadPowerPoint = () => {
    try {
      // Sync active slide edits if any
      const rawContent = isEditable ? syncActiveSlideContent() : content;
      const pInputs = (resource.promptInputs || {}) as any;
      const parsedPages = getParsedPages(rawContent);

      const pptx = new pptxgen();
      pptx.layout = 'LAYOUT_16x9';

      const subjectVal = pInputs.subject || 'GeneralTopic';
      const gradeVal = pInputs.grade || 'N/A';

      parsedPages.forEach((pageContent, index) => {
        const pageNum = index + 1;
        const totalPages = parsedPages.length;

        const slide = pptx.addSlide();

        // Background color based on theme selection
        const isBw = resource.colorScheme === 'blackWhite';
        slide.background = { fill: isBw ? 'FFFFFF' : 'F8FAFC' };

        // Parse HTML page elements
        const tempEl = document.createElement('div');
        tempEl.innerHTML = pageContent;

        // Try to find the title
        let slideTitle = "";
        const hTags = tempEl.querySelectorAll('h1, h2, h3, h4');
        if (hTags.length > 0) {
          slideTitle = hTags[0].textContent?.trim() || "";
          hTags[0].remove();
        }

        if (!slideTitle) {
          slideTitle = index === 0 ? title : `${title} - Part ${pageNum}`;
        }

        // 1. Draw Title
        slide.addText(slideTitle, {
          x: 0.6,
          y: 0.4,
          w: 12.1,
          h: 0.9,
          fontSize: 26,
          bold: true,
          color: isBw ? '0F172A' : '1E1B4B',
          fontFace: 'Arial',
          align: 'left' as const,
          valign: 'middle' as const
        });

        // 2. Beautiful custom line divider (Safe, bulletproof textbox fill strategy)
        slide.addText("", {
          x: 0.6,
          y: 1.2,
          w: 12.1,
          h: 0.04,
          fill: { color: isBw ? '000000' : 'F59E0B' }
        });

        // Check if there is a table on this slide page
        const tableEl = tempEl.querySelector('table');
        
        // Parse list elements and sequential blocks recursively
        const textItems: { text: string; options?: any }[] = [];
        
        const processNode = (el: HTMLElement) => {
          const tagName = el.tagName.toLowerCase();
          
          // Skip page break & nested table & footers
          if (el.classList.contains('page-break') || el.classList.contains('no-print') || tagName === 'table' || tagName === 'svg') {
            return;
          }
          
          if (tagName === 'h1' || tagName === 'h2' || tagName === 'h3' || tagName === 'h4' || tagName === 'h5' || tagName === 'h6') {
            const txt = el.textContent?.trim() || "";
            if (txt && txt !== slideTitle) {
              const leadingNL = textItems.length > 0 ? "\n\n" : "";
              textItems.push({
                text: `${leadingNL}${txt}\n`,
                options: { color: isBw ? '020617' : '4F46E5', fontSize: 16, bold: true, fontFace: 'Arial' }
              });
            }
          } else if (tagName === 'li') {
            const txt = el.textContent?.trim() || "";
            if (txt) {
              textItems.push({
                text: `${txt}\n`,
                options: { bullet: true, color: isBw ? '1E293B' : '312E81', fontSize: 13, fontFace: 'Arial' }
              });
            }
          } else if (tagName === 'p' || el.classList.contains('text-sm') || el.classList.contains('text-base')) {
            const txt = el.textContent?.trim() || "";
            if (txt && txt !== slideTitle && txt.length > 1) {
              textItems.push({
                text: `${txt}\n\n`,
                options: { color: isBw ? '1E293B' : '1E1B4B', fontSize: 12, fontFace: 'Arial' }
              });
            }
          } else if (el.children.length > 0) {
            Array.from(el.children).forEach(child => processNode(child as HTMLElement));
          } else {
            const txt = el.textContent?.trim() || "";
            if (txt && txt !== slideTitle && txt.length > 1) {
              textItems.push({
                text: `${txt}\n\n`,
                options: { color: isBw ? '1E293B' : '312E81', fontSize: 12, fontFace: 'Arial' }
              });
            }
          }
        };

        processNode(tempEl);

        // Treat fallback: Split strings if no specific styles were found
        if (textItems.length === 0) {
          const rawText = tempEl.innerText || "";
          const lines = rawText.split('\n').map(l => l.trim()).filter(l => l.length > 0);
          lines.forEach(line => {
            textItems.push({
              text: `${line}\n\n`,
              options: { color: isBw ? '1E293B' : '312E81', fontSize: 13, fontFace: 'Arial' }
            });
          });
        }

        if (tableEl) {
          const rows = tableEl.querySelectorAll('tr');
          const tableData: any[][] = [];
          rows.forEach((tr, rowIndex) => {
            const cells = tr.querySelectorAll('th, td');
            const rowData: any[] = [];
            cells.forEach(cell => {
              const isHeader = cell.tagName.toLowerCase() === 'th' || rowIndex === 0;
              rowData.push({ 
                text: cell.textContent?.trim() || "",
                options: {
                  bold: isHeader,
                  fill: { color: isHeader ? (isBw ? 'E2E8F0' : 'EEF2FF') : 'FFFFFF' },
                  color: isHeader ? (isBw ? '0F172A' : '312E81') : '1E293B',
                  align: 'left' as const,
                  valign: 'middle' as const
                }
              });
            });
            if (rowData.length > 0) {
              tableData.push(rowData);
            }
          });

          // Draw text items above the table or side-by-side if they exist
          if (textItems.length > 0) {
            // Cap text items height/placement to avoid overflow
            slide.addText(textItems, {
              x: 0.6,
              y: 1.3,
              w: 12.1,
              h: 1.0,
              align: 'left' as const,
              valign: 'top' as const
            });

            if (tableData.length > 0) {
              slide.addTable(tableData, {
                x: 0.6,
                y: 2.3,
                w: 12.1,
                h: 3.7,
                border: { type: 'solid', pt: 1, color: 'CBD5E1' },
                fill: { color: 'FFFFFF' },
                fontSize: 10
              });
            }
          } else {
            if (tableData.length > 0) {
              slide.addTable(tableData, {
                x: 0.6,
                y: 1.5,
                w: 12.1,
                h: 4.5,
                border: { type: 'solid', pt: 1, color: 'CBD5E1' },
                fill: { color: 'FFFFFF' },
                fontSize: 11
              });
            }
          }
        } else {
          // No table, standard text presentation layout
          if (textItems.length > 0) {
            slide.addText(textItems, {
              x: 0.6,
              y: 1.5,
              w: 12.1,
              h: 4.8,
              align: 'left' as const,
              valign: 'top' as const
            });
          }
        }

        // Draw elegant bottom presenter bar
        const footerColor = isBw ? '64748B' : '6366F1';
        slide.addText(`Slide Topic: ${pInputs.subject || 'Learning Topic'} • Target Grade: ${pInputs.grade || 'Audience'} | Teach Studio AI`, {
          x: 0.6,
          y: 6.5,
          w: 8.5,
          h: 0.4,
          fontSize: 10,
          color: footerColor,
          italic: true,
          valign: 'middle' as const
        });

        slide.addText(`Slide ${pageNum} of ${totalPages}`, {
          x: 9.3,
          y: 6.5,
          w: 3.4,
          h: 0.4,
          fontSize: 10,
          color: footerColor,
          bold: true,
          align: 'right' as const,
          valign: 'middle' as const
        });
      });

      pptx.writeFile({ fileName: `${title.replace(/[\s\W]+/g, '_').toLowerCase()}.pptx` });
    } catch (err: any) {
      console.error("Failed to export PowerPoint presentation:", err);
      alert("Encountered an issue formatting this PowerPoint document. Please try again.");
    }
  };

  const handleCopyText = () => {
    const rawText = documentRef.current?.innerText || '';
    navigator.clipboard.writeText(rawText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSaveChanges = async () => {
    setIsSaving(true);
    const updatedContent = resource.resourceType === 'Powerpoints'
      ? syncActiveSlideContent()
      : documentRef.current ? documentRef.current.innerHTML : content;
    try {
      await onSave(resource.id, title, updatedContent);
      setContent(updatedContent);
      setSaveSuccess(true);
      setIsEditable(false);
      setTimeout(() => setSaveSuccess(false), 2500);
    } catch (err) {
      alert("Failed to save changes. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDuplicateClick = () => {
    const rawContent = resource.resourceType === 'Powerpoints'
      ? syncActiveSlideContent()
      : documentRef.current ? documentRef.current.innerHTML : content;
    onDuplicate({
      ...resource,
      title: `${title} (Copy)`,
      content: rawContent
    });
  };

  return (
    <div className="max-w-7xl mx-auto p-4 md:p-8" id="resource-preview-panel">
      {/* Action Navigation Header */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4 no-print" id="preview-actions-bar">
        <div className="flex items-center space-x-3">
          <button
            onClick={onBack}
            className="p-2.5 rounded-xl bg-white border border-slate-100 hover:bg-slate-50 text-slate-600 transition-colors cursor-pointer"
            id="back-to-resources-btn"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md">
              {resource.resourceType}
            </span>
            <div className="flex items-center space-x-2 mt-1">
              {isEditable ? (
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="text-lg md:text-xl font-extrabold text-slate-800 border-b-2 border-indigo-500 outline-none w-64 md:w-80"
                />
              ) : (
                <h2 className="text-lg md:text-xl font-extrabold text-slate-900 tracking-tight leading-tight">
                  {title}
                </h2>
              )}
            </div>
          </div>
        </div>

        {/* Action button triggers list */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Text Editable Toggle */}
          <button
            onClick={() => {
              if (isEditable) {
                handleSaveChanges();
              } else {
                setIsEditable(true);
              }
            }}
            id="toggle-edit-mode-btn"
            className={`
              inline-flex items-center space-x-1.5 px-4 h-11 rounded-xl text-xs font-semibold border transition-all cursor-pointer
              ${isEditable 
                ? 'bg-indigo-600 text-white border-indigo-600 hover:bg-indigo-700 font-bold shadow-xs' 
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }
            `}
          >
            {isEditable ? <Check className="w-4 h-4" /> : <Edit className="w-4 h-4 text-slate-400" />}
            <span>{isEditable ? 'Confirm Edit' : 'Edit Document'}</span>
          </button>

          {/* Save trigger */}
          <button
            onClick={handleSaveChanges}
            disabled={isSaving}
            id="save-changes-trigger"
            className="inline-flex items-center space-x-1.5 px-4 h-11 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-xl text-xs font-semibold cursor-pointer transition-colors"
          >
            <Save className="w-4 h-4 text-emerald-600" />
            <span>{isSaving ? 'Saving...' : 'Save Draft'}</span>
          </button>

          {/* Copy Plain Text */}
          <button
            onClick={handleCopyText}
            id="copy-text-trigger"
            className="inline-flex items-center space-x-1.5 px-4 h-11 bg-slate-50 text-slate-600 hover:bg-slate-100 rounded-xl text-xs font-semibold cursor-pointer transition-colors"
          >
            <Copy className="w-4 h-4 text-slate-400" />
            <span>{copied ? 'Copied Text!' : 'Copy Text'}</span>
          </button>

          {/* Copy / Duplicate schema */}
          <button
            onClick={handleDuplicateClick}
            id="duplicate-resource-trigger"
            className="inline-flex items-center space-x-1.5 px-4 h-11 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-xl text-xs font-semibold cursor-pointer transition-colors"
          >
            <CopyMinus className="w-4 h-4 text-indigo-500" />
            <span>Duplicate</span>
          </button>

          {/* Export MS Word */}
          <button
            onClick={handleDownloadWord}
            disabled={isExportingWord}
            id="word-export-trigger"
            className="inline-flex items-center space-x-1.5 px-4 h-11 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-xl text-xs font-semibold cursor-pointer transition-colors disabled:opacity-55 disabled:pointer-events-none"
          >
            {isExportingWord ? (
              <>
                <span className="w-4 h-4 rounded-full border-2 border-indigo-600 border-t-transparent animate-spin" />
                <span>Formatting Document...</span>
              </>
            ) : (
              <>
                <FileDown className="w-4 h-4 text-indigo-500" />
                <span>Download a Word Document</span>
              </>
            )}
          </button>

          {/* Export PowerPoint */}
          {resource.resourceType === 'Powerpoints' && (
            <button
              onClick={handleDownloadPowerPoint}
              id="powerpoint-export-trigger"
              className="inline-flex items-center space-x-1.5 px-4 h-11 bg-amber-50 text-amber-900 hover:bg-amber-100 rounded-xl text-xs font-bold cursor-pointer transition-all border-2 border-amber-500 shadow-xs ring-2 ring-amber-400/50"
            >
              <Presentation className="w-4 h-4 text-amber-700 animate-pulse" />
              <span>Download as PowerPoint</span>
            </button>
          )}

          {/* Export PDF Print */}
          <button
            onClick={handleDownloadPDF}
            id="pdf-print-trigger"
            className="inline-flex items-center space-x-1.5 px-4 h-11 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-xs cursor-pointer transition-all"
          >
            <Printer className="w-4 h-4" />
            <span>Download as PDF</span>
          </button>
        </div>
      </div>

      {saveSuccess && (
        <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-3 text-xs text-emerald-800 font-semibold mb-4 no-print shadow-xs flex items-center space-x-2 animate-fade-in">
          <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-md text-[10px] uppercase font-mono">Success</span>
          <span>Draft changes safely updated in resources file!</span>
        </div>
      )}

      {/* Workspace split view */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start" id="preview-split-box">
        {/* Side Panel Stats & Guides */}
        <div className="lg:col-span-1 space-y-5 no-print" id="preview-meta-panel">
          <div className="bg-white rounded-3xl border border-slate-100 p-5 shadow-xs">
            <h4 className="font-bold text-slate-800 text-xs uppercase tracking-wider mb-3 flex items-center space-x-2">
              <Info className="w-4 h-4 text-slate-400" />
              <span>Guidelines Summary</span>
            </h4>
            <div className="space-y-3.5 text-xs text-slate-600">
              <div className="flex justify-between py-1 border-b border-slate-50">
                <span className="text-slate-400">Resource</span>
                <span className="font-semibold text-slate-800">{resource.resourceType}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-50">
                <span className="text-slate-400">Orientation</span>
                <span className="font-semibold text-slate-800 capitalize">{resource.orientation}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-50">
                <span className="text-slate-400">Page size</span>
                <span className="font-semibold text-slate-800">{resource.resourceSize}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-50">
                <span className="text-slate-400">Palette</span>
                <span className="font-semibold text-slate-800">
                  {resource.colorScheme === 'blackWhite' ? 'Printer black/grey' : 'Child Pastel'}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-50">
                <span className="text-slate-400">Audience</span>
                <span className="font-semibold text-slate-800">{resource.promptInputs.grade}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-50 text-wrap">
                <span className="text-slate-400">Topic</span>
                <span className="font-semibold text-slate-800 shrink-0 text-right w-24 truncate" title={resource.promptInputs.topic}>
                  {resource.promptInputs.topic}
                </span>
              </div>
            </div>
          </div>

          {resource.promptInputs.hasCurriculumMatch && (
            <div className="bg-indigo-50 border border-indigo-100 rounded-2xl p-4 shadow-xs">
              <h4 className="font-bold text-slate-700 text-xs uppercase tracking-wider mb-2.5 flex items-center space-x-1.5">
                <BookmarkCheck className="w-4 h-4 text-indigo-500" />
                <span>Curriculum Align</span>
              </h4>
              <p className="text-xs text-slate-600 leading-relaxed font-semibold">
                Objective Code & Standard Match:
              </p>
              <div className="text-[10px] text-indigo-900 bg-white border border-indigo-100 rounded-lg p-2.5 mt-2 leading-relaxed font-mono">
                {resource.promptInputs.matchedObjective || "Standard match guides the background guidelines of tasks."}
              </div>
              <span className="text-[9px] text-slate-400 mt-2 block leading-normal">
                Teacher-only View Indicator: Aligned with England/USA guidelines. Note is omitted on printable pdf screens.
              </span>
            </div>
          )}

          <div className="bg-amber-50 border border-amber-100 rounded-2xl p-4 text-xs text-amber-800 font-medium">
            <h5 className="font-bold mb-1">💡 Edit Prompt Tips:</h5>
            <p className="leading-relaxed">
              Enable **Edit Document** to modify anything directly on the worksheet right here! Double-click text to change terms, reword instructions, or erase questions easily before exporting.
            </p>
          </div>
        </div>

        {/* Outer Document canvas frame */}
        <div className="lg:col-span-3 bg-slate-100 rounded-3xl p-4 md:p-6 shadow-inner relative flex flex-col items-center">
          
          {resource.resourceType === 'Powerpoints' ? (
            <div className="w-full flex flex-col md:flex-row gap-6 items-start">
              {/* Slide Side Thumbnails list */}
              <div className="flex flex-row md:flex-col gap-3 overflow-x-auto md:overflow-y-auto w-full md:w-52 md:shrink-0 pr-0 md:pr-2 pb-4 md:pb-0 scrollbar-thin max-h-[500px]">
                {slides.map((slideContent, index) => {
                  const tempDiv = document.createElement('div');
                  tempDiv.innerHTML = slideContent;
                  // Try to find subtitle or headers for slide visual guide
                  const slideTitleText = tempDiv.querySelector('h1, h2, h3, h4')?.textContent?.trim() || `Slide ${index + 1}`;
                  const isActive = index === activeSlideIndex;

                  return (
                    <button
                      key={index}
                      onClick={() => {
                        if (isEditable && activeSlideRef.current) {
                          const updatedSlides = [...slides];
                          updatedSlides[activeSlideIndex] = activeSlideRef.current.innerHTML;
                          setSlides(updatedSlides);
                        }
                        setActiveSlideIndex(index);
                      }}
                      className={`w-full aspect-[16/9] flex-shrink-0 cursor-pointer rounded-xl p-3 text-left border-2 transition-all relative overflow-hidden select-none outline-none ${
                        isActive 
                          ? 'border-indigo-600 bg-indigo-50/50 ring-2 ring-indigo-500/30' 
                          : 'border-slate-200 hover:border-indigo-400 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <div className="text-[9px] text-slate-400 font-extrabold pb-0.5">SLIDE {index + 1}</div>
                      <div className="text-xs font-bold text-slate-800 line-clamp-2 leading-snug">{slideTitleText}</div>
                      <div className="absolute bottom-1 right-2 text-[8px] bg-indigo-100 text-indigo-700 font-bold px-1.5 py-0.5 rounded">
                        16:9
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Active Widescreen Slide Deck Presentation Viewer */}
              <div className="flex-1 w-full flex flex-col">
                <div className="w-full flex items-center justify-between mb-3 no-print">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider flex items-center space-x-1.5">
                    <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span>{isEditable ? '✍️ Slide Edit Live Console' : '📺 Slide Presentation Preview'}</span>
                  </span>
                  <span className="text-xs font-bold text-slate-500">
                    Slide {activeSlideIndex + 1} of {slides.length}
                  </span>
                </div>

                <div 
                  className={`
                    w-full aspect-[16/9] bg-white text-slate-800 shadow-md border border-slate-200 p-8 md:p-12 relative flex flex-col justify-between transition-all overflow-y-auto
                    ${isEditable ? 'ring-4 ring-indigo-500/35 border-indigo-500 rounded-xl' : 'rounded-2xl'}
                  `}
                >
                  {/* Decorative slide border */}
                  <div className={`absolute top-0 left-0 right-0 h-1.5 ${resource.colorScheme === 'blackWhite' ? 'bg-slate-800' : 'bg-indigo-600'}`} />

                  {/* Dynamic slide main sandbox frame */}
                  <div
                    ref={activeSlideRef}
                    key={activeSlideIndex}
                    contentEditable={isEditable}
                    suppressContentEditableWarning
                    className={`printable-content-editor focus:outline-none w-full flex-grow text-left ${
                      resource.colorScheme === 'blackWhite' ? 'cls-bw' : 'cls-pastel'
                    }`}
                    onBlur={() => {
                      if (isEditable && activeSlideRef.current) {
                        const updatedSlides = [...slides];
                        updatedSlides[activeSlideIndex] = activeSlideRef.current.innerHTML;
                        setSlides(updatedSlides);
                      }
                    }}
                    dangerouslySetInnerHTML={{ __html: slides[activeSlideIndex] || "" }}
                  />

                  {/* Technical visual slide metrics presenter style footer */}
                  <div className="border-t border-slate-100 pt-3 mt-6 flex items-center justify-between text-[10px] text-slate-400 font-extrabold uppercase tracking-widest select-none">
                    <div>
                      Topic: <span className="text-slate-600 italic">{resource.promptInputs.topic}</span>
                    </div>
                    <div>
                      Slide {activeSlideIndex + 1} of {slides.length}
                    </div>
                  </div>
                </div>

                {/* slide slide-deck slide slider pagination panel */}
                <div className="flex items-center justify-center space-x-4 mt-6 no-print">
                  <button
                    disabled={activeSlideIndex === 0}
                    onClick={() => {
                      if (isEditable && activeSlideRef.current) {
                        const updatedSlides = [...slides];
                        updatedSlides[activeSlideIndex] = activeSlideRef.current.innerHTML;
                        setSlides(updatedSlides);
                      }
                      setActiveSlideIndex(prev => Math.max(0, prev - 1));
                    }}
                    className="px-4 py-2.5 text-xs font-bold text-slate-600 bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-xl disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-sm cursor-pointer"
                  >
                    ← Previous
                  </button>

                  <span className="text-xs font-extrabold text-slate-500 bg-white border border-slate-200/50 rounded-lg px-3 py-1.5 shadow-xs">
                    {activeSlideIndex + 1} / {slides.length}
                  </span>

                  <button
                    disabled={activeSlideIndex === slides.length - 1}
                    onClick={() => {
                      if (isEditable && activeSlideRef.current) {
                        const updatedSlides = [...slides];
                        updatedSlides[activeSlideIndex] = activeSlideRef.current.innerHTML;
                        setSlides(updatedSlides);
                      }
                      setActiveSlideIndex(prev => Math.min(slides.length - 1, prev + 1));
                    }}
                    className="px-4 py-2.5 text-xs font-bold text-slate-600 bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-xl disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-sm cursor-pointer"
                  >
                    Next Slide →
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <>
              {/* Dynamic Mode Switcher for Document types */}
              <div className="w-full mb-5 flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-slate-200/60 pb-4 gap-3 no-print">
                <div className="flex items-center space-x-2">
                  <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-widest block select-none">
                    PREVIEW MODE:
                  </span>
                  <div className="inline-flex bg-slate-250/60 p-1 rounded-xl border border-slate-200 bg-slate-100">
                    <button
                      onClick={() => setPreviewMode('print')}
                      className={`inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        previewMode === 'print'
                          ? 'bg-white text-indigo-700 shadow-xs'
                          : 'text-slate-500 hover:text-slate-700'
                      }`}
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>A4 Print Preview</span>
                    </button>
                    <button
                      onClick={() => setPreviewMode('interactive')}
                      className={`inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        previewMode === 'interactive'
                          ? 'bg-white text-indigo-700 shadow-xs'
                          : 'text-slate-500 hover:text-slate-700'
                      }`}
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Continuous Web Edit</span>
                    </button>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-[10px] text-indigo-600 font-extrabold uppercase tracking-wider block bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-100">
                    {previewMode === 'print' ? '📄 Simulated Standard A4 Layout' : '📝 Interactive Stream Editor'}
                  </span>
                </div>
              </div>

              {previewMode === 'print' ? (
                <div className="w-full flex flex-col items-center">
                  
                  {/* Dynamic Print Simulator Custom Settings Tool Bar */}
                  <div className="w-full bg-white border border-slate-200/60 rounded-2xl p-4 mb-6 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xs no-print">
                    <div className="flex items-center space-x-2.5">
                      <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600 block shrink-0">
                        <Sliders className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-xs font-extrabold text-slate-800 uppercase tracking-widest leading-none">Layout Simulator Settings</h4>
                        <p className="text-[9px] text-slate-400 mt-1.5">Configure page fitting, custom printer grids & zoom</p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-3 text-xs">
                      {/* Dynamic simulated paper orientation toggling */}
                      {(resource.resourceType as string) === 'Powerpoints' ? (
                        <div className="flex items-center space-x-1.5 bg-indigo-50 border border-indigo-150 px-3 py-2 rounded-xl text-indigo-700 select-none">
                          <Presentation className="w-3.5 h-3.5 shrink-0" />
                          <span className="text-[10px] font-extrabold uppercase tracking-wide">Slide Format: 16:9 Widescreen</span>
                        </div>
                      ) : (
                        <div className="flex items-center space-x-1 bg-slate-50 border border-slate-150 p-1 rounded-xl">
                          <button
                            onClick={() => setPrintOrientation('portrait')}
                            className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold transition-all cursor-pointer ${
                              printOrientation === 'portrait'
                                ? 'bg-white text-indigo-700 shadow-xs border border-slate-100'
                                : 'text-slate-400 hover:text-slate-600'
                            }`}
                          >
                            Portrait (A4)
                          </button>
                          <button
                            onClick={() => setPrintOrientation('landscape')}
                            className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold transition-all cursor-pointer ${
                              printOrientation === 'landscape'
                                ? 'bg-white text-indigo-700 shadow-xs border border-slate-100'
                                : 'text-slate-400 hover:text-slate-600'
                            }`}
                          >
                            Landscape (A4)
                          </button>
                        </div>
                      )}

                      {/* Ink saver Greyscale Filter */}
                      <button
                        onClick={() => setSimulateGrayscale(!simulateGrayscale)}
                        className={`px-3 py-2 border rounded-xl text-[10px] font-extrabold flex items-center space-x-1.5 transition-colors cursor-pointer ${
                          simulateGrayscale
                            ? 'bg-slate-800 text-white border-slate-800'
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <span className={`w-2 h-2 rounded-full ${simulateGrayscale ? 'bg-emerald-400 animate-pulse' : 'bg-slate-300'}`} />
                        <span>{simulateGrayscale ? 'Ink Saver Active' : 'Grayscale (Ink Saver)'}</span>
                      </button>

                      {/* Zoom Scale indicator slider */}
                      <div className="flex items-center space-x-2.5 bg-slate-50 border border-slate-150 rounded-xl px-3 py-1.5 font-extrabold text-[10px] text-slate-500">
                        <span>Fit Scale: {printZoom}%</span>
                        <input
                          type="range"
                          min="50"
                          max="110"
                          step="5"
                          value={printZoom}
                          onChange={(e) => setPrintZoom(parseInt(e.target.value))}
                          className="w-16 md:w-24 h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600 focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Multi-page layout simulated cards list in column */}
                  <div className="w-full flex flex-col items-center gap-8 py-2 overflow-x-auto min-w-0" id="simulated-a4-pages-viewport">
                    {getParsedPages(content).map((pageContent, index, arr) => {
                      const pageNum = index + 1;
                      const totalPages = arr.length;
                      const isFirstPage = index === 0;

                      const curriculumIndicatorMarkup = resource.promptInputs.hasCurriculumMatch && resource.promptInputs.matchedObjective
                        ? `<div class="mt-6 pt-4 border-t border-dashed border-slate-200" style="font-size: 11px; font-family: 'Poppins', Arial, sans-serif; color: #475569; line-height: 1.5; select-none">
                            <strong>Curriculum Aligned:</strong> Aligned with ${resource.promptInputs.curriculumRegion} Standards: <strong>${resource.promptInputs.matchedObjective}</strong>
                           </div>`
                        : '';

                      const isPowerPoint = (resource.resourceType as string) === 'Powerpoints';
                      const isLandscape = isPowerPoint || printOrientation === 'landscape';
                      const pageWidthMm = isPowerPoint ? 297 : (isLandscape ? 297 : 210);
                      const pageHeightMm = isPowerPoint ? 167.06 : (isLandscape ? 210 : 297);

                      return (
                        <div
                          key={index}
                          className="relative transition-all select-none shrink-0"
                          style={{
                            width: `${pageWidthMm * (printZoom / 100)}mm`,
                            height: `${pageHeightMm * (printZoom / 100)}mm`,
                          }}
                        >
                          {/* Inner aspect scaled paper frame block */}
                          <div
                            className="absolute top-0 left-0 origin-top-left flex flex-col justify-between bg-white border border-slate-200/80 shadow-md p-8 relative rounded-xs transition-shadow"
                            style={{
                              transform: `scale(${printZoom / 100})`,
                              width: `${pageWidthMm}mm`,
                              height: `${pageHeightMm}mm`,
                              boxSizing: 'border-box',
                              filter: simulateGrayscale ? 'grayscale(1)' : 'none',
                            }}
                          >
                            {/* Decorative Top header line */}
                            <div className="absolute top-0 left-0 right-0 h-1.5 bg-indigo-600"></div>

                            {/* Standard Page Header on consecutive sheets */}
                            {!isFirstPage ? (
                              <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-5 text-[10px] text-slate-400 font-extrabold tracking-wider uppercase select-none">
                                <div className="flex items-center space-x-2">
                                  <svg className="w-4 h-4 text-indigo-500 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M22 10v6M2 10l10-5 10 5-10 5z"/>
                                    <path d="M6 12v5c0 2 2 3 6 3s6-1 6-3v-5"/>
                                  </svg>
                                  <span>{resource.resourceType} • Topic: {resource.promptInputs.topic}</span>
                                </div>
                                <span className="bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded font-extrabold text-[9px]">{resource.promptInputs.abilityLevel}</span>
                              </div>
                            ) : (
                              /* Small margin space on first sheet */
                              <div className="h-2"></div>
                            )}

                            {/* Main page content area with inline contentEditable live synchronization */}
                            <div className="flex-1 min-w-0 overflow-y-auto pr-1 select-text scrollbar-thin">
                              <div
                                contentEditable={isEditable}
                                suppressContentEditableWarning
                                className={`printable-content-editor focus:outline-none w-full h-full text-left pb-4 ${
                                  simulateGrayscale ? 'cls-bw' : (resource.colorScheme === 'blackWhite' ? 'cls-bw' : 'cls-pastel')
                                }`}
                                onBlur={(e) => handlePageEditBlur(index, e.currentTarget.innerHTML)}
                                dangerouslySetInnerHTML={{ __html: pageContent }}
                              />
                              {index === totalPages - 1 && (
                                <div dangerouslySetInnerHTML={{ __html: curriculumIndicatorMarkup }} />
                              )}
                            </div>

                            {/* Standard Page Footer */}
                            <div className="mt-5 border-t border-slate-100 pt-3 flex items-center justify-between text-[10px] text-slate-450 font-extrabold uppercase tracking-wider select-none">
                              <div className="flex items-center space-x-2 text-slate-400">
                                <svg className="w-3.5 h-3.5 text-emerald-500 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                  <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20M4 19.5A2.5 2.5 0 0 0 6.5 22H20M4 19.5V3.5A2.5 2.5 0 0 1 6.5 1M20 3.5V17M14 3v14"/>
                                </svg>
                                <span>Subject: <span className="text-slate-650 font-extrabold">{resource.promptInputs.subject}</span> • Audience: <span className="text-slate-650 font-extrabold">{resource.promptInputs.grade}</span></span>
                              </div>

                              <div className="flex items-center space-x-3 normal-case tracking-normal">
                                <span className="text-[9px] font-mono text-slate-400 italic">Created with Teach Studio AI</span>
                                <div className="flex items-center space-x-1 px-2 py-0.5 bg-slate-50 border border-slate-150 text-slate-700 font-extrabold rounded">
                                  <svg className="w-2.5 h-2.5 text-amber-500 fill-amber-500 shrink-0" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                                    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
                                  </svg>
                                  <span className="text-[9px]">Page {pageNum} of {totalPages}</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <>
                  <div className="w-full flex items-center justify-between mb-3 no-print">
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                      {isEditable ? '✍️ LIVE EDIT CONSOLE ACTIVE' : '📄 Printable sheet wrapper preview'}
                    </span>
                    <button
                      onClick={() => setIsZoomed(!isZoomed)}
                      className="p-1 px-2.5 text-[10px] font-bold text-slate-600 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg cursor-pointer"
                    >
                      {isZoomed ? 'Actual Sheet' : 'Full Width'}
                    </button>
                  </div>

                  {/* Printable container document actual sheet block */}
                  <div 
                    className={`
                      bg-white text-slate-800 shadow-md border border-slate-200 p-8 md:p-12 transition-all overflow-x-auto
                      ${isZoomed ? 'w-full max-w-full' : 'max-w-4xl w-full'}
                      ${isEditable ? 'ring-4 ring-indigo-500/35 border-indigo-500 rounded-xl' : 'rounded-xs'}
                    `}
                    style={{ minHeight: '800px' }}
                  >
                    {/* The Dynamic sheet content */}
                    <div
                      ref={documentRef}
                      id="printable-document"
                      contentEditable={isEditable}
                      suppressContentEditableWarning
                      className={`printable-content-editor focus:outline-none ${resource.colorScheme === 'blackWhite' ? 'cls-bw' : 'cls-pastel'}`}
                      dangerouslySetInnerHTML={{ __html: content }}
                    />
                  </div>
                </>
              )}
            </>
          )}

          {/* Fallback hidden DOM node maintaining DOM synchronization compatibility for exports */}
          {(resource.resourceType === 'Powerpoints' || previewMode === 'print') && (
            <div style={{ display: 'none' }}>
              <div
                ref={documentRef}
                id="printable-document"
                dangerouslySetInnerHTML={{ __html: content }}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
