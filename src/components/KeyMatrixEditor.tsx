import React, { useState } from 'react';
import { Question } from '../types';
import { Check, Edit2, AlertCircle, FileText, Clipboard, Sparkles } from 'lucide-react';

interface KeyMatrixEditorProps {
  questions: Question[];
  onKeyChange: (questionIndex: number, optionIndex: number | null) => void;
}

export const KeyMatrixEditor: React.FC<KeyMatrixEditorProps> = ({
  questions,
  onKeyChange,
}) => {
  const optionsList = ['A', 'B', 'C', 'D', 'E'];
  const [showPasteModal, setShowPasteModal] = useState(false);
  const [pastedText, setPastedText] = useState('');
  const [pasteNotice, setPasteNotice] = useState<string | null>(null);

  const totalKeysDetected = questions.filter(
    (q) => q.correctOptionIndex !== null && q.correctOptionIndex !== undefined
  ).length;

  const handleApplyPastedKeys = () => {
    if (!pastedText.trim()) return;

    // Pattern 1: "1-A", "1.A", "1: A", "1) B", "1 B"
    const pairRegex = /(?:Pregunta\s*)?(\d{1,3})\s*[\.\:\-\)\=]?\s*([A-Ea-e])\b/g;
    let match: RegExpExecArray | null;
    let appliedCount = 0;

    let textMatchesMap = new Map<number, number>();

    while ((match = pairRegex.exec(pastedText)) !== null) {
      const qNum = parseInt(match[1], 10);
      const letter = match[2].toUpperCase();
      const letterIdx = letter.charCodeAt(0) - 65;

      if (letterIdx >= 0 && letterIdx <= 4) {
        textMatchesMap.set(qNum, letterIdx);
      }
    }

    if (textMatchesMap.size > 0) {
      questions.forEach((q, idx) => {
        if (textMatchesMap.has(q.number)) {
          onKeyChange(idx, textMatchesMap.get(q.number)!);
          appliedCount++;
        }
      });
    } else {
      // Pattern 2: Sequential list of answers e.g. "A B C D E A B C D E" or "A, B, C, D..."
      const letters = pastedText.toUpperCase().match(/[A-E]/g) || [];
      if (letters.length > 0) {
        letters.forEach((letStr, idx) => {
          if (idx < questions.length) {
            const letterIdx = letStr.charCodeAt(0) - 65;
            onKeyChange(idx, letterIdx);
            appliedCount++;
          }
        });
      }
    }

    if (appliedCount > 0) {
      setPasteNotice(`¡Se asignaron ${appliedCount} claves correctamente!`);
      setTimeout(() => {
        setShowPasteModal(false);
        setPasteNotice(null);
        setPastedText('');
      }, 1200);
    } else {
      setPasteNotice('No se encontraron patrones de respuestas válidos (A-E). Ejemplo: 1-A, 2-B, 3-C...');
    }
  };

  return (
    <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200/80 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-3 border-slate-100">
        <div>
          <h3 className="font-bold text-slate-800 flex items-center gap-2">
            <Edit2 className="w-4 h-4 text-emerald-600" />
            Matriz de Claves Detectadas (Verde)
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Revisa, modifica manualmente o pega una lista completa de claves.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setShowPasteModal(true)}
            className="text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold px-3 py-1.5 rounded-xl border border-slate-300 transition flex items-center gap-1.5 cursor-pointer"
          >
            <Clipboard className="w-3.5 h-3.5 text-blue-600" />
            <span>Pegar Claves en Texto</span>
          </button>

          <span className="text-xs bg-emerald-50 text-emerald-700 border border-emerald-200 px-3 py-1.5 rounded-xl font-medium">
            Claves asignadas: <strong>{totalKeysDetected} / {questions.length}</strong>
          </span>
        </div>
      </div>

      {totalKeysDetected < questions.length && (
        <div className="flex items-center gap-2 bg-amber-50 text-amber-800 text-xs p-3 rounded-xl border border-amber-200">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
          <span>
            Quedan {questions.length - totalKeysDetected} preguntas sin clave detectada automáticamente. Puedes hacer clic en las letras A-E abajo o pulsar "Pegar Claves en Texto".
          </span>
        </div>
      )}

      {/* Grid of questions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 max-h-96 overflow-y-auto p-1">
        {questions.map((q, qIdx) => {
          const hasKey = q.correctOptionIndex !== null && q.correctOptionIndex !== undefined;

          return (
            <div
              key={`matrix-q-${qIdx}-${q.id}`}
              className={`p-2.5 rounded-xl border transition-all text-xs flex flex-col justify-between space-y-1.5 ${
                hasKey
                  ? 'bg-emerald-50/40 border-emerald-200/80'
                  : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-700 font-mono">
                  #{q.number}
                </span>
                {hasKey ? (
                  <span className="text-[10px] bg-emerald-600 text-white font-bold px-1.5 py-0.5 rounded flex items-center gap-0.5">
                    <Check className="w-3 h-3" />
                    {optionsList[q.correctOptionIndex!]}
                  </span>
                ) : (
                  <span className="text-[10px] text-amber-600 font-medium">
                    Sin clave
                  </span>
                )}
              </div>

              {/* Option Selector Buttons */}
              <div className="flex items-center gap-1">
                {(q.options && q.options.length > 0 ? q.options : optionsList.map(l => ({ letter: l }))).map((opt, optIdx) => {
                  const letter = opt.letter;
                  const isSelected = q.correctOptionIndex === optIdx;

                  return (
                    <button
                      key={letter}
                      onClick={() => onKeyChange(qIdx, isSelected ? null : optIdx)}
                      className={`flex-1 py-1 rounded font-bold font-mono text-center transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-emerald-600 text-white shadow-sm ring-2 ring-emerald-400'
                          : 'bg-white border border-slate-200 text-slate-600 hover:border-emerald-400 hover:bg-emerald-50'
                      }`}
                    >
                      {letter}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal for Pasting Keys Text */}
      {showPasteModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center gap-2 text-slate-800">
              <Clipboard className="w-5 h-5 text-blue-600" />
              <h3 className="text-lg font-bold">Pegar Lista de Claves en Texto</h3>
            </div>

            <p className="text-xs text-slate-500">
              Pega la lista de respuestas escritas en texto (por ejemplo: <code className="bg-slate-100 px-1 py-0.5 rounded text-blue-600">1-A 2-B 3-C ... 200-E</code> o una lista continua de letras <code className="bg-slate-100 px-1 py-0.5 rounded text-blue-600">A, B, C, D, E...</code>).
            </p>

            <textarea
              value={pastedText}
              onChange={(e) => setPastedText(e.target.value)}
              placeholder="Ejemplo:&#10;1-A 2-B 3-C 4-D 5-E&#10;o simplemente:&#10;A B C D E A B C D E..."
              className="w-full h-40 p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />

            {pasteNotice && (
              <div className="text-xs bg-blue-50 text-blue-700 p-2.5 rounded-xl border border-blue-200 font-medium">
                {pasteNotice}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => {
                  setShowPasteModal(false);
                  setPasteNotice(null);
                }}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition"
              >
                Cancelar
              </button>

              <button
                onClick={handleApplyPastedKeys}
                className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md transition flex items-center gap-1.5"
              >
                <Sparkles className="w-4 h-4" />
                <span>Procesar y Aplicar</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
