/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import { 
  FilePlus, 
  HelpCircle, 
  Upload, 
  Check, 
  Sparkles, 
  BookOpen, 
  ChevronRight, 
  ChevronLeft, 
  FileCheck, 
  Minimize2, 
  FileText,
  Trash2,
  BookmarkCheck,
  Loader2
} from 'lucide-react';
import { ResourceType, Orientation, ColorScheme, PromptInputs, EducationalResource, UploadedFile } from '../types';
import { auth, StorageService } from '../firebase';

interface CreateResourceProps {
  initialType?: ResourceType;
  userEmail: string | null;
  onGenerationComplete: (resource: EducationalResource) => void;
}

const COMMON_GRADES = [
  'Pre-Kindergarten', 'Kindergarten', 'Grade 1 / Year 2', 'Grade 2 / Year 3',
  'Grade 3 / Year 4', 'Grade 4 / Year 5', 'Grade 5 / Year 6', 'Grade 6 / Year 7',
  'Grade 7 / Year 8', 'Grade 8 / Year 9', 'High School (Grades 9-12)'
];

const SUBJECTS = [
  'Mathematics', 'English Language Arts (ELA)', 'Science & Technology', 
  'History & Social Studies', 'Geography', 'Languages & Literacy', 
  'Arts & Design', 'Special Educational Needs (SEN)'
];

const UK_NATIONAL_CURRICULUM: Record<string, Record<string, string[]>> = {
  'Mathematics': {
    'KS1 (Years 1-2)': [
      'Number & Place Value: Count to and across 100, forwards and backwards, beginning with 0 or 1, or from any given number.',
      'Number & Place Value: Count, read and write numbers to 100 in numerals; count in multiples of twos, fives and tens.',
      'Addition & Subtraction: Read, write and interpret mathematical statements involving addition (+), subtraction (–) and equals (=) signs.',
      'Addition & Subtraction: Represent and use number bonds and related subtraction facts within 20.',
      'Multiplication & Division: Recall and use multiplication and division facts for the 2, 5 and 10 multiplication tables, including recognising odd and even numbers.',
      'Fractions: Recognise, find and name a half as one of two equal parts of an object, shape or quantity.',
      'Measurement: Choose and use appropriate standard units to estimate and measure length/height (m/cm), mass (kg/g), temperature (°C), capacity (litres/ml).',
      'Geometry: Identify and describe the properties of 2-D shapes, including the number of sides and line symmetry in a vertical line.',
      'Geometry: Identify and describe the properties of 3-D shapes, including the number of edges, vertices and faces.',
    ],
    'LKS2 (Years 3-4)': [
      'Number & Place Value: Count from 0 in multiples of 4, 8, 50 and 100; find 10 or 100 more or less than a given number.',
      'Addition & Subtraction: Add and subtract numbers mentally, including a three-digit number and ones, tens or hundreds.',
      'Addition & Subtraction: Add and subtract numbers with up to three digits, using formal written methods of columnar addition and subtraction.',
      'Multiplication & Division: Recall multiplication and division facts for multiplication tables up to 12 × 12.',
      'Fractions: Count up and down in tenths; recognise that tenths arise from dividing an object into 10 equal parts.',
      'Measurement: Choose and use appropriate standard units to estimate and measure length/height (m/cm); mass (kg/g); volume/capacity (l/ml).',
      'Geometry: Draw 2-D shapes and make 3-D shapes using modelling materials; recognise angles as a property of shape.',
      'Statistics: Interpret and present data using bar charts, pictograms and tables.',
    ],
    'UKS2 (Years 5-6)': [
      'Number & Place Value: Read, write, order and compare numbers to at least 1,000,000 and determine the value of each digit.',
      'Addition & Subtraction: Add and subtract whole numbers with more than 4 digits, including using formal written methods (columnar addition and subtraction).',
      'Multiplication & Division: Identify multiples and factors, including finding all factor pairs of a number, and common factors of two numbers.',
      'Multiplication & Division: Generate prime numbers, prime factors and composite numbers.',
      'Multiplication & Division: Multiply multi-digit numbers up to 4 digits by a two-digit whole number using the formal written method of long multiplication.',
      'Fractions: Add and subtract fractions with different denominators and mixed numbers, using the concept of equivalent fractions.',
      'Ratio & Proportion: Solve problems involving the relative sizes of two quantities where missing values can be found using integer multiplication and division facts.',
      'Algebra: Use simple formulae; generate and describe linear number sequences; express missing number problems algebraically.',
      'Measurement: Calculate and compare the area of rectangles (including squares), and estimate volume and capacity.',
    ]
  },
  'English': {
    'KS1 (Years 1-2)': [
      'Reading: Apply phonic knowledge and skills as the route to decode words until automatic decoding has become embedded.',
      'Reading & Comprehension: Retelling of a wider range of stories, fairy stories and traditional tales.',
      'Reading & Comprehension: Learn to appreciate rhymes and poems, and to recite some by heart.',
      'Writing Transcription: Spell words containing each of the 40+ phonemes; spell common exception words; spell days of the week.',
      'Writing Composition: Write sentences by saying out loud what they are going to write about, composing orally.',
      'Vocabulary & Grammar: Leaving spaces between words, punctuation (. , ? !) to demarcate sentences.',
      'Vocabulary & Grammar: Use subordination (using when, if, that, or because) and co-ordination (using or, and, or but).',
    ],
    'LKS2 (Years 3-4)': [
      'Reading: Apply growing knowledge of root words, prefixes and suffixes (etymology and morphology) to read aloud and understand meaning.',
      'Reading & Comprehension: Draw inferences such as inferring characters’ feelings, thoughts and motives from their actions.',
      'Writing Transcription: Use further prefixes and suffixes; spell further homophones; spell words that are often misspelt.',
      'Writing Composition: Plan writing by discussing writing similar to that which they are planning to write to learn from structure.',
      'Vocabulary & Grammar: Extend sentences with more than one clause by using a wider range of conjunctions (when, if, because, although).',
      'Vocabulary & Grammar: Use fronted adverbials (e.g. Later that day, ...) with commas.',
    ],
    'UKS2 (Years 5-6)': [
      'Reading & Comprehension: Maintain positive attitudes to reading by reading and discussing an increasingly wide range of fiction, poetry, plays, non-fiction.',
      'Reading & Comprehension: Summarising the main ideas drawn from more than one paragraph, identifying key details.',
      'Writing Transcription: Use further prefixes and suffixes and understand guidelines for adding them.',
      'Writing Composition: Précising longer passages; using a wide range of devices to build cohesion within and across paragraphs.',
      'Vocabulary & Grammar: Recognise vocabulary and structures appropriate for formal speech and writing, including subjunctive forms.',
      'Vocabulary & Grammar: Use of passive verbs to affect the presentation of information in a sentence.',
    ]
  },
  'Science': {
    'KS1 (Years 1-2)': [
      'Plants: Identify and name a variety of common wild and garden plants, including deciduous and evergreen trees.',
      'Plants & Growth: Observe and describe how seeds and bulbs grow into mature plants; find out requirements for survival.',
      'Animals: Identify and name a variety of common animals including fish, amphibians, reptiles, birds and mammals.',
      'Animals: Describe and compare the structure of a variety of common animals, including humans.',
      'Materials: Identify and name everyday materials (wood, plastic, glass, metal, water, rock); describe simple physical properties.',
      'Seasonal Changes: Observe changes across the four seasons; observe and describe weather.',
      'Habitats: Identify that most living things live in habitats to which they are suited; construct simple food chains.',
    ],
    'LKS2 (Years 3-4)': [
      'Plants: Identify and describe the functions of different parts of flowering plants (roots, stem/trunk, leaves and flowers).',
      'Animals & Humans: Identify that animals, including humans, need the right types and amount of nutrition (skeleton and muscles).',
      'Rocks & Fossils: Compare and group together different kinds of rocks; describe how fossils are formed.',
      'Light & Shadows: Recognise they need light in order to see things; notice that light is reflected from surfaces.',
      'Forces & Magnets: Compare how things move on different surfaces; observe how magnets attract or repel.',
      'States of Matter: Compare and group materials together (solids, liquids, gases); change state with heating or cooling.',
      'Sound: Identify how sounds are made, associating some of them with something vibrating.',
      'Electricity: Construct a simple series electrical circuit, identifying basic parts (cells, wires, bulbs, switches, buzzers).',
    ],
    'UKS2 (Years 5-6)': [
      'Living Things: Describe differences in the life cycles of a mammal, an amphibian, an insect and a bird.',
      'Animals & Humans: Describe the changes as humans develop to old age.',
      'Properties of Materials: Compare and group everyday materials on hardness, solubility, transparency, conductivity (electrical/thermal).',
      'Earth & Space: Describe the movement of the Earth and other planets relative to the Sun in the solar system.',
      'Forces: Explain that gravity falls toward the Earth; identify air resistance, water resistance and friction.',
      'Classification: Describe how living things are classified into broad groups (micro-organisms, plants, animals) on observable features.',
      'Evolution & Inheritance: Recognise that living things have changed over time (fossils); offspring vary and are not identical.',
    ]
  }
};

