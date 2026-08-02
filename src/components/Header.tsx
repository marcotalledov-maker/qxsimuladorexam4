import React from 'react';
import { FileText, CheckCircle2, Award, RotateCcw } from 'lucide-react';

interface HeaderProps {
  currentStep: 'upload-questions' | 'upload-keys' | 'quiz' | 'results';
  questionsCount: number;
  keysCount: number;
  onReset: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentStep,
  questionsCount,
  keysCount,
  onReset,
}) => {
  return (
    <header className="bg-slate-900 text-white border-b border-slate-800 shadow-md">
      <div className="max-w-6xl mx-auto px-4 py-4 flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-blue-600 rounded-xl text-white shadow-lg shadow-blue-500/20">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
              Simulador Pro PDF
              <span className="text-xs bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded-full font-medium">
                Cotejo de Claves (Verde)
              </span>
            </h1>
            <p className="text-xs text-slate-400 font-medium">
              By: <span className="text-slate-200 font-semibold">M. Talledo</span>
            </p>
          </div>
        </div>

        {/* Steps Breadcrumb */}
        <div className="flex items-center gap-1.5 bg-slate-800/80 p-1.5 rounded-xl border border-slate-700/60 text-xs font-medium overflow-x-auto">
          <div
            className={`flex items-center gap-1 px-2.5 py-1 rounded-lg transition-all shrink-0 ${
              currentStep === 'upload-questions'
                ? 'bg-blue-600 text-white font-semibold'
                : questionsCount > 0
                ? 'text-emerald-400 bg-emerald-500/10'
                : 'text-slate-400'
            }`}
          >
            <span className="w-4 h-4 rounded-full bg-slate-700 flex items-center justify-center text-[10px]">
              1
            </span>
            <span>Examen PDF</span>
            {questionsCount > 0 && (
              <span className="bg-emerald-500/20 text-emerald-300 text-[10px] px-1.5 py-0.2 rounded font-mono">
                {questionsCount}
              </span>
            )}
          </div>

          <span className="text-slate-600">→</span>

          <div
            className={`flex items-center gap-1 px-2.5 py-1 rounded-lg transition-all shrink-0 ${
              currentStep === 'quiz'
                ? 'bg-blue-600 text-white font-semibold'
                : 'text-slate-400'
            }`}
          >
            <span className="w-4 h-4 rounded-full bg-slate-700 flex items-center justify-center text-[10px]">
              2
            </span>
            <span>Rendir Simulacro</span>
          </div>

          <span className="text-slate-600">→</span>

          <div
            className={`flex items-center gap-1 px-2.5 py-1 rounded-lg transition-all shrink-0 ${
              currentStep === 'upload-keys'
                ? 'bg-blue-600 text-white font-semibold'
                : keysCount > 0
                ? 'text-emerald-400 bg-emerald-500/10'
                : 'text-slate-400'
            }`}
          >
            <span className="w-4 h-4 rounded-full bg-slate-700 flex items-center justify-center text-[10px]">
              3
            </span>
            <span>Solucionario</span>
            {keysCount > 0 && (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            )}
          </div>

          <span className="text-slate-600">→</span>

          <div
            className={`flex items-center gap-1 px-2.5 py-1 rounded-lg transition-all shrink-0 ${
              currentStep === 'results'
                ? 'bg-blue-600 text-white font-semibold'
                : 'text-slate-400'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            <span>Nota Final</span>
          </div>
        </div>

        {/* Action button */}
        {(questionsCount > 0 || currentStep !== 'upload-questions') && (
          <button
            onClick={onReset}
            className="flex items-center gap-1.5 text-xs text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 px-3 py-2 rounded-lg border border-slate-700 transition"
            title="Cargar nuevo examen"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reiniciar</span>
          </button>
        )}
      </div>
    </header>
  );
};
