export interface Option {
  letter: string; // 'A', 'B', 'C', 'D', 'E'
  text: string;   // Full option text or description
  raw: string;    // Raw string e.g. "A. Option content"
}

export interface Question {
  id: string;        // e.g. "1.", "Pregunta 1"
  number: number;    // numeric index e.g. 1
  title: string;     // Question text
  options: Option[]; // List of choices
  correctOptionIndex?: number | null; // Index of correct option (0=A, 1=B, etc.) from PDF 2
  explanation?: string;
}

export interface UserAnswer {
  questionIndex: number;
  selectedOptionIndex: number | null; // index of user choice, null if unanswered
  isFlagged?: boolean; // for bookmarking questions during exam
}

export type ExamMode = 'exam' | 'practice'; // 'exam' = hide keys until finish, 'practice' = show immediate feedback

export interface ExamScore {
  totalQuestions: number;
  answeredCount: number;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  scorePoints: number;      // e.g. +4 for correct, -1 for incorrect (customizable)
  maxPossiblePoints: number;
  percentage: number;       // 0 to 100
  grade20: number;          // Score on 0-20 scale (common in Peru/LatAm exams)
}

export interface KeyDetectionResult {
  questionNumber: number;
  detectedLetter: string | null;
  detectedIndex: number | null;
  confidence: number; // 0 to 100
  hasGreenHighlight: boolean;
}
