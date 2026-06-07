/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

// Shared Gemini lazy initialization helper
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    throw new Error(
      "GEMINI_API_KEY is not configured. Please open the Secrets panel in Google AI Studio to configure your API key."
    );
  }
  
  if (!aiClient) {
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware for parsing JSON with large limits to support base64 uploads easily
  app.use(express.json({ limit: "25mb" }));
  app.use(express.urlencoded({ limit: "25mb", extended: true }));

  // API Route: Resource Generation via Gemini
  app.post("/api/generate-resource", async (req, res) => {
    try {
      const {
        resourceType,
        promptInputs,
        colorScheme,
        orientation,
        resourceSize,
        fileData,
        fileMimeType,
      } = req.body;

      if (!resourceType || !promptInputs) {
        return res.status(400).json({ error: "Missing resourceType or promptInputs variables." });
      }

      const ai = getGeminiClient();

      // Dynamic instructions depending on whether black & white or colored is chosen
      const colorStyleInstruction =
        colorScheme === "blackWhite"
          ? "The resource MUST be designed strictly in PRINTER-FRIENDLY, PHOTOCAMPABLE Black and White style. Use clean dark outlines (3px thick) and light slate-grey backgrounds (#f1f5f9) where shading is needed. Leave ample whitespace suitable for children to color in."
          : "The resource should be created in educational, child-friendly PASTEL COLORS. Utilize high-contrast, cheerful, and soft combinations like cream layouts (#fdfbf7), soft teal, friendly sky blue, or lemon-yellow. Avoid harsh neon colors, keeping it visually appealing but readable and professional.";

      const orientationStyleInstruction =
        orientation === "landscape"
          ? "The stylesheet layout must fit wide landscape sheets nicely (e.g. 2 columns side by side)."
          : "The layout must fit a vertical portrait page flow elegantly.";

      // Custom brand colors override if provided
      const brandColorsStyle = promptInputs.brandColors && promptInputs.brandColors.trim()
        ? `\nCRITICAL BRANDING COLORS REQUEST:
- The user has requested custom BRAND COLORS: "${promptInputs.brandColors}".
- For headings, key highlights, boundaries, background shapes, or outline cards, apply inline style overrides matching these brand colors. E.g. style="background-color: ${promptInputs.brandColors};" or style="color: ${promptInputs.brandColors}; border-color: ${promptInputs.brandColors};" as appropriate. Make sure to keep text contrast readable (dark text on light backgrounds representation).`
        : "";

      // Custom copyright footer if provided
      const copyrightStyle = promptInputs.footerCopyright && promptInputs.footerCopyright.trim()
        ? `\nCRITICAL FOOTER COPYRIGHT EXTRA:
- At the very bottom of EACH page (or inside each page block before the page-break), insert a neat, small footer line: "<p class='text-[10px] text-slate-400 font-mono italic text-right mt-4'>© ${promptInputs.footerCopyright}</p>".`
        : "";

      // Custom user inclusions
      const userIncludesPrompt = promptInputs.userIncludes && promptInputs.userIncludes.trim()
        ? `\nCRITICAL CUSTOM CONTENT INCLUSIONS:
- Under all circumstances, you MUST include the following elements/questions/tasks requested by the user: "${promptInputs.userIncludes}".`
        : "";

      // Special resource types structure instructions (Powerpoints & Flashcards)
      let specialTypeInstructions = "";
      if (resourceType === 'Powerpoints') {
        const slidesCount = promptInputs.numPages || 5;
        specialTypeInstructions = `
- Setup as a digital SLIDE-SHOW presentation spanning exactly ${slidesCount} slides.
- Each slide MUST be separated by a page-break divider element: '<div class="page-break my-6"><span class="hidden">Page Break</span></div>'.
- Slide Structure:
  * Slide 1: Cover Slide with large bold title, subject, target grade, and a beautifully styled SVG banner or decorative shape.
  * Slide 2: Interactive Agenda or Learning Objectives slide.
  * Consecutive Slides (Slides 3 to ${slidesCount - 1}): Detailed teaching content blocks with clean layouts, big readable titles, bullet points, and key terms in boxes.
  * Final Slide (Slide ${slidesCount}): Quick summary quiz or review question slide for instant classroom retrieval practice.
- Style PowerPoint slides to be spacious, horizontal-friendly, and extremely neat. All PowerPoints should contain beautiful vector illustrations to look professionally designed.
`;
      } else if (resourceType === 'Flashcards') {
        const fcSize = promptInputs.flashcardSize || "standard";
        let fcLayoutPrompt = "";
        if (fcSize === "large") {
          fcLayoutPrompt = `
- Flashcard Size option: Large Classroom (4" x 6")
- Layout: Render each card inside a generous 1-column or 2-column list structure with robust padding and a heightened minimum height (e.g., min-h-[300px]). Use extra large fonts for high back-of-the-classroom study visibility. Ensure each card is beautifully decorated with custom theme illustration SVG accents.`;
        } else if (fcSize === "mini") {
          fcLayoutPrompt = `
- Flashcard Size option: Mini Pocket (2" x 3.5")
- Layout: Arrange cards in a very compact, space-efficient 3-column grid layout (e.g., 'grid grid-cols-1 sm:grid-cols-3 gap-2'). Dimensions should look like pocket card bookmarks with shorter definitions and cute mini icons.`;
        } else {
          fcLayoutPrompt = `
- Flashcard Size option: Standard Index (3" x 5")
- Layout: Render as standard study 3x5 index cards inside an elegant 2-column responsive grid layout (e.g., 'grid grid-cols-1 sm:grid-cols-2 gap-4'). Minimal height around 220px.`;
        }

        specialTypeInstructions = `
- Setup as elegant printable classroom FLASHCARDS.
${fcLayoutPrompt}
- Each flashcard MUST have:
  * A neat dashed cut-line guide ('border-2 border-dashed border-slate-300 p-4 rounded-xl m-2 bg-slate-50/50').
  * Clear 'FRONT: Question/Vocabulary term' side highlighted with an SVG icon (star, bulb, key).
  * Clear 'BACK: Answer/Short definition' side underneath or side-by-side.
- Ensure the flashcards contain highly practical keywords, questions, patterns, or formulas related to the topic.
- Style them to look professional, engaging, and easy for students to study. All flashcards must be professionally illustrated and ready for classroom printing.
`;
      } else if (resourceType === 'Activity Book' || resourceType === 'Workbook') {
        const pagesCount = promptInputs.numPages || 4;
        specialTypeInstructions = `
- Build this as a multi-page ${resourceType} spanning exactly ${pagesCount} pages.
- Separate each page with a page-break element: '<div class="page-break my-6"><span class="hidden">Page Break</span></div>'.
- Provide a robust series of progressive activities across the pages: e.g., Page 1: Key concepts reading + simple match, Page 2: Practice exercises & charts, Page 3: Intermediate application tasks, Page 4+: Scaffolded extensions or puzzles.
`;
      }

      // Outline styled icons or boxes prompt
      const visualStyleInstruction = `
Your output is a high-end educational resource layout. Think like a professional designer with 10+ years experience publishing for Scholastic, Twinkl, or primary school workbooks:
- HIGHLY IMPORTANT REQUIREMENT: Integrate cute, professional inline SVG illustrations, themed cliparts, or visual graphics (e.g., beautifully layered outlines of books, trees, space rockets, gears, chemical flasks, smiley faces, animal silhouettes, clocks, or stars) directly matching the chosen topic. Put these illustrations inside sections, corners, headers, or cards to make each resource feel highly illustrated, engaging, and fully ready to print for real classroom utilization!
- Use sharp, thick black outlines ('border-3 border-black' or 'medium-outline') for frames and box structures.
- Frame the whole worksheet with a rounded, thick border ('border-4 border-slate-800 rounded-2xl p-6') giving it a warm 'card' finish.
- Create designated child-friendly boxes with dashed lines for inputs (e.g., 'border-2 border-dashed border-slate-400 p-4 rounded-xl').
- Use highly readable typography (Poppins or standard system fonts with clean weighting).
- Incorporate educational elements: Name and Date fields at the top, clear Learning Objective badge, key vocabulary column, section titles in a thick banner.
- Worksheets should have clear dotted space for writing, charts to complete, or matching item columns.
- Quizzes should have nicely designed A/B/C/D option circles.
- Lesson plans should use clear grid schedules, timing indicators, and highlight key teacher action items.
- At the bottom of the worksheet/quiz/assessment, ALWAYS add an answer key or teaching guide page, preceded by a page-break divider (<div class="page-break my-8 border-t-4 border-dashed border-slate-300 pt-8"><p class="text-xs font-mono text-center text-slate-400">PAGE BREAK: TEACHER REMEDIES & ANSWER KEY SECTION</p></div>).
${specialTypeInstructions}
${brandColorsStyle}
${copyrightStyle}
${userIncludesPrompt}
`;

      let curriculumContext = promptInputs.hasCurriculumMatch
        ? `Align the resource content and learning goals strictly with the following Curriculum Standard:
Region: ${promptInputs.curriculumRegion}
Curriculum: ${promptInputs.curriculumName}
Matched Objective: ${promptInputs.matchedObjective || "Determine general topic match"}`
        : "Standard educational best-practices.";

      if (promptInputs.hasCurriculumMatch && promptInputs.curriculumRegion === 'UK') {
        curriculumContext += `\nCRITICAL SPECIFICATIONS FOR THE UNITED KINGDOM NATIONAL CURRICULUM:
- You MUST write the educational worksheet using strictly British English spellings and terminology.
  * Use "colour", "recognise", "minimise", "labelled", "tonne", "litre", "centimetre", etc. No American English.
  * Use primary school terminology like "Pupils" or "Year Groups" / "Years" (e.g., Year 2, Year 3, Year 5) instead of "Students" or "Grade Level".
  * Refer to "Maths" rather than "Math".
- Carefully tailor the reading, maths puzzles, or science experiments to the exact academic expectations defined by England's Department for Education (DfE) UK National Curriculum standards for the matched Key Stage (KS1: Years 1-2, Key Stage 2: Years 3-6). Ensure content is accurate and developmentally appropriate.`;
      }

      const promptText = `
Generate a ${resourceType} resource on the topic: "${promptInputs.topic}".
Subject: ${promptInputs.subject}
Grade Level: ${promptInputs.grade}
Ability Level: ${promptInputs.abilityLevel}
Target Size: ${resourceSize} (${orientation})
Extra Instructions from User: "${promptInputs.extraInstructions || "none"}"
Additional Typed Context / Topic Notes: "${promptInputs.instructions || ""}"
Learning Goals: "${promptInputs.learningGoals || ""}"
Key Vocabulary to Include: "${promptInputs.vocabulary || ""}"
Examples / Specific Content: "${promptInputs.examples || ""}"

${colorStyleInstruction}
${orientationStyleInstruction}
${visualStyleInstruction}
${curriculumContext}

Your HTML output should NOT contain <html>, <head>, or <body> wrappers. Provide a single, well-structured, outer <div id="printable-document" class="printable-document bg-white font-sans ${
        orientation === "landscape" ? "print-landscape" : ""
      } ... text-slate-800 max-w-4xl mx-auto p-2">...</div> containing the complete layout. Ensure you write explicit inline Tailwind CSS classes and clean designs that are beautiful to print or PDF.
`;

      // Construct Multi-part message contents
      const parts: any[] = [];

      // Append base64 PDF/text attachment if present
      if (fileData && fileMimeType) {
        parts.push({
          inlineData: {
            mimeType: fileMimeType,
            data: fileData,
          },
        });
        parts.push({
          text: "Use the attached reference document as the prime source of information (facts, vocabulary, text snippets, and data structure) while building the resource below.",
        });
      }

      parts.push({ text: promptText });

      // Run generation with gemini-3.5-flash
      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: { parts },
        config: {
          systemInstruction:
            "You are a master educational curriculum advisor and graphic designer who constructs classroom-ready, high-fidelity printable learning materials like worksheets, quizzes, grids, and lesson plans. You output high-quality structure-oriented designs as modern, compact Tailwind CSS HTML cards.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: {
                type: Type.STRING,
                description: "Optimized children-friendly title of the resource.",
              },
              html: {
                type: Type.STRING,
                description:
                  "Self-contained HTML sheet markup with responsive outlines, child-friendly diagrams/charts/matching tables using pure Tailwind CSS classes.",
              },
              curriculumNote: {
                type: Type.STRING,
                description:
                  "A short, 1-sentence note for the teacher showing how this resource aligns to their selected curriculum standard (e.g., 'Aligned with NGSS 4-ESS1').",
              },
            },
            required: ["title", "html"],
          },
        },
      });

      const responseText = response.text;
      if (!responseText) {
        throw new Error("Empty response received from Gemini.");
      }

      const resultObj = JSON.parse(responseText.trim());
      res.json(resultObj);
    } catch (err: any) {
      console.error("Endpoint Generation Error: ", err);
      res.status(500).json({
        error: err.message || "An unexpected error occurred during resource generation.",
      });
    }
  });

  // API Route: Enhance User Input Field via Gemini (30+ Year Veteran Teacher Persona)
  app.post("/api/enhance-input", async (req, res) => {
    try {
      const { text, fieldName, subject, grade, topic } = req.body;
      if (!text || !text.trim()) {
        return res.status(400).json({ error: "Text to enhance is required." });
      }

      const ai = getGeminiClient();
      const prompt = `
You are an exceptionally skilled, highly knowledgeable veteran school teacher of 30+ years. Enhance, polish, and enrich the text entered under the field "${fieldName || "Guidelines"}".
Subject context: "${subject || "General"}"
Grade / Year group context: "${grade || "General"}"
Topic Context: "${topic || "General"}"

Instructions:
- Provide a professionally written, pedagogically robust, and clear version of this input.
- Retain the user's core intent and facts, but correct any spelling/grammar errors (use appropriate spelling if the grade context is UK, e.g. "colour", "organisation").
- Keep the length proportional and directly usable. If it's a list, format it with clear, professional bullet points or terms.
- Do NOT wrap your output in markdown formatting and do NOT include conversational prefaces or postfaces. Just output the enhanced text directly.

Text to enhance:
"${text}"
`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          systemInstruction: "You are a master teacher and copywriter who rewrites classroom instructions, vocabulary words, and goals to be extremely high-quality and pedagogically robust."
        }
      });

      const enhancedText = response.text || text;
      res.json({ enhancedText: enhancedText.trim() });
    } catch (err: any) {
      console.error("Enhance input error:", err);
      res.status(500).json({ error: err.message || "Failed to enhance input with AI." });
    }
  });

  // API Route: AI Suggest Entire Syllabus Context based on Topic (30+ Year Veteran Teacher Persona)
  app.post("/api/suggest-topic-context", async (req, res) => {
    try {
      const { topic, subject, grade } = req.body;
      if (!topic || !topic.trim()) {
        return res.status(400).json({ error: "Core topic is required to generate suggestions." });
      }

      const ai = getGeminiClient();
      const prompt = `
Draft high-quality, professional syllabus suggestions for a classroom resource on the topic: "${topic}".
Subject context: "${subject}"
Grade / Year group context: "${grade}"

Ensure your suggestions are highly practical, pedagogically sound, and follow the style of an expert teacher with over 30 years of teaching experience. Show extreme care with grade/age appropriateness.
`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          systemInstruction: "You are a highly knowledgeable teacher of 30+ years in the specified subject area. You output structured recommendations in a JSON format suitable for drafting school worksheets, lesson plans, or assessments.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              instructions: {
                type: Type.STRING,
                description: "Detailed age-appropriate guidelines, background information, or explanatory context text for the pupils."
              },
              learningGoals: {
                type: Type.STRING,
                description: "Clear, measurable learning goals or objectives for this topic."
              },
              vocabulary: {
                type: Type.STRING,
                description: "Comma-separated list of age-appropriate key vocabulary terms with short student definitions if helpful."
              },
              examples: {
                type: Type.STRING,
                description: "Real-world examples, mathematical formulas, memory tricks, or mini challenges representing the topic."
              },
              extraInstructions: {
                type: Type.STRING,
                description: "Fun, creative, or visual formatting layouts or ideas for exercises (e.g. 'Dashed box for drawing a diagram', 'Fill-in-the-blanks matching chart')."
              }
            },
            required: ["instructions", "learningGoals", "vocabulary", "examples", "extraInstructions"]
          }
        }
      });

      const responseText = response.text;
      if (!responseText) {
        throw new Error("No suggestion text returned from Gemini API.");
      }

      const suggestions = JSON.parse(responseText.trim());
      res.json(suggestions);
    } catch (err: any) {
      console.error("Suggest topic context error:", err);
      res.status(500).json({ error: err.message || "Failed to generate AI suggestions." });
    }
  });

  // API Route: AI Generate Curriculum Objectives based on topic/subject/grade
  app.post("/api/suggest-objectives", async (req, res) => {
    try {
      const { topic, subject, grade, curriculumRegion } = req.body;
      if (!topic || !topic.trim()) {
        return res.status(400).json({ error: "Core topic is required to generate objectives." });
      }

      const ai = getGeminiClient();
      const prompt = `
Generate 4-5 highly specific, clear, curriculum-ready, and age-appropriate learning objective standards for a student classroom resource.
Topic: "${topic}"
Subject context: "${subject || "General"}"
Grade context: "${grade || "General"}"
Region context: "${curriculumRegion || "USA"}"

Instructions:
- If the topic is outside normal standard subjects, generate custom, high-quality, practical learning standard-coded objectives.
- If the topic is a standard curriculum subject, align them closely with the expected standard bodies.
- Return a simple list of objectives. Wrap them in a clean JSON object format.
`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          systemInstruction: "You are a master of educational curriculum design. Write precise, professional classroom objectives or learning standards.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              objectives: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "Array of generated student performance standard objectives related to the topic."
              }
            },
            required: ["objectives"]
          }
        }
      });

      const responseText = response.text;
      if (!responseText) {
        throw new Error("No response text from Gemini.");
      }

      const parsed = JSON.parse(responseText.trim());
      res.json(parsed);
    } catch (err: any) {
      console.error("Suggest objectives error:", err);
      res.status(500).json({ error: err.message || "Failed to generate objectives." });
    }
  });

  // Serve static assets or mount Vite dev middleware
  if (process.env.NODE_ENV !== "production") {
    console.log("Starting in development mode with Vite hot-reload middleware...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Starting in production mode, serving built files...");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Teach Studio AI backend online at http://localhost:${PORT}`);
  });
}

startServer();