const getSubjectForUKCurriculum = (subjectStr: string): string => {
  if (subjectStr.includes('Mathematics')) return 'Mathematics';
  if (subjectStr.includes('English')) return 'English';
  if (subjectStr.includes('Science')) return 'Science';
  return '';
};

const getGradeBandForUKCurriculum = (gradeStr: string): string => {
  if (gradeStr.includes('Year 2') || gradeStr.includes('Pre-Kindergarten') || gradeStr.includes('Kindergarten') || gradeStr.includes('Grade 1')) {
    return 'KS1 (Years 1-2)';
  }
  if (gradeStr.includes('Year 3') || gradeStr.includes('Year 4') || gradeStr.includes('Grade 2') || gradeStr.includes('Grade 3')) {
    return 'LKS2 (Years 3-4)';
  }
  return 'UKS2 (Years 5-6)';
};

const CURRICULUM_OBJECTIVES: Record<string, string[]> = {
  'UK-National': [
    'Maths Year 3: Add and subtract numbers mentally, including three-digit numbers.',
    'Maths Year 4: Recall multiplication and division facts for multiplication tables up to 12 × 12.',
    'English Year 2: Read accurately by blending, and build fluent comprehension of non-fiction.',
    'Science Year 5: Describe the movement of the Earth and other planets relative to the Sun.',
    'Geography Year 4: Select and describe physical geography patterns including volcanoes and earthquakes.'
  ],
  'US-CommonCoreMath': [
    'CCSS.MATH.CONTENT.3.NF.A.1: Understand a fraction 1/b as the quantity formed by 1 part when a whole is partitioned.',
    'CCSS.MATH.CONTENT.4.NBT.B.4: Fluently add and subtract multi-digit whole numbers using the standard algorithm.',
    'CCSS.MATH.CONTENT.5.G.A.1: Use a pair of perpendicular number lines, called axes, to define a coordinate system.'
  ],
  'US-CommonCoreELA': [
    'CCSS.ELA-LITERACY.RI.3.1: Ask and answer questions to demonstrate understanding of a text, referring to the text.',
    'CCSS.ELA-LITERACY.RL.4.3: Describe in depth a character, setting, or event in a story, drawing on specific details.',
    'CCSS.ELA-LITERACY.W.5.2: Write informative/explanatory texts to examine a topic and convey ideas and information.'
  ],
  'US-NGSS': [
    'NGSS 5-PS1-1: Develop a model to describe that matter is made of particles too small to be seen.',
    'NGSS MS-ESS2-1: Develop a model to describe the cycling of Earth’s materials and the flow of energy.',
    'NGSS 4-ESS1-1: Identify evidence from patterns in rock formations and fossils in rock layers to support explanation.'
  ]
};

