import * as pdfjsLib from 'pdfjs-dist';
import { Question, Option, KeyDetectionResult } from '../types';

// Set up worker
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js`;

/**
 * Extracts questions, options, and green-highlighted answer keys from PDF.
 * Supports single-column, 2-column layouts, 4 or 5 options per question, and 200+ question sets.
 */
export async function parseQuestionsPDF(file: File): Promise<Question[]> {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  
  let fullText = "";
  // Map of questionNumber -> correctOptionIndex detected from green highlight during canvas pass
  const greenHighlightKeysMap = new Map<number, number>();

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const scale = 1.2;
    const viewport = page.getViewport({ scale });

    // Render Canvas for Green Pixel Analysis
    const canvas = document.createElement("canvas");
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });

    let hasCanvas = false;
    if (ctx) {
      try {
        await page.render({ canvasContext: ctx, viewport }).promise;
        hasCanvas = true;
      } catch (err) {
        console.warn("Canvas render warning on page " + pageNum, err);
      }
    }

    const content = await page.getTextContent();
    const pageWidth = viewport.width / scale;
    const pageHeight = viewport.height / scale;

    const rawItems = (content.items as any[])
      .map((item) => ({
        str: (item.str || "").trim(),
        rawStr: item.str || "",
        x: item.transform ? item.transform[4] : 0,
        y: item.transform ? item.transform[5] : 0,
        width: item.width || 20,
        height: item.height || 12,
        item
      }))
      // Filter out top header ("Evaluación Resultado", "SIMULACRO...") and bottom footer margin
      .filter((i) => i.str.length > 0 && i.y < pageHeight - 35 && i.y > 30);

    if (rawItems.length === 0) continue;

    // Detect if page has 2-column layout
    const midX = pageWidth * 0.48;
    let leftItems: typeof rawItems = [];
    let rightItems: typeof rawItems = [];

    rawItems.forEach((i) => {
      if (i.x < midX) leftItems.push(i);
      else rightItems.push(i);
    });

    const isTwoColumn = leftItems.length > 5 && rightItems.length > 5;

    let pageText = "";

    if (isTwoColumn) {
      // Sort left column: Y descending (top to bottom), then X ascending
      leftItems.sort((a, b) => {
        const yDiff = b.y - a.y;
        if (Math.abs(yDiff) > 5) return yDiff;
        return a.x - b.x;
      });

      // Sort right column: Y descending, then X ascending
      rightItems.sort((a, b) => {
        const yDiff = b.y - a.y;
        if (Math.abs(yDiff) > 5) return yDiff;
        return a.x - b.x;
      });

      const leftText = reconstructTextFromSortedItems(leftItems);
      const rightText = reconstructTextFromSortedItems(rightItems);

      pageText = leftText + "\n\n" + rightText;
    } else {
      // Single column sort
      rawItems.sort((a, b) => {
        const yDiff = b.y - a.y;
        if (Math.abs(yDiff) > 5) return yDiff;
        return a.x - b.x;
      });
      pageText = reconstructTextFromSortedItems(rawItems);
    }

    fullText += pageText + "\n\n";

    // Green Highlight Canvas Analysis for options on this page
    if (hasCanvas && ctx) {
      const pageItems = isTwoColumn ? [...leftItems, ...rightItems] : rawItems;
      detectGreenHighlightsOnPage(pageItems, viewport, ctx, scale, greenHighlightKeysMap);
    }
  }

  // Process extracted text into structured questions
  const questions = processExtractedText(fullText);

  // Apply any green highlight answer keys detected during PDF processing
  if (greenHighlightKeysMap.size > 0) {
    questions.forEach((q) => {
      if (greenHighlightKeysMap.has(q.number)) {
        q.correctOptionIndex = greenHighlightKeysMap.get(q.number)!;
      }
    });
  }

  return questions;
}

/**
 * Reconstructs clean readable text from spatially sorted PDF items
 */
function reconstructTextFromSortedItems(items: { str: string; x: number; y: number }[]): string {
  let result = "";
  let lastY: number | null = null;

  items.forEach((item) => {
    if (lastY !== null && Math.abs(lastY - item.y) > 6) {
      result += "\n";
    } else if (result.length > 0 && !result.endsWith("\n") && !result.endsWith(" ")) {
      result += " ";
    }
    result += item.str;
    lastY = item.y;
  });

  return result;
}

/**
 * Detects green highlighted option boxes on a rendered Canvas page
 */
function detectGreenHighlightsOnPage(
  items: any[],
  viewport: pdfjsLib.PageViewport,
  ctx: CanvasRenderingContext2D,
  scale: number,
  keysMap: Map<number, number>
) {
  // Find question numbers and options
  let currentQNum: number | null = null;

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const str = item.str;

    // Check if item is a question header e.g. "1.", "1. Paciente", "150."
    const qMatch = str.match(/(?:PREGUNTA|Pregunta|P\.|N[º°])?\s*0*([1-9]\d{0,2})[\.\)\:\-]/i);
    if (qMatch && item.x < viewport.width) {
      const n = parseInt(qMatch[1], 10);
      if (n >= 1 && n <= 350) {
        currentQNum = n;
      }
    }

    // Check if item is an option letter: A, B, C, D, E
    const optMatch = str.match(/^([A-Ea-e])[\.\)\:\-]?$/) || str.match(/\b([A-Ea-e])[\.\)\:\-]$/);
    if (optMatch && currentQNum !== null) {
      const letter = optMatch[1].toUpperCase();
      const letterIdx = letter.charCodeAt(0) - 65;

      const [canvasX, canvasY] = viewport.convertToViewportPoint(item.x, item.y);

      // Define bounding box for option text
      const boxX = Math.max(0, Math.floor(canvasX - 10));
      const boxY = Math.max(0, Math.floor(canvasY - item.height * scale - 12));
      const boxW = Math.min(ctx.canvas.width - boxX, Math.floor(item.width * scale + 150));
      const boxH = Math.min(ctx.canvas.height - boxY, Math.floor(item.height * scale + 20));

      if (boxW > 10 && boxH > 10) {
        try {
          const imgData = ctx.getImageData(boxX, boxY, boxW, boxH);
          const pixels = imgData.data;
          let greenPixelCount = 0;

          for (let p = 0; p < pixels.length; p += 4) {
            const r = pixels[p];
            const g = pixels[p + 1];
            const b = pixels[p + 2];

            // Flexible green detection (light green pill, vibrant green, or green text)
            const isLightGreen = g > 140 && (g - r >= 10) && (g - b >= 8);
            const isVibrantGreen = g > 100 && g > r + 20 && g > b + 20;

            if (isLightGreen || isVibrantGreen) {
              greenPixelCount++;
            }
          }

          if (greenPixelCount > 35) {
            keysMap.set(currentQNum, letterIdx);
          }
        } catch (e) {
          // ignore canvas pixel read error if out of bounds
        }
      }
    }
  }
}

/**
 * Cleans raw text and splits it into Question objects with options
 */
export function processExtractedText(text: string): Question[] {
  let clean = text
    .replace(/SIMULACRO\s+[A-Z0-9°\s\.-]+/gi, " ")
    .replace(/Página\s+\d+(\s+de\s+\d+)?/gi, " ")
    .replace(/Pag\.\s*\d+/gi, " ")
    .replace(/Evaluación Resultado/gi, " ")
    .replace(/Solucionario/gi, " ")
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+/g, " ");

  const questions = scanAllQuestions(clean);

  if (questions.length > 0) {
    return ensureSequentialSequence(questions);
  }

  return [];
}

interface QuestionMatch {
  number: number;
  index: number;
  rawLabel: string;
}

/**
 * Scans the entire text for question headers 1 to 350
 */
function scanAllQuestions(text: string): Question[] {
  const matches: QuestionMatch[] = [];

  // Strict regex to match question header numbers (1. to 350.)
  // Requires number followed by . or ) or : or - and space, followed by non-digit
  const qRegex = /(?:^|\n|\s)(?:PREGUNTA|Pregunta|P\.|N[º°])?\s*0*([1-9]\d{0,2})[\.\)\:\-]\s+([A-Z¿¡"'\(a-z])/gi;

  let m: RegExpExecArray | null;

  while ((m = qRegex.exec(text)) !== null) {
    const rawNumStr = m[1];
    if (rawNumStr) {
      const num = parseInt(rawNumStr, 10);
      if (num >= 1 && num <= 350) {
        const matchIdx = m.index;
        // Avoid duplicate matches in close proximity
        const existsClose = matches.some((existing) => Math.abs(existing.index - matchIdx) < 20);

        if (!existsClose) {
          matches.push({
            number: num,
            index: matchIdx,
            rawLabel: m[0]
          });
        }
      }
    }
  }

  if (matches.length === 0) return [];

  // Sort matches by position in text
  matches.sort((a, b) => a.index - b.index);

  const questions: Question[] = [];

  for (let i = 0; i < matches.length; i++) {
    const start = matches[i].index;
    const end = matches[i + 1] ? matches[i + 1].index : text.length;
    const chunk = text.substring(start, end).trim();

    const q = parseSingleQuestionChunk(chunk, matches[i].number);
    if (q) {
      questions.push(q);
    }
  }

  return questions;
}

/**
 * Ensures sequential numbers 1..N (e.g. 1..200)
 */
function ensureSequentialSequence(questions: Question[]): Question[] {
  if (questions.length === 0) return [];

  const maxNum = Math.max(...questions.map((q) => q.number), questions.length);

  const qMap = new Map<number, Question>();
  questions.forEach((q) => {
    if (!qMap.has(q.number)) {
      qMap.set(q.number, q);
    }
  });

  const fullList: Question[] = [];

  for (let i = 1; i <= maxNum; i++) {
    if (qMap.has(i)) {
      const existing = qMap.get(i)!;
      existing.number = i;
      existing.id = `q_${i}`;
      fullList.push(existing);
    } else {
      fullList.push({
        id: `q_${i}`,
        number: i,
        title: `Pregunta ${i}`,
        options: ['A', 'B', 'C', 'D', 'E'].map((letter) => ({
          letter,
          text: `Opción ${letter}`,
          raw: `${letter}. Opción ${letter}`
        })),
        correctOptionIndex: null
      });
    }
  }

  return fullList;
}

/**
 * Parses a single question chunk into title and options (supports 4 or 5 options)
 */
function parseSingleQuestionChunk(chunk: string, qNumber: number): Question | null {
  // Option markers: A., A), A.-, a), a., (A), (a), A:
  const optRegex = /(?:\b|\s)([A-Ea-e])[\.\)\:\-]\s+|\(([A-Ea-e])\)\s+/g;
  let optMatches: { index: number; letter: string }[] = [];
  let m: RegExpExecArray | null;

  while ((m = optRegex.exec(chunk)) !== null) {
    const letter = (m[1] || m[2]).toUpperCase();
    optMatches.push({ index: m.index, letter });
  }

  let filteredOptions: { index: number; letter: string }[] = [];
  let seenLetters = new Set<string>();

  for (const opt of optMatches) {
    if (!seenLetters.has(opt.letter)) {
      seenLetters.add(opt.letter);
      filteredOptions.push(opt);
    }
  }

  let options: Option[] = [];
  let title = chunk;

  if (filteredOptions.length >= 2) {
    title = chunk.substring(0, filteredOptions[0].index).trim();
    title = title.replace(/^(?:PREGUNTA|Pregunta|P\.|N[º°])?\s*\d{1,3}[\.\)\:\-]*\s*/i, "").trim();

    for (let j = 0; j < filteredOptions.length; j++) {
      const oStart = filteredOptions[j].index;
      const oEnd = filteredOptions[j + 1] ? filteredOptions[j + 1].index : chunk.length;
      let optText = chunk.substring(oStart, oEnd).trim();
      
      let content = optText
        .replace(/^(?:\([A-Ea-e]\)|[A-Ea-e][\.\)\:\-]+)\s*/i, "")
        .trim();

      options.push({
        letter: filteredOptions[j].letter,
        text: content || `Opción ${filteredOptions[j].letter}`,
        raw: optText
      });
    }
  } else {
    title = chunk.replace(/^(?:PREGUNTA|Pregunta|P\.|N[º°])?\s*\d{1,3}[\.\)\:\-]*\s*/i, "").trim();
    
    options = ['A', 'B', 'C', 'D', 'E'].map((letter) => ({
      letter,
      text: `Opción ${letter}`,
      raw: `${letter}. Opción ${letter}`
    }));
  }

  if (!title) {
    title = `Pregunta ${qNumber}`;
  }

  return {
    id: `q_${qNumber}`,
    number: qNumber,
    title: title,
    options: options,
    correctOptionIndex: null
  };
}

/**
 * Key PDF Parser (PDF 2 or Key Document)
 */
export async function parseKeysPDF(
  file: File,
  questions: Question[]
): Promise<{ updatedQuestions: Question[]; keyDetections: KeyDetectionResult[] }> {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

  const keyDetections: KeyDetectionResult[] = [];
  const updatedQuestions: Question[] = JSON.parse(JSON.stringify(questions));

  const detectedKeysMap = new Map<number, { index: number; letter: string; score: number; source: 'green' | 'text' }>();

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const scale = 1.2;
    const viewport = page.getViewport({ scale });

    const canvas = document.createElement("canvas");
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });

    let hasCanvas = false;
    if (ctx) {
      try {
        await page.render({ canvasContext: ctx, viewport }).promise;
        hasCanvas = true;
      } catch (e) {
        // canvas render pass error ignore
      }
    }

    const textContent = await page.getTextContent();
    const rawItems = (textContent.items as any[]).map((item) => ({
      str: (item.str || "").trim(),
      x: item.transform ? item.transform[4] : 0,
      y: item.transform ? item.transform[5] : 0,
      width: item.width || 20,
      height: item.height || 12,
      rawItem: item
    })).filter((i) => i.str.length > 0);

    // Group items into lines by Y
    const lines: { y: number; items: typeof rawItems }[] = [];
    rawItems.forEach((item) => {
      let line = lines.find((l) => Math.abs(l.y - item.y) <= 8);
      if (line) {
        line.items.push(item);
      } else {
        lines.push({ y: item.y, items: [item] });
      }
    });

    lines.sort((a, b) => b.y - a.y);
    lines.forEach((line) => line.items.sort((a, b) => a.x - b.x));

    const pageOrderedText = lines
      .map((l) => l.items.map((i) => i.str).join(" "))
      .join("\n");

    // Text Key Regex
    const textKeyRegex = /(?:Clave\s*|Pregunta\s*|P\.|N[º°]\s*)?\b0*([1-9]\d{0,2})\s*[\.\:\-\)\=\s]{1,3}([A-Ea-e])\b/g;
    let tMatch: RegExpExecArray | null;

    while ((tMatch = textKeyRegex.exec(pageOrderedText)) !== null) {
      const qNum = parseInt(tMatch[1], 10);
      const letter = tMatch[2].toUpperCase();
      const letterIndex = letter.charCodeAt(0) - 65;

      if (qNum >= 1 && qNum <= 350 && letterIndex >= 0 && letterIndex <= 4) {
        if (!detectedKeysMap.has(qNum)) {
          detectedKeysMap.set(qNum, {
            index: letterIndex,
            letter,
            score: 50,
            source: 'text'
          });
        }
      }
    }

    // Canvas Green Pixel Analysis for Key PDF
    if (hasCanvas && ctx) {
      const sortedItems = lines.flatMap((l) => l.items);

      for (let i = 0; i < sortedItems.length; i++) {
        const item = sortedItems[i];
        const optMatch = item.str.match(/^([A-Ea-e])[\.\:\-\)]?$/) || item.str.match(/\b([A-Ea-e])[\.\:\-\)]?$/);

        if (optMatch) {
          const letter = optMatch[1].toUpperCase();
          const letterIndex = letter.charCodeAt(0) - 65;

          const [canvasX, canvasY] = viewport.convertToViewportPoint(item.x, item.y);

          const boxX = Math.max(0, Math.floor(canvasX - 10));
          const boxY = Math.max(0, Math.floor(canvasY - item.height * scale - 12));
          const boxW = Math.min(ctx.canvas.width - boxX, Math.floor(item.width * scale + 120));
          const boxH = Math.min(ctx.canvas.height - boxY, Math.floor(item.height * scale + 20));

          if (boxW > 10 && boxH > 10) {
            try {
              const imgData = ctx.getImageData(boxX, boxY, boxW, boxH);
              const pixels = imgData.data;
              let greenPixelCount = 0;

              for (let p = 0; p < pixels.length; p += 4) {
                const r = pixels[p];
                const g = pixels[p + 1];
                const b = pixels[p + 2];

                const isLightGreen = g > 140 && (g - r >= 10) && (g - b >= 8);
                const isVibrantGreen = g > 100 && g > r + 20 && g > b + 20;

                if (isLightGreen || isVibrantGreen) {
                  greenPixelCount++;
                }
              }

              let nearestQNum: number | null = null;
              for (let j = i - 1; j >= Math.max(0, i - 6); j--) {
                const numM = sortedItems[j].str.match(/0*([1-9]\d{0,2})/);
                if (numM) {
                  const n = parseInt(numM[1], 10);
                  if (n >= 1 && n <= 350) {
                    nearestQNum = n;
                    break;
                  }
                }
              }

              if (nearestQNum !== null && greenPixelCount > 35) {
                const currentBest = detectedKeysMap.get(nearestQNum);
                if (!currentBest || currentBest.source !== 'green' || greenPixelCount > currentBest.score) {
                  detectedKeysMap.set(nearestQNum, {
                    index: letterIndex,
                    letter,
                    score: greenPixelCount,
                    source: 'green'
                  });
                }
              }
            } catch (e) {
              // ignore canvas out of bounds
            }
          }
        }
      }
    }
  }

  updatedQuestions.forEach((q) => {
    const detected = detectedKeysMap.get(q.number);
    if (detected) {
      q.correctOptionIndex = detected.index;
      keyDetections.push({
        questionNumber: q.number,
        detectedLetter: detected.letter,
        detectedIndex: detected.index,
        confidence: detected.source === 'green' ? 95 : 85,
        hasGreenHighlight: true
      });
    } else {
      keyDetections.push({
        questionNumber: q.number,
        detectedLetter: null,
        detectedIndex: null,
        confidence: 0,
        hasGreenHighlight: false
      });
    }
  });

  return { updatedQuestions, keyDetections };
}
