import React, { useState, useRef } from 'react';
import { Upload, CheckCircle2, Loader2, ArrowLeft, Award, RefreshCw, Key, ShieldCheck } from 'lucide-react';
import { Question } from '../types';
import { parseKeysPDF } from '../utils/pdfParser';
import { KeyMatrixEditor } from './KeyMatrixEditor';

interface Step2UploadKeysProps {
  questions: Question[];
  onKeysUpdated: (updatedQuestions: Question[]) => void;
  onPrevStep: () => void;
  onCalculateResults: () => void;
  onGoToQuiz?: () => void;
}

export const Step2UploadKeys: React.FC<Step2UploadKeysProps> = ({
  questions,
  onKeysUpdated,
  onPrevStep,
  onCalculateResults,
  onGoToQuiz,
}) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const keysCount = questions.filter(
    (q) => q.correctOptionIndex !== null && q.correctOptionIndex !== undefined
  ).length;

  const handleFile = async (file: File) => {
    if (!file || file.type !== 'application/pdf') {
      setStatusMessage('Por favor selecciona un archivo PDF válido con las claves.');
      return;
    }

    setIsProcessing(true);
    setStatusMessage('Analizando PDF del Solucionario: Escaneando alternativas en color verde...');

    try {
      const { updatedQuestions, keyDetections } = await parseKeysPDF(file, questions);
      
      const detectedCount = keyDetections.filter((k) => k.hasGreenHighlight).length;
      onKeysUpdated(updatedQuestions);

      if (detectedCount > 0) {
        setStatusMessage(`¡Éxito! Se detectaron automáticamente ${detectedCount} claves en color verde del solucionario.`);
      } else {
        setStatusMessage('No se detectaron resaltados en verde en el PDF. Puedes ingresar o ajustar las claves manualmente en la matriz a continuación.');
      }
    } catch (err: any) {
      console.error(err);
      setStatusMessage('Error al analizar las claves del PDF: ' + (err.message || 'Error de lectura'));
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleManualKeyChange = (questionIndex: number, optionIndex: number | null) => {
    const copy = JSON.parse(JSON.stringify(questions)) as Question[];
    copy[questionIndex].correctOptionIndex = optionIndex;
    onKeysUpdated(copy);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Intro Banner */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200/80">
        <div className="flex items-start gap-4">
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-800">
              Paso Final: Solucionario y Matriz de Claves
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Sube el PDF del Solucionario o completa/corrige las claves en la matriz para tener la certeza total de tu nota final.
            </p>
          </div>
        </div>
      </div>

      {/* Drop Zone for PDF 2 / Solucionario */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`bg-white border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all ${
          dragActive
            ? 'border-emerald-500 bg-emerald-50/50 scale-[0.99]'
            : keysCount > 0
            ? 'border-emerald-400 bg-emerald-50/20'
            : 'border-slate-300 hover:border-emerald-400 hover:bg-slate-50/80'
        }`}
      >
        <input
          type="file"
          ref={fileInputRef}
          onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
          accept="application/pdf"
          className="hidden"
        />

        {isProcessing ? (
          <div className="py-8 flex flex-col items-center justify-center space-y-3">
            <Loader2 className="w-10 h-10 text-emerald-600 animate-spin" />
            <p className="text-sm font-semibold text-slate-700">
              Procesando Solucionario y detectando alternativas verdes...
            </p>
            <p className="text-xs text-slate-500">Mapeando coordenadas y colores del PDF.</p>
          </div>
        ) : keysCount > 0 ? (
          <div className="py-4 flex flex-col items-center justify-center space-y-2">
            <div className="p-3 bg-emerald-100 text-emerald-600 rounded-full">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <p className="text-lg font-bold text-emerald-800">
              ¡Claves Vinculadas ({keysCount} de {questions.length} preguntas)!
            </p>
            <p className="text-xs text-slate-500">
              Haz clic si deseas subir otro PDF de solucionario o revisa la matriz a continuación.
            </p>
          </div>
        ) : (
          <div className="py-6 flex flex-col items-center justify-center space-y-3">
            <div className="p-4 bg-emerald-50 text-emerald-600 rounded-full">
              <Upload className="w-8 h-8" />
            </div>
            <div>
              <p className="text-base font-semibold text-slate-800">
                Sube aquí el PDF del Solucionario / Claves del Examen
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Las opciones en verde o listados de claves serán mapeados automáticamente.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Status or warning */}
      {statusMessage && (
        <div className="bg-slate-800 text-emerald-400 p-3.5 rounded-xl text-xs font-mono border border-slate-700 flex items-center gap-2">
          <RefreshCw className="w-4 h-4 shrink-0 text-emerald-400" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Key Matrix Editor */}
      <KeyMatrixEditor
        questions={questions}
        onKeyChange={handleManualKeyChange}
      />

      {/* Action Controls */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200/80 flex flex-col sm:flex-row items-center justify-between gap-4">
        <button
          onClick={onPrevStep}
          className="w-full sm:w-auto flex items-center justify-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold px-5 py-3 rounded-xl text-xs transition cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Volver al Examen</span>
        </button>

        <button
          onClick={onCalculateResults}
          className="w-full sm:w-auto flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-8 py-3.5 rounded-xl shadow-lg shadow-emerald-600/20 transition text-sm cursor-pointer"
        >
          <Award className="w-5 h-5" />
          <span>Calcular Nota Final y Ver Resultados</span>
        </button>
      </div>
    </div>
  );
};