export default function CreateResource({ 
  initialType = 'Lesson Plan', 
  userEmail, 
  onGenerationComplete 
}: CreateResourceProps) {
  const [resourceType, setResourceType] = useState<ResourceType>(initialType);
  const [orientation, setOrientation] = useState<Orientation>('portrait');
  const [colorScheme, setColorScheme] = useState<ColorScheme>('blackWhite');
  const [resourceSize, setResourceSize] = useState('Letter (Standard)');

  // Context Core Options
  const [topic, setTopic] = useState('');
  const [subject, setSubject] = useState(SUBJECTS[0]);
  const [isCustomSubject, setIsCustomSubject] = useState(false);
  const [customSubjectText, setCustomSubjectText] = useState('');
  const [grade, setGrade] = useState(COMMON_GRADES[4]); 
  const [abilityLevel, setAbilityLevel] = useState('Medium / Mixed Ability');
  const [lessonLength, setLessonLength] = useState('45 Minutes');
  
  // Custom specifications details
  const [instructions, setInstructions] = useState('');
  const [learningGoals, setLearningGoals] = useState('');
  const [vocabulary, setVocabulary] = useState('');
  const [examples, setExamples] = useState('');
  const [extraInstructions, setExtraInstructions] = useState('');

  // Custom new optional inputs
  const [numPages, setNumPages] = useState<number>(4);
  const [flashcardSize, setFlashcardSize] = useState<string>('standard');
  const [userIncludes, setUserIncludes] = useState('');
  const [brandColors, setBrandColors] = useState('');
  const [footerCopyright, setFooterCopyright] = useState('');

  // Curriculum Match custom objectives generator states
  const [isGeneratingObjectives, setIsGeneratingObjectives] = useState(false);
  const [generatedObjectives, setGeneratedObjectives] = useState<string[]>([]);

  // AI-Assisted Interactive States
  const [isEnhancingField, setIsEnhancingField] = useState<Record<string, boolean>>({});
  const [isSuggestingTopic, setIsSuggestingTopic] = useState(false);

  const handleEnhanceField = async (fieldName: string, currentValue: string, setter: (val: string) => void) => {
    if (!currentValue || !currentValue.trim()) {
      alert(`Please enter some text in the "${fieldName}" field first, then click Enhance.`);
      return;
    }

    setIsEnhancingField(prev => ({ ...prev, [fieldName]: true }));
    try {
      const response = await fetch('/api/enhance-input', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: currentValue,
          fieldName,
          subject,
          grade,
          topic
        })
      });

      if (!response.ok) {
        throw new Error("Failed to enhance text.");
      }

      const data = await response.json();
      if (data.enhancedText) {
        setter(data.enhancedText);
      }
    } catch (err: any) {
      console.error(err);
      alert("AI enhancement failed. Please try again.");
    } finally {
      setIsEnhancingField(prev => ({ ...prev, [fieldName]: false }));
    }
  };

  const handleSuggestSyllabus = async () => {
    if (!topic || !topic.trim()) {
      alert("Please enter a Topic name first. The AI suggestions will align specifically with this topic.");
      return;
    }

    setIsSuggestingTopic(true);
    try {
      const response = await fetch('/api/suggest-topic-context', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic,
          subject,
          grade
        })
      });

      if (!response.ok) {
        throw new Error("Failed to load suggestions.");
      }

      const data = await response.json();
      if (data.instructions) setInstructions(data.instructions);
      if (data.learningGoals) setLearningGoals(data.learningGoals);
      if (data.vocabulary) setVocabulary(data.vocabulary);
      if (data.examples) setExamples(data.examples);
      if (data.extraInstructions) setExtraInstructions(data.extraInstructions);
    } catch (err: any) {
      console.error(err);
      alert("Could not load AI veteran teacher suggestions. Please try again.");
    } finally {
      setIsSuggestingTopic(false);
    }
  };

  // Supplement Material Attachment
  const [attachedFile, setAttachedFile] = useState<{ name: string; size: number; base64: string; type: string } | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Curriculum Match State
  const [hasCurriculumMatch, setHasCurriculumMatch] = useState(false);
  const [curriculumRegion, setCurriculumRegion] = useState<'UK' | 'USA' | ''>('USA');
  const [selectedCurriculumKey, setSelectedCurriculumKey] = useState('US-CommonCoreMath');
  const [customObjective, setCustomObjective] = useState('');
  
  const ukSubject = getSubjectForUKCurriculum(subject);
  const ukGradeBand = getGradeBandForUKCurriculum(grade);
  const isUKMatchesActive = selectedCurriculumKey === 'UK-National' && !!ukSubject;
  
  const objectivesToRender = isUKMatchesActive
    ? (UK_NATIONAL_CURRICULUM[ukSubject]?.[ukGradeBand] || CURRICULUM_OBJECTIVES['UK-National'])
    : (CURRICULUM_OBJECTIVES[selectedCurriculumKey] || []);
  
  // Secure user vault files list
  const [userVaultFiles, setUserVaultFiles] = useState<UploadedFile[]>([]);

  // Load user files from Vault
  React.useEffect(() => {
    async function loadVault() {
      const uid = auth.currentUser?.uid;
      if (uid) {
        try {
          const fetched = await StorageService.getFiles(uid);
          setUserVaultFiles(fetched);
        } catch (e) {
          console.warn("Could not fetch user vault files inside resource generator:", e);
        }
      }
    }
    loadVault();
  }, []);
  
  // Loading & Error states
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [isGenerating, setIsGenerating] = useState(false);
  const [loadingPhrase, setLoadingPhrase] = useState('Creating your resource...');
  const [creationError, setCreationError] = useState<string | null>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const processFile = (file: File) => {
    if (file.size > 5 * 1024 * 1024) {
      alert("File size limit is 5MB.");
      return;
    }

    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const base64Str = reader.result as string;
      const cleanBase64 = base64Str.split(',')[1] || '';
      
      setAttachedFile({
        name: file.name,
        size: Math.round(file.size / 1024),
        base64: cleanBase64,
        type: file.type
      });
    };
    reader.onerror = () => {
      alert("Failed to read the file.");
    };
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const removeAttachment = () => {
    setAttachedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const validateAllInputs = (): boolean => {
    if (!topic.trim()) {
      setCreationError("Please enter the resource topic name.");
      return false;
    }
    return true;
  };

  const handleGenerateClick = async () => {
    if (!validateAllInputs()) return;

    setIsGenerating(true);
    setCreationError(null);

    const phrases = [
      "Analyzing layout standards...",
      "Structuring educational exercises...",
      "Embedding vocabulary notes...",
      "Applying clean spacing grids...",
      "Preparing comprehensive solutions...",
      "Teach Studio is compiling your final customized asset..."
    ];
    let wordIdx = 0;
    const interval = setInterval(() => {
      setLoadingPhrase(phrases[wordIdx % phrases.length]);
      wordIdx++;
    }, 4500);

    const inputs: PromptInputs = {
      subject,
      grade,
      topic,
      abilityLevel,
      lessonLength: resourceType === 'Lesson Plan' ? lessonLength : undefined,
      numPages: (resourceType === 'Activity Book' || resourceType === 'Workbook' || resourceType === 'Powerpoints') ? numPages : undefined,
      flashcardSize: resourceType === 'Flashcards' ? flashcardSize : undefined,
      userIncludes: userIncludes.trim() || undefined,
      brandColors: brandColors.trim() || undefined,
      footerCopyright: footerCopyright.trim() || undefined,
      instructions,
      learningGoals,
      vocabulary,
      examples,
      extraInstructions,
      hasCurriculumMatch,
      curriculumRegion: hasCurriculumMatch ? curriculumRegion : '',
      curriculumName: hasCurriculumMatch ? selectedCurriculumKey : undefined,
      matchedObjective: hasCurriculumMatch ? customObjective : undefined
    };

    try {
      let resolvedBase64 = attachedFile?.base64 || null;
      if (attachedFile && attachedFile.base64 === "STORAGE_URL") {
        setLoadingPhrase("Securing reference document context from cloud storage...");
        const matchedVaultFile = userVaultFiles.find(f => f.name === attachedFile.name && f.size === attachedFile.size);
        if (matchedVaultFile) {
          try {
            resolvedBase64 = await StorageService.getFileContentAsBase64(matchedVaultFile);
          } catch (fileErr) {
            console.error("Failed to fetch attached file content:", fileErr);
          }
        }
      }

      const payload = {
        resourceType,
        promptInputs: inputs,
        colorScheme,
        orientation,
        resourceSize,
        fileData: resolvedBase64,
        fileMimeType: attachedFile?.type || null
      };

      const response = await fetch('/api/generate-resource', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to generate resources. Plese check your configuration.");
      }

      const generatedData = await response.json();
      
      const newResource: EducationalResource = {
        id: 'resource_' + Math.random().toString(36).substring(2, 11),
        userId: 'temp_user_id', 
        title: generatedData.title || `${resourceType} on ${topic}`,
        resourceType,
        orientation,
        resourceSize,
        colorScheme,
        content: generatedData.html,
        promptInputs: inputs,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      onGenerationComplete(newResource);
    } catch (err: any) {
      console.error(err);
      setCreationError(err.message || 'We could not create your resource. Please confirm your API Key (Secrets) and try again.');
    } finally {
      clearInterval(interval);
      setIsGenerating(false);
    }
  };

  const selectObjective = (obj: string) => {
    setCustomObjective(obj);
  };

  const handleGenerateObjectives = async () => {
    if (!topic || !topic.trim()) {
      alert("Please specify a topic name first.");
      return;
    }

    setIsGeneratingObjectives(true);
    try {
      const response = await fetch('/api/suggest-objectives', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic,
          subject,
          grade,
          curriculumRegion
        })
      });

      if (!response.ok) {
        throw new Error("Failed to map matching standards.");
      }

      const data = await response.json();
      if (data.objectives && data.objectives.length > 0) {
        setGeneratedObjectives(data.objectives);
        setCustomObjective(data.objectives[0]);
      }
    } catch (err: any) {
      console.error(err);
      alert("We could not match any specific standard recommendations: " + err.message);
    } finally {
      setIsGeneratingObjectives(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-8" id="create-resource-workspace">
      {/* Loading Overlay */}
      {isGenerating && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center animate-fade-in">
          <div className="bg-white p-8 rounded-2xl shadow-xl max-w-sm w-full border border-slate-100 flex flex-col items-center animate-scale-up">
            <div className="w-12 h-12 rounded-full bg-slate-50 flex items-center justify-center text-slate-900 mb-6 animate-spin border border-slate-250">
              <Sparkles className="w-6 h-6 animate-pulse" />
            </div>
            <h4 className="text-base font-semibold text-slate-900 tracking-tight">Creating your resource...</h4>
            <div className="w-full bg-slate-100 h-1 rounded-full overflow-hidden mt-4">
              <div className="bg-slate-900 h-full rounded-full animate-pulse" style={{ width: '70%' }}></div>
            </div>
            <p className="text-xs text-slate-500 mt-4 leading-relaxed font-normal">
              {loadingPhrase}
            </p>
          </div>
        </div>
      )}

      {/* Modern Minimal Header */}
      <div className="mb-8 pb-6 border-b border-slate-200">
        <h2 className="text-2.5xl font-semibold text-slate-900 tracking-tight">
          Create New Resource
        </h2>
        <p className="text-slate-500 text-sm mt-1 max-w-xl">
          Enter your parameters below. Our AI assistant will build the full resource, tailored worksheets, activities, and answer keys in seconds.
        </p>
      </div>

      {creationError && (
        <div className="bg-rose-50 border border-rose-100 rounded-xl p-4 text-xs text-rose-800 font-medium mb-6 flex items-start space-x-3">
          <span className="bg-rose-100 text-rose-900 px-2 py-0.5 rounded text-[9px] uppercase font-bold tracking-wider mt-0.5 shrink-0 font-sans">Wait</span>
          <p className="flex-1 leading-relaxed">{creationError}</p>
        </div>
      )}

      {/* 4-Step Stepper Header */}
      <div className="mb-8 select-none">
        {/* Progress track */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex-1 mr-4">
            <div className="h-1.5 w-full bg-amber-100/30 rounded-full overflow-hidden">
              <div 
                className="h-full bg-amber-500 transition-all duration-300 ease-out" 
                style={{ width: `${(currentStep / 4) * 100}%` }}
              />
            </div>
          </div>
          <span className="text-xs font-bold text-amber-600 font-sans tracking-tight shrink-0 bg-amber-50 border border-amber-100/60 px-2.5 py-1 rounded-lg">
            Step {currentStep} of 4
          </span>
        </div>

        {/* Stepper elements */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { step: 1, title: 'Format & Style', desc: 'Resource & paper layouts' },
            { step: 2, title: 'Learners Desk', desc: 'Subject & grade profiles' },
            { step: 3, title: 'Topic & Goals', desc: 'Core subject details' },
            { step: 4, title: 'Curriculum Standards', desc: 'School alignments & craft' },
          ].map((item) => {
            const isPast = item.step < currentStep;
            const isCurrent = item.step === currentStep;
            return (
              <button
                key={item.step}
                type="button"
                onClick={() => {
                  if (item.step < currentStep) {
                    setCurrentStep(item.step);
                  } else if (item.step > currentStep) {
                    if (item.step === 4 && !topic.trim()) {
                      alert("Please specify a Topic in Step 3 before proceeding to Step 4.");
                      return;
                    }
                    setCurrentStep(item.step);
                  }
                }}
                className={`flex items-start text-left p-2.5 rounded-xl border transition-all ${
                  isCurrent 
                    ? 'border-amber-400 bg-amber-50/50 shadow-xs ring-1 ring-amber-400' 
                    : isPast 
                      ? 'border-amber-100 bg-amber-50/10 text-slate-700' 
                      : 'border-slate-100 bg-[#FAF8F5]/30 text-slate-400'
                }`}
              >
                <div className="mr-2 shrink-0">
                  <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                    isCurrent 
                      ? 'bg-amber-600 text-white' 
                      : isPast 
                        ? 'bg-amber-100 text-amber-700' 
                        : 'bg-slate-100 text-slate-400'
                  }`}>
                    {isPast ? '✓' : item.step}
                  </span>
                </div>
                <div className="min-w-0 pr-1 select-none">
                  <p className={`text-[11.5px] font-bold truncate leading-none ${isCurrent ? 'text-amber-900' : isPast ? 'text-slate-800' : 'text-slate-500'}`}>
                    {item.title}
                  </p>
                  <span className="text-[9.5px] font-normal text-slate-450 truncate block mt-1 leading-none">
                    {item.desc}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Unified Minimal Workspace Form */}
      <div className="space-y-8">
        
        {/* SECTION 1: Format Style */}
        {currentStep === 1 && (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6">
          <div className="pb-3 border-b border-slate-100">
            <h3 className="text-sm font-semibold text-slate-900">1. Format & Layout</h3>
            <p className="text-[11px] text-slate-400 mt-0.5">Select your primary format, orientation, and printer style sheets.</p>
          </div>

          {/* Resource Type options */}
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Resource Type</label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {[
                { value: 'Lesson Plan', label: 'Lesson Plan' },
                { value: 'Worksheet', label: 'Worksheet' },
                { value: 'Activity Sheet', label: 'Activity Sheet' },
                { value: 'Quiz', label: 'Quiz' },
                { value: 'Assessment', label: 'Assessment' },
                { value: 'Activity Book', label: 'Activity Book' },
                { value: 'Workbook', label: 'Workbook' },
                { value: 'Powerpoints', label: 'PowerPoints (Slides)' },
                { value: 'Flashcards', label: 'Flashcards' }
              ].map((t) => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => {
                    const value = t.value as ResourceType;
                    setResourceType(value);
                    if (value === 'Powerpoints') {
                      setNumPages(6);
                      setOrientation('landscape');
                    } else if (value === 'Activity Book' || value === 'Workbook') {
                      setNumPages(4);
                      setOrientation('portrait');
                    } else {
                      setOrientation('portrait');
                    }
                  }}
                  className={`
                    p-3.5 rounded-xl border text-left cursor-pointer transition-all duration-150
                    ${resourceType === t.value 
                      ? 'border-slate-900 bg-slate-900 text-white font-semibold shadow-xs' 
                      : 'border-slate-200 hover:border-slate-300 bg-white text-slate-705'
                    }
                  `}
                >
                  <span className="text-xs font-semibold block">{t.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Sizing, Orientation, & Colors */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Orientation</label>
              <div className="flex space-x-2">
                {[
                  { value: 'portrait', label: 'Portrait' },
                  { value: 'landscape', label: 'Landscape' }
                ].map((o) => (
                  <button
                    key={o.value}
                    type="button"
                    onClick={() => setOrientation(o.value as Orientation)}
                    className={`
                      flex-1 py-2 px-3 rounded-lg border text-xs font-semibold cursor-pointer text-center transition-all
                      ${orientation === o.value 
                        ? 'border-slate-900 bg-slate-900 text-white' 
                        : 'border-slate-200 hover:bg-slate-50 text-slate-600 bg-white'
                      }
                    `}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Color Scheme</label>
              <div className="flex space-x-2">
                {[
                  { value: 'blackWhite', label: 'Printer B&W' },
                  { value: 'colored', label: 'Pastel Colors' }
                ].map((c) => (
                  <button
                    key={c.value}
                    type="button"
                    onClick={() => setColorScheme(c.value as ColorScheme)}
                    className={`
                      flex-1 py-2 px-3 rounded-lg border text-xs font-semibold cursor-pointer text-center transition-all
                      ${colorScheme === c.value 
                        ? 'border-slate-900 bg-slate-900 text-white' 
                        : 'border-slate-200 hover:bg-slate-50 text-slate-600 bg-white'
                      }
                    `}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Paper Size</label>
              <select
                value={resourceSize}
                onChange={(e) => setResourceSize(e.target.value)}
                className="w-full h-10 bg-white border border-slate-200 rounded-lg px-3 text-xs font-medium text-slate-700 outline-none cursor-pointer"
              >
                <option>Letter (Standard)</option>
                <option>A4 Paper (UK/EU)</option>
                <option>Legal size</option>
                <option>A3 Wide Sheet</option>
              </select>
            </div>
          </div>

          {/* Page limits info */}
          {(resourceType === 'Activity Book' || resourceType === 'Workbook' || resourceType === 'Powerpoints') && (
            <div className="bg-slate-50 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border border-slate-100">
              <div>
                <h4 className="text-xs font-semibold text-slate-800">
                  {resourceType === 'Powerpoints' ? 'Number of Slides' : 'Number of Pages'} Required
                </h4>
                <p className="text-[11px] text-slate-400">Specify exactly how many elements/pages to bundle.</p>
              </div>
              <div className="flex items-center space-x-2">
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={numPages}
                  onChange={(e) => setNumPages(Math.max(1, parseInt(e.target.value) || 1))}
                  className="w-16 h-10 bg-white border border-slate-200 rounded-lg px-2 text-center text-xs font-bold text-slate-800 outline-none"
                />
                <span className="text-xs text-slate-500 font-medium font-sans">
                  {resourceType === 'Powerpoints' ? 'slides' : 'pages'}
                </span>
              </div>
            </div>
          )}

          {resourceType === 'Flashcards' && (
            <div className="bg-slate-50 rounded-xl p-4 space-y-3 border border-slate-100">
               <div>
                <h4 className="text-xs font-semibold text-slate-800">Flashcard Sizing</h4>
                <p className="text-[11px] text-slate-400">Choose physical cardboard layouts for printing.</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {[
                  { value: 'standard', label: 'Standard Index (3" x 5")' },
                  { value: 'large', label: 'Large Block (4" x 6")' },
                  { value: 'mini', label: 'Pocket Card (2" x 3.5")' }
                ].map((sz) => (
                  <button
                    key={sz.value}
                    type="button"
                    onClick={() => setFlashcardSize(sz.value)}
                    className={`p-2 rounded-lg text-left border text-xs font-medium cursor-pointer transition-all
                      ${flashcardSize === sz.value
                        ? 'border-slate-900 bg-slate-900 text-white font-bold'
                        : 'border-slate-200 bg-white hover:border-slate-300 text-slate-600'
                      }
                    `}
                  >
                    <span>{sz.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
        )}

        {/* SECTION 2: Target Audience */}
        {currentStep === 2 && (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
          <div className="pb-3 border-b border-slate-100">
            <h3 className="text-sm font-semibold text-slate-900 font-sans">2. Subject & Learners</h3>
            <p className="text-[11px] text-slate-400 mt-0.5">Define your subject subject guidelines and difficulty level.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Subject Selection */}
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Subject</label>
              <div className="space-y-1.5">
                <select
                  value={isCustomSubject ? 'custom-subject' : subject}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === 'custom-subject') {
                      setIsCustomSubject(true);
                      setSubject(customSubjectText || 'Custom Subject');
                    } else {
                      setIsCustomSubject(false);
                      setSubject(val);
                    }
                  }}
                  className="w-full h-10 bg-white border border-slate-200 rounded-lg px-2 text-xs font-medium text-slate-700 outline-none cursor-pointer"
                >
                  {SUBJECTS.map((sub) => (
                    <option key={sub} value={sub}>{sub}</option>
                  ))}
                  <option value="custom-subject">Other / Custom subject...</option>
                </select>

                {isCustomSubject && (
                  <input
                    type="text"
                    value={customSubjectText}
                    onChange={(e) => {
                      setCustomSubjectText(e.target.value);
                      setSubject(e.target.value || 'Custom Subject');
                    }}
                    placeholder="Enter custom subject..."
                    className="w-full h-10 bg-white border border-slate-200 rounded-lg px-3 text-xs font-semibold text-slate-800 outline-none"
                  />
                )}
              </div>
            </div>

            {/* Student Grade/Year */}
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Student Grade Heights</label>
              <select
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
                className="w-full h-10 bg-white border border-slate-200 rounded-lg px-2 text-xs font-medium text-slate-700 outline-none cursor-pointer font-sans"
              >
                {COMMON_GRADES.map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
            </div>

            {/* Target Ability / Mixed Level */}
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Student Ability Level</label>
              <select
                value={abilityLevel}
                onChange={(e) => setAbilityLevel(e.target.value)}
                className="w-full h-10 bg-white border border-slate-200 rounded-lg px-2 text-xs font-medium text-slate-700 outline-none cursor-pointer"
              >
                <option>Low / Support Need / SEN focuses</option>
                <option>Medium / Mixed Ability</option>
                <option>High Ability / Extension Challenges</option>
                <option>Completely Differentiated (Multi-Level worksheets)</option>
              </select>
            </div>
          </div>

          {/* Lesson Duration */}
          {resourceType === 'Lesson Plan' && (
            <div className="pt-2 animate-fade-in">
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2 font-mono">Lesson Length Duration</label>
              <div className="flex flex-wrap gap-1 mb-2">
                {['30 Minutes', '45 Minutes', '60 Minutes', '90 Minutes'].map((len) => (
                  <button
                    key={len}
                    type="button"
                    onClick={() => setLessonLength(len)}
                    className={`
                      py-1 px-2.5 rounded text-[11px] font-semibold text-center cursor-pointer transition-all border
                      ${lessonLength === len 
                        ? 'border-slate-900 bg-slate-900 text-white font-bold shadow-xs' 
                        : 'border-slate-200 text-slate-550 bg-white hover:bg-slate-50'
                      }
                    `}
                  >
                    {len}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={lessonLength}
                onChange={(e) => setLessonLength(e.target.value)}
                placeholder="Type lesson length (e.g. 50 Minutes, 3 Days)..."
                className="w-full h-10 bg-white border border-slate-200 rounded-lg px-3 text-xs font-semibold text-slate-800 outline-none"
              />
            </div>
          )}
        </div>
        )}

        {/* SECTION 3: Topic & Description Details */}
        {currentStep === 3 && (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
          <div className="pb-3 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">3. Topic & Learning Goals</h3>
              <p className="text-[11px] text-slate-400 mt-0.5">Describe what you are teaching. AI will construct activities, answers and files.</p>
            </div>
          </div>

          {/* Core Topic Description */}
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">
              Topic Description <span className="text-rose-500 font-extrabold">*</span>
            </label>
            <input
              type="text"
              value={topic}
              id="resource-topic-input"
              onChange={(e) => {
                setTopic(e.target.value);
                if (creationError) setCreationError(null);
              }}
              placeholder="What topic should we generate? (e.g., Intro to Fractions, Water Cycle, Photosynthesis)"
              className="w-full h-11 bg-white border border-slate-200 focus:border-slate-400 rounded-lg px-3 text-xs font-semibold text-slate-800 outline-none"
              required
            />
            <p className="text-[10px] text-slate-400 mt-1">Specify precisely what subject topic your printer files focus on.</p>
          </div>

          <div className="bg-slate-50 rounded-xl p-4 space-y-4 border border-slate-100">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 pb-2 border-b border-slate-200/50">
              <div>
                <h4 className="text-xs font-semibold text-slate-805">Advanced Option Notes</h4>
                <p className="text-[10px] text-slate-400">Fill in manually below or let AI suggest concepts instantly.</p>
              </div>
              <button
                type="button"
                onClick={handleSuggestSyllabus}
                disabled={isSuggestingTopic}
                className="inline-flex items-center space-x-1.5 text-[11px] font-bold text-slate-900 hover:text-slate-705 bg-white border border-slate-250 px-3 py-1.5 rounded-lg shrink-0 cursor-pointer shadow-2xs self-start sm:self-auto"
              >
                {isSuggestingTopic ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-slate-600" />
                    <span>AI Writing...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5 text-slate-700 font-bold" />
                    <span>Suggest Ideas with AI</span>
                  </>
                )}
              </button>
            </div>

            {/* Custom interactive text inputs */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-bold text-slate-500 uppercase">Learning Goals & Objectives</span>
                  <button type="button" onClick={() => handleEnhanceField('learningGoals', learningGoals, setLearningGoals)} className="text-[10px] font-bold text-slate-600 hover:underline">
                    {isEnhancingField['learningGoals'] ? 'Refining...' : 'AI Enhance'}
                  </button>
                </div>
                <textarea
                  value={learningGoals}
                  onChange={(e) => setLearningGoals(e.target.value)}
                  placeholder="e.g. Understand the stages of the water cycle; define evaporation and condensation processes."
                  className="w-full h-20 bg-white border border-slate-200 rounded-lg p-2.5 text-xs text-slate-700 outline-none resize-none"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-bold text-slate-500 uppercase">Core Key Vocabulary words</span>
                  <button type="button" onClick={() => handleEnhanceField('vocabulary', vocabulary, setVocabulary)} className="text-[10px] font-bold text-slate-600 hover:underline">
                    {isEnhancingField['vocabulary'] ? 'Refining...' : 'AI Enhance'}
                  </button>
                </div>
                <textarea
                  value={vocabulary}
                  onChange={(e) => setVocabulary(e.target.value)}
                  placeholder="e.g. Evaporation, Condensation, Precipitation, Runoff."
                  className="w-full h-20 bg-white border border-slate-200 rounded-lg p-2.5 text-xs text-slate-700 outline-none resize-none"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-bold text-slate-500 uppercase">Detailed Class Instructions</span>
                  <button type="button" onClick={() => handleEnhanceField('instructions', instructions, setInstructions)} className="text-[10px] font-bold text-slate-600 hover:underline">
                    {isEnhancingField['instructions'] ? 'Refining...' : 'AI Enhance'}
                  </button>
                </div>
                <textarea
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  placeholder="e.g. Begin with 5-minute vocabulary review; proceed with labeled stages chart diagram creation."
                  className="w-full h-20 bg-white border border-slate-200 rounded-lg p-2.5 text-xs text-slate-700 outline-none resize-none"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-bold text-slate-500 uppercase">Concept Examples</span>
                  <button type="button" onClick={() => handleEnhanceField('examples', examples, setExamples)} className="text-[10px] font-bold text-slate-600 hover:underline">
                    {isEnhancingField['examples'] ? 'Refining...' : 'AI Enhance'}
                  </button>
                </div>
                <textarea
                  value={examples}
                  onChange={(e) => setExamples(e.target.value)}
                  placeholder="e.g. Think of boiling water on a stove with a lid on - drops form on the lid due to condensation."
                  className="w-full h-20 bg-white border border-slate-200 rounded-lg p-2.5 text-xs text-slate-700 outline-none resize-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Further Preferences</label>
              <textarea
                value={extraInstructions}
                onChange={(e) => setExtraInstructions(e.target.value)}
                placeholder="Type additional options (e.g. Include 5 short-answer evaluation questions, provide visual crossword terms, include answers sheets)..."
                className="w-full h-14 bg-white border border-slate-200 rounded-lg p-2.5 text-xs text-slate-705 outline-none resize-none font-sans"
              />
            </div>
          </div>

          {/* Reference Material Drop Area */}
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Supplement Reference Documents (Optional)</label>
            <div 
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`
                border border-dashed rounded-xl p-5 text-center cursor-pointer transition-all duration-150
                ${isDragOver 
                  ? 'border-slate-800 bg-slate-50' 
                  : attachedFile 
                    ? 'border-emerald-500 bg-emerald-50/30' 
                    : 'border-slate-200 hover:border-slate-350 bg-white'
                }
              `}
            >
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept=".pdf,.txt,.docx,.png,.jpg,.jpeg"
                className="hidden"
              />
              {attachedFile ? (
                <div className="flex items-center justify-between max-w-sm mx-auto bg-white p-2 px-3 border border-emerald-100 rounded-lg shadow-2xs">
                  <div className="flex items-center space-x-2 text-left shrink-0">
                    <FileCheck className="w-5 h-5 text-emerald-600 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-800 truncate max-w-[200px]" title={attachedFile.name}>{attachedFile.name}</p>
                      <p className="text-[10px] text-slate-400 font-mono">{attachedFile.size} KB attached</p>
                    </div>
                  </div>
                  <button 
                    type="button" 
                    onClick={(e) => {
                      e.stopPropagation();
                      removeAttachment();
                    }}
                    className="p-1 text-slate-400 hover:text-slate-707 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="space-y-1 select-none">
                  <Upload className="w-5 h-5 text-slate-400 mx-auto" />
                  <p className="text-xs font-semibold text-slate-700">Drag or click to attach supplementary file</p>
                  <p className="text-[10px] text-slate-400 leading-normal max-w-md mx-auto font-normal">
                    Optionally attach reference PDF, TXT, DOC, PNG, JPG (Max 5MB). AI learns guidelines to match your material.
                  </p>
                </div>
              )}
            </div>

            {/* Sync from private vaults list */}
            {userVaultFiles.length > 0 && !attachedFile && (
              <div className="mt-2.5 bg-slate-50/60 rounded-lg p-2.5 border border-slate-150 text-left select-none animate-fade-in">
                <p className="text-[10px] font-bold text-slate-500 uppercase mb-2">Sync reference directly from your Secure File vault:</p>
                <div className="flex flex-wrap gap-1.5">
                  {userVaultFiles.map((vf) => (
                    <button
                      key={vf.id}
                      type="button"
                      onClick={() => {
                        setAttachedFile({
                          name: vf.name,
                          size: Math.round(vf.size / 1024),
                          base64: 'STORAGE_URL',
                          type: vf.type
                        });
                      }}
                      className="inline-flex items-center space-x-1.5 py-1 px-2.5 bg-white border border-slate-200 hover:border-slate-350 text-[10px] font-semibold text-slate-700 rounded-md shadow-2xs cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5 text-slate-450 shrink-0" />
                      <span className="truncate max-w-28">{vf.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
        )}

        {/* SECTION 4: Curriculum Standards Mapping */}
        {currentStep === 4 && (
          <div className="space-y-8 animate-fade-in">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 font-sans">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 select-none">
            <div className="space-y-0.5">
              <h3 className="text-sm font-semibold text-slate-900">4. School Standards (Optional)</h3>
              <p className="text-[11px] text-slate-400">Match generated materials against US Common Core or UK school standards.</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={hasCurriculumMatch}
                onChange={(e) => setHasCurriculumMatch(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-slate-900 border border-slate-200"></div>
            </label>
          </div>

          {hasCurriculumMatch && (
            <div className="space-y-4 animate-fade-in pt-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Region select choices */}
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Curriculum Region</label>
                  <div className="flex space-x-2">
                    {[
                      { value: 'USA', label: 'United States' },
                      { value: 'UK', label: 'United Kingdom' }
                    ].map((reg) => (
                      <button
                        key={reg.value}
                        type="button"
                        onClick={() => {
                          setCurriculumRegion(reg.value as any);
                          if (reg.value === 'USA') setSelectedCurriculumKey('US-CommonCoreMath');
                          else setSelectedCurriculumKey('UK-National');
                        }}
                        className={`flex-1 py-1.5 px-3 rounded-lg border text-xs font-semibold cursor-pointer text-center transition-all
                          ${curriculumRegion === reg.value 
                            ? 'border-slate-900 bg-slate-900 text-white font-bold' 
                            : 'border-slate-200 hover:bg-slate-50 text-slate-600 bg-white'
                          }
                        `}
                      >
                        {reg.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Sub Framework Target choices */}
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Standard Subject Targets</label>
                  {curriculumRegion === 'USA' ? (
                    <select
                      value={selectedCurriculumKey}
                      onChange={(e) => setSelectedCurriculumKey(e.target.value)}
                      className="w-full h-10 bg-white border border-slate-200 rounded-lg px-3 text-xs font-medium text-slate-700 outline-none"
                    >
                      <option value="US-CommonCoreMath">US Math (Common Core)</option>
                      <option value="US-CommonCoreELA">US Language & Lit (Common Core)</option>
                      <option value="US-NGSS">US Science (NGSS)</option>
                    </select>
                  ) : (
                    <select
                      value={selectedCurriculumKey}
                      onChange={(e) => setSelectedCurriculumKey(e.target.value)}
                      className="w-full h-10 bg-white border border-slate-200 rounded-lg px-3 text-xs font-medium text-slate-700 outline-none"
                    >
                      <option value="UK-National">UK National Curriculum Guidelines</option>
                    </select>
                  )}
                </div>
              </div>

              {/* Recommended guidelines cards grid */}
              <div className="bg-slate-50 border border-slate-150 rounded-xl p-4">
                <span className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2.5">Suggested objectives matching subject standard:</span>
                
                <div className="grid grid-cols-1 gap-2 max-h-44 overflow-y-auto pr-1">
                  {objectivesToRender.map((obj, index) => {
                    const isClickedMatches = customObjective === obj;
                    return (
                      <div
                        key={index}
                        onClick={() => selectObjective(obj)}
                        className={`p-2.5 rounded-lg border text-left text-xs cursor-pointer transition-colors
                          ${isClickedMatches 
                            ? 'bg-slate-900 text-white border-slate-900 font-semibold shadow-2xs' 
                            : 'bg-white text-slate-700 border-slate-200 hover:border-slate-350'
                          }
                        `}
                      >
                        {obj}
                      </div>
                    );
                  })}
                </div>

                {/* Live generator matching targets */}
                {topic.trim() && (
                  <div className="mt-3 text-center border-t border-slate-150 pt-3 select-none">
                    <button
                      type="button"
                      disabled={isGeneratingObjectives}
                      onClick={handleGenerateObjectives}
                      className="inline-flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg px-4 py-2 text-xs font-bold transition-all shadow-sm cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{isGeneratingObjectives ? 'Analyzing matching guidelines...' : 'Search Matching Standards with AI'}</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Specific custom target entry */}
              <div>
                <label className="block text-xs font-bold text-slate-650 uppercase tracking-wider mb-1.5">Confirmed Standard Code</label>
                <textarea
                  value={customObjective}
                  id="curriculum-objective-text-entry"
                  onChange={(e) => setCustomObjective(e.target.value)}
                  placeholder="e.g. CCSS.MATH.CONTENT.3.OA.A.1: Represent and solve problems involving multiplication."
                  className="w-full h-18 bg-white border border-slate-200 focus:border-slate-400 rounded-lg p-3 text-xs font-medium text-slate-700 outline-none resize-none font-sans"
                />
              </div>
            </div>
          )}
        </div>

        {/* SECTION 5: Save Info and Confirm Generate */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6">
          <div className="pb-3 border-b border-slate-100 flex items-start space-x-3">
            <BookmarkCheck className="w-5 h-5 text-slate-95" />
            <div className="space-y-0.5 select-none">
              <p className="text-xs font-semibold text-slate-900">Guaranteed Auto-Save</p>
              <p className="text-[11px] text-slate-500 leading-normal max-w-xl">
                This project will automatically save into your "My Library" folder, synchronizing directly with your secure database.
              </p>
            </div>
          </div>

          {/* Large Create trigger block */}
          <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4 select-none">
            <div className="min-w-0 pr-4">
              <p className="text-xs font-semibold text-slate-900">
                You are ready to create a {resourceType}
              </p>
              <p className="text-[10px] text-slate-400 truncate mt-0.5">
                Target: {grade} • {subject} • {colorScheme === 'blackWhite' ? 'B&W' : 'Color'} style.
              </p>
            </div>
            <button
              type="button"
              onClick={handleGenerateClick}
              id="resource-generate-trigger"
              className="inline-flex items-center space-x-2 bg-slate-900 hover:bg-slate-800 text-white px-8 py-3.5 rounded-xl text-xs font-semibold transition-all shadow-sm cursor-pointer justify-center text-center font-sans"
            >
              <Sparkles className="w-4 h-4 animate-pulse" />
              <span>Generate Classroom Resource</span>
            </button>
          </div>
        </div>
        </div>
        )}

        {/* Global Navigation steps controllers */}
        <div className="flex items-center justify-between pt-4 border-t border-slate-150/55 mt-8 select-none">
          <button
            type="button"
            disabled={currentStep === 1}
            onClick={() => setCurrentStep(prev => Math.max(1, prev - 1))}
            className={`inline-flex items-center space-x-1.5 px-4.5 py-2.5 rounded-xl text-xs font-bold border transition-colors ${
              currentStep === 1 
                ? 'opacity-40 cursor-not-allowed bg-slate-100 border-slate-200 text-slate-400' 
                : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700 cursor-pointer'
            }`}
          >
            <ChevronLeft className="w-4 h-4 text-slate-500" />
            <span>Previous Step</span>
          </button>

          {currentStep < 4 ? (
            <button
              type="button"
              onClick={() => {
                if (currentStep === 3 && !topic.trim()) {
                  alert("Please enter a Topic name in Step 3 before proceeding.");
                  return;
                }
                setCurrentStep(prev => Math.min(4, prev + 1));
              }}
              className="inline-flex items-center space-x-1.5 bg-slate-900 hover:bg-slate-800 text-white px-5 py-2.5 rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer"
            >
              <span>Continue to Step {currentStep + 1}</span>
              <ChevronRight className="w-4 h-4 text-white" />
            </button>
          ) : (
            <div className="flex items-center space-x-2 bg-amber-50 border border-amber-150 px-3.5 py-2 rounded-xl">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              <span className="text-[10px] font-bold text-amber-805 uppercase tracking-widest leading-none">
                Ready to Create!
              </span>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
