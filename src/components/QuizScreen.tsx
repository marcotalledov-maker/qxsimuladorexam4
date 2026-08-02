import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Clock,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Check,
  AlertTriangle,
  Grid
} from 'lucide-react';
import { Question, ExamMode } from '../types';

interface QuizScreenProps {
  questions: Question[];
  mode: ExamMode;
  userAnswers: (number | null)[];
  onAnswerSelect: (questionIndex: number, optionIndex: number) => void;
  onFinish: () => void;
}

export const QuizScreen: React.FC<QuizScreenProps> = ({
  questions,
  mode,
  userAnswers,
  onAnswerSelect,
  onFinish,
}) => {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [bookmarks, setBookmarks] = useState<boolean[]>(new Array(questions.length).fill(false));
  const [secondsElapsed, setSecondsElapsed] = useState(0);
  const [showQuestionGrid, setShowQuestionGrid] = useState(false);
  const [showFinishModal, setShowFinishModal] = useState(false);

  // Timer
  useEffect(() => {
    const interval = setInterval(() => {
      setSecondsElapsed((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore key events if typing in an input
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement).tagName)) return;

      const key = e.key.toUpperCase();
      if (['A', 'B', 'C', 'D', 'E'].includes(key)) {
        const optIdx = key.charCodeAt(0) - 65;
        if (questions[currentIdx]?.options[optIdx]) {
          onAnswerSelect(currentIdx, optIdx);
        }
      } else if (e.key === 'ArrowRight') {
        if (currentIdx < questions.length - 1) setCurrentIdx((prev) => prev + 1);
      } else if (e.key === 'ArrowLeft') {
        if (currentIdx > 0) setCurrentIdx((prev) => prev - 1);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentIdx, questions, onAnswerSelect]);

  const currentQ = questions[currentIdx];
  const selectedUserOption = userAnswers[currentIdx];

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const toggleBookmark = () => {
    const copy = [...bookmarks];
    copy[currentIdx] = !copy[currentIdx];
    setBookmarks(copy);
  };

  const answeredCount = userAnswers.filter((a) => a !== null && a !== undefined).length;
  const progressPercent = Math.round(((currentIdx + 1) / questions.length) * 100);

  return (
    <div className="max-w-4xl mx-auto space-y-4">
      {/* Quiz Top Bar */}
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200/80 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-start">
          <span className="text-sm font-bold text-blue-600 bg-blue-50 px-3 py-1.5 rounded-xl border border-blue-200/60 font-mono">
            Pregunta {currentIdx + 1} de {questions.length}
          </span>

          <div className="flex items-center gap-1.5 text-xs font-mono font-semibold text-slate-600 bg-slate-100 px-3 py-1.5 rounded-xl">
            <Clock className="w-3.5 h-3.5 text-slate-500" />
            <span>{formatTime(secondsElapsed)}</span>
          </div>

          <button
            onClick={toggleBookmark}
            className={`p-2 rounded-xl transition ${
              bookmarks[currentIdx]
                ? 'bg-amber-100 text-amber-600 border border-amber-300'
                : 'bg-slate-100 text-slate-400 hover:text-slate-600'
            }`}
            title="Marcar pregunta para revisión"
          >
            <Bookmark className="w-4 h-4 fill-current" />
          </button>

          <button
            onClick={() => setShowQuestionGrid(!showQuestionGrid)}
            className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-xs flex items-center gap-1 transition"
            title="Ver cuadrícula de preguntas"
          >
            <Grid className="w-4 h-4" />
            <span className="hidden md:inline font-medium">Navegador</span>
          </button>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <button
            onClick={() => setShowFinishModal(true)}
            className="w-full sm:w-auto bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-white font-bold px-5 py-2.5 rounded-xl shadow-md transition text-xs flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Finalizar Examen</span>
          </button>
        </div>
      </div>

      {/* Confirmation Modal */}
      {showFinishModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center gap-3 text-amber-600">
              <div className="p-3 bg-amber-100 rounded-xl">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-800">¿Finalizar Examen?</h3>
            </div>

            <p className="text-sm text-slate-600">
              Has respondido <strong>{answeredCount}</strong> de <strong>{questions.length}</strong> preguntas.
              {questions.length - answeredCount > 0 && (
                <span className="block mt-2 text-amber-700 bg-amber-50 p-2.5 rounded-xl border border-amber-200 text-xs font-medium">
                  ⚠️ Tienes {questions.length - answeredCount} pregunta(s) sin responder.
                </span>
              )}
              <span className="block mt-2 text-slate-500 text-xs">
                A continuación subirás el Solucionario PDF o verificarás la matriz de claves para obtener tu calificación exacta.
              </span>
            </p>

            <div className="flex items-center gap-2 pt-2 justify-end">
              <button
                onClick={() => setShowFinishModal(false)}
                className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition"
              >
                Seguir Respondiendo
              </button>

              <button
                onClick={() => {
                  setShowFinishModal(false);
                  onFinish();
                }}
                className="px-5 py-2.5 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-bold shadow-md transition"
              >
                Sí, Finalizar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Question Jumper Grid Drawer */}
      {showQuestionGrid && (
        <div className="bg-slate-900 text-white rounded-2xl p-4 shadow-xl border border-slate-800 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-300">Navegador Rápido de Preguntas</span>
            <div className="flex items-center gap-3 text-[11px] text-slate-400">
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded bg-blue-600"></span> Respondida
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded bg-slate-700"></span> Sin responder
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded bg-amber-500"></span> Marcada
              </span>
            </div>
          </div>

          <div className="grid grid-cols-8 sm:grid-cols-12 md:grid-cols-15 gap-1.5 max-h-40 overflow-y-auto p-1">
            {questions.map((q, idx) => {
              const isAnswered = userAnswers[idx] !== null && userAnswers[idx] !== undefined;
              const isCurrent = currentIdx === idx;
              const isBookmarked = bookmarks[idx];

              return (
                <button
                  key={`grid-q-${idx}-${q.id}`}
                  onClick={() => {
                    setCurrentIdx(idx);
                    setShowQuestionGrid(false);
                  }}
                  className={`py-1.5 rounded text-xs font-bold font-mono transition relative ${
                    isCurrent
                      ? 'ring-2 ring-amber-400 bg-blue-600 text-white'
                      : isBookmarked
                      ? 'bg-amber-500 text-white'
                      : isAnswered
                      ? 'bg-blue-600/80 text-white'
                      : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Progress Bar */}
      <div className="bg-slate-200/80 h-2 rounded-full overflow-hidden">
        <div
          className="bg-blue-600 h-full transition-all duration-300 ease-out"
          style={{ width: `${progressPercent}%` }}
        ></div>
      </div>

      {/* Main Question Card */}
      <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-slate-200/80 space-y-6">
        {/* Question Header */}
        <div>
          <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
            <span className="font-mono font-semibold">Identificador: {currentQ.id}</span>
            {bookmarks[currentIdx] && (
              <span className="text-amber-600 font-bold flex items-center gap-1 bg-amber-50 px-2 py-0.5 rounded">
                <Bookmark className="w-3 h-3 fill-current" /> Marcada para revisión
              </span>
            )}
          </div>
          <h2 className="text-lg sm:text-xl font-bold text-slate-800 leading-relaxed">
            {currentQ.title}
          </h2>
        </div>

        {/* Options List */}
        <div className="space-y-3">
          {currentQ.options.map((opt, optIdx) => {
            const isSelected = selectedUserOption === optIdx;
            const hasKey = currentQ.correctOptionIndex !== null && currentQ.correctOptionIndex !== undefined;
            const isCorrectKey = hasKey && currentQ.correctOptionIndex === optIdx;

            // In Practice mode, highlight immediately
            let optionStyles = "border-slate-200 hover:border-blue-400 hover:bg-slate-50 text-slate-700 bg-white";
            let badgeStyles = "bg-slate-100 text-slate-600";

            if (mode === 'practice' && selectedUserOption !== null && selectedUserOption !== undefined) {
              if (isCorrectKey) {
                optionStyles = "border-emerald-500 bg-emerald-50 text-emerald-900 shadow-sm ring-1 ring-emerald-400 font-medium";
                badgeStyles = "bg-emerald-600 text-white font-bold";
              } else if (isSelected && !isCorrectKey) {
                optionStyles = "border-red-400 bg-red-50 text-red-900";
                badgeStyles = "bg-red-600 text-white font-bold";
              } else {
                optionStyles = "border-slate-200 bg-white opacity-60 text-slate-500";
              }
            } else if (isSelected) {
              optionStyles = "border-blue-600 bg-blue-50/80 text-blue-900 ring-2 ring-blue-500/30 font-medium shadow-sm";
              badgeStyles = "bg-blue-600 text-white font-bold";
            }

            return (
              <div
                key={opt.letter}
                onClick={() => onAnswerSelect(currentIdx, optIdx)}
                className={`p-4 rounded-xl border-2 cursor-pointer transition-all flex items-start gap-3.5 relative ${optionStyles}`}
              >
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-mono font-bold shrink-0 transition ${badgeStyles}`}
                >
                  {opt.letter}
                </div>

                <div className="flex-1 text-sm sm:text-base leading-snug pt-0.5">
                  {opt.text}
                </div>

                {/* Status indicator icons in practice mode */}
                {mode === 'practice' && selectedUserOption !== null && selectedUserOption !== undefined && (
                  <div className="shrink-0 pt-0.5">
                    {isCorrectKey ? (
                      <span className="flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded-full border border-emerald-300">
                        <Check className="w-3.5 h-3.5" /> Clave Correcta
                      </span>
                    ) : isSelected && !isCorrectKey ? (
                      <span className="flex items-center gap-1 text-xs font-bold text-red-700 bg-red-100 px-2.5 py-1 rounded-full border border-red-300">
                        <XCircle className="w-3.5 h-3.5" /> Incorrecta
                      </span>
                    ) : null}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Navigation Footer */}
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200/80 flex items-center justify-between gap-3">
        <button
          disabled={currentIdx === 0}
          onClick={() => setCurrentIdx((prev) => prev - 1)}
          className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold px-5 py-2.5 rounded-xl text-xs disabled:opacity-40 disabled:cursor-not-allowed transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Anterior</span>
        </button>

        <div className="text-xs text-slate-500 hidden sm:flex items-center gap-2">
          <span>Navega con teclado:</span>
          <kbd className="px-1.5 py-0.5 bg-slate-100 border rounded font-mono text-[10px]">A-E</kbd>
          <kbd className="px-1.5 py-0.5 bg-slate-100 border rounded font-mono text-[10px]">←</kbd>
          <kbd className="px-1.5 py-0.5 bg-slate-100 border rounded font-mono text-[10px]">→</kbd>
        </div>

        <button
          disabled={currentIdx === questions.length - 1}
          onClick={() => setCurrentIdx((prev) => prev + 1)}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-bold px-5 py-2.5 rounded-xl text-xs disabled:opacity-40 disabled:cursor-not-allowed transition shadow-md shadow-blue-500/20"
        >
          <span>Siguiente</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
