import React, { useState } from 'react';
import {
  Download,
  Award,
  CheckCircle,
  XCircle,
  AlertCircle,
  RotateCcw,
  FileCheck2,
  Filter,
  Check,
  X,
  Key
} from 'lucide-react';
import { Question, ExamScore } from '../types';
import { generateResultsPDF } from '../utils/pdfGenerator';

interface ResultsScreenProps {
  questions: Question[];
  userAnswers: (number | null)[];
  onReset: () => void;
  onEditKeys?: () => void;
  onRetakeQuiz?: () => void;
}

export const ResultsScreen: React.FC<ResultsScreenProps> = ({
  questions,
  userAnswers,
  onReset,
  onEditKeys,
  onRetakeQuiz,
}) => {
  const [filter, setFilter] = useState<'all' | 'correct' | 'incorrect' | 'unanswered'>('all');

  // Compute stats
  let correctCount = 0;
  let incorrectCount = 0;
  let unansweredCount = 0;

  questions.forEach((q, i) => {
    const userChoice = userAnswers[i];
    const hasKey = q.correctOptionIndex !== null && q.correctOptionIndex !== undefined;

    if (userChoice === null || userChoice === undefined) {
      unansweredCount++;
    } else if (hasKey && userChoice === q.correctOptionIndex) {
      correctCount++;
    } else if (hasKey && userChoice !== q.correctOptionIndex) {
      incorrectCount++;
    } else {
      // If no key set, count as answered
      correctCount++;
    }
  });

  const total = questions.length;
  const answeredCount = total - unansweredCount;
  const points = correctCount * 4 - incorrectCount * 1; // Standard Peru exam scoring (+4 correct, -1 wrong)
  const maxPoints = total * 4;
  const percentage = total > 0 ? (correctCount / total) * 100 : 0;
  const grade20 = (percentage / 100) * 20;

  const score: ExamScore = {
    totalQuestions: total,
    answeredCount,
    correctCount,
    incorrectCount,
    unansweredCount,
    scorePoints: Math.max(0, points),
    maxPossiblePoints: maxPoints,
    percentage,
    grade20
  };

  const handleDownloadPDF = () => {
    generateResultsPDF(questions, userAnswers, score);
  };

  const filteredQuestions = questions.map((q, idx) => ({ q, idx })).filter(({ q, idx }) => {
    const uChoice = userAnswers[idx];
    const hasKey = q.correctOptionIndex !== null && q.correctOptionIndex !== undefined;

    if (filter === 'correct') {
      return uChoice !== null && uChoice !== undefined && hasKey && uChoice === q.correctOptionIndex;
    }
    if (filter === 'incorrect') {
      return uChoice !== null && uChoice !== undefined && hasKey && uChoice !== q.correctOptionIndex;
    }
    if (filter === 'unanswered') {
      return uChoice === null || uChoice === undefined;
    }
    return true;
  });

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header Banner */}
      <div className="bg-slate-900 text-white rounded-2xl p-6 sm:p-8 shadow-xl border border-slate-800 space-y-6">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4 text-center md:text-left">
            <div className="p-4 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-2xl">
              <Award className="w-10 h-10" />
            </div>
            <div>
              <h2 className="text-2xl font-bold tracking-tight">Resultados del Examen</h2>
              <p className="text-sm text-slate-400 mt-1">
                Cotejo automático realizado con las claves del PDF 2 | By: <span className="text-white font-semibold">M. Talledo</span>
              </p>
            </div>
          </div>

          <button
            onClick={handleDownloadPDF}
            className="w-full md:w-auto bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-6 py-3.5 rounded-xl shadow-lg shadow-emerald-600/30 transition flex items-center justify-center gap-2 text-sm"
          >
            <Download className="w-5 h-5" />
            <span>Descargar Reporte PDF</span>
          </button>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-slate-800">
          <div className="bg-slate-800/80 p-4 rounded-xl border border-slate-700/80 text-center">
            <p className="text-xs text-slate-400 uppercase font-medium">Nota Final (0-20)</p>
            <p className={`text-2xl font-bold mt-1 ${grade20 >= 10.5 ? 'text-emerald-400' : 'text-red-400'}`}>
              {grade20.toFixed(1)} <span className="text-xs text-slate-500 font-normal">/ 20</span>
            </p>
          </div>

          <div className="bg-slate-800/80 p-4 rounded-xl border border-slate-700/80 text-center">
            <p className="text-xs text-slate-400 uppercase font-medium">Efectividad</p>
            <p className="text-2xl font-bold text-blue-400 mt-1 font-mono">
              {percentage.toFixed(1)}%
            </p>
          </div>

          <div className="bg-slate-800/80 p-4 rounded-xl border border-slate-700/80 text-center">
            <p className="text-xs text-slate-400 uppercase font-medium">Correctas</p>
            <p className="text-2xl font-bold text-emerald-400 mt-1 font-mono">
              {correctCount} <span className="text-xs text-slate-500 font-normal">/ {total}</span>
            </p>
          </div>

          <div className="bg-slate-800/80 p-4 rounded-xl border border-slate-700/80 text-center">
            <p className="text-xs text-slate-400 uppercase font-medium">Incorrectas</p>
            <p className="text-2xl font-bold text-red-400 mt-1 font-mono">
              {incorrectCount}
            </p>
          </div>
        </div>
      </div>

      {/* Detail Breakdown */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200/80 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-3 border-slate-100">
          <h3 className="font-bold text-slate-800 flex items-center gap-2">
            <FileCheck2 className="w-5 h-5 text-blue-600" />
            Desglose de Preguntas y Claves Correctas
          </h3>

          {/* Filter Buttons */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs font-medium">
            <button
              onClick={() => setFilter('all')}
              className={`px-2.5 py-1 rounded-lg transition ${
                filter === 'all' ? 'bg-white text-slate-800 shadow-sm font-semibold' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Todas ({total})
            </button>

            <button
              onClick={() => setFilter('correct')}
              className={`px-2.5 py-1 rounded-lg transition ${
                filter === 'correct' ? 'bg-emerald-600 text-white font-semibold' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Correctas ({correctCount})
            </button>

            <button
              onClick={() => setFilter('incorrect')}
              className={`px-2.5 py-1 rounded-lg transition ${
                filter === 'incorrect' ? 'bg-red-600 text-white font-semibold' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Incorrectas ({incorrectCount})
            </button>

            <button
              onClick={() => setFilter('unanswered')}
              className={`px-2.5 py-1 rounded-lg transition ${
                filter === 'unanswered' ? 'bg-slate-700 text-white font-semibold' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              En blanco ({unansweredCount})
            </button>
          </div>
        </div>

        {/* Questions Comparison List */}
        <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
          {filteredQuestions.map(({ q, idx }) => {
            const uChoiceIdx = userAnswers[idx];
            const hasKey = q.correctOptionIndex !== null && q.correctOptionIndex !== undefined;

            const userChoiceObj = uChoiceIdx !== null && uChoiceIdx !== undefined ? q.options[uChoiceIdx] : null;
            const correctKeyObj = hasKey ? q.options[q.correctOptionIndex!] : null;

            const isCorrect = hasKey && uChoiceIdx !== null && uChoiceIdx !== undefined && uChoiceIdx === q.correctOptionIndex;
            const isUnanswered = uChoiceIdx === null || uChoiceIdx === undefined;

            return (
              <div
                key={`result-q-${idx}-${q.id}`}
                className={`p-4 rounded-xl border text-xs transition-all space-y-2 ${
                  isCorrect
                    ? 'bg-emerald-50/40 border-emerald-200'
                    : isUnanswered
                    ? 'bg-slate-50 border-slate-200'
                    : 'bg-red-50/40 border-red-200'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="font-bold text-slate-800 text-sm leading-snug">
                    <span className="font-mono text-blue-600 mr-1.5">{q.id}</span> {q.title}
                  </p>

                  <div className="shrink-0">
                    {isCorrect ? (
                      <span className="inline-flex items-center gap-1 bg-emerald-600 text-white font-bold px-2.5 py-1 rounded-full text-[11px]">
                        <Check className="w-3.5 h-3.5" /> Correcta
                      </span>
                    ) : isUnanswered ? (
                      <span className="inline-flex items-center gap-1 bg-slate-200 text-slate-700 font-bold px-2.5 py-1 rounded-full text-[11px]">
                        Sin responder
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 bg-red-600 text-white font-bold px-2.5 py-1 rounded-full text-[11px]">
                        <X className="w-3.5 h-3.5" /> Incorrecta
                      </span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  <div className={`p-2.5 rounded-lg border font-mono ${
                    isCorrect ? 'bg-emerald-100/60 border-emerald-300 text-emerald-900' : 'bg-white border-slate-200 text-slate-700'
                  }`}>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">Tu Respuesta:</span>
                    {userChoiceObj ? (
                      <strong className="text-slate-900">
                        {userChoiceObj.letter}) {userChoiceObj.text}
                      </strong>
                    ) : (
                      <span className="text-slate-400 italic">No seleccionada</span>
                    )}
                  </div>

                  <div className="p-2.5 rounded-lg border bg-emerald-50 border-emerald-300 font-mono text-emerald-900">
                    <span className="text-[10px] uppercase font-bold text-emerald-700 block mb-0.5">Clave Correcta (PDF 2):</span>
                    {correctKeyObj ? (
                      <strong className="text-emerald-950">
                        {correctKeyObj.letter}) {correctKeyObj.text}
                      </strong>
                    ) : (
                      <span className="text-amber-700 italic">No especificada</span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer Actions */}
        <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={onReset}
              className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold px-4 py-2.5 rounded-xl text-xs transition cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Nuevo Examen</span>
            </button>

            {onEditKeys && (
              <button
                onClick={onEditKeys}
                className="flex items-center gap-2 bg-amber-50 hover:bg-amber-100 text-amber-800 font-bold px-4 py-2.5 rounded-xl border border-amber-200 transition text-xs cursor-pointer"
              >
                <Key className="w-4 h-4 text-amber-600" />
                <span>Modificar Solucionario / Claves</span>
              </button>
            )}
          </div>

          <button
            onClick={handleDownloadPDF}
            className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-6 py-3 rounded-xl shadow-lg shadow-emerald-600/20 transition flex items-center justify-center gap-2 text-xs cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Descargar Reporte PDF de Resultados</span>
          </button>
        </div>
      </div>
    </div>
  );
};
