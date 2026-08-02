import React, { useState, useRef } from 'react';
import { Upload, FileText, CheckCircle, ArrowRight, Loader2, Sparkles, Clipboard, Layers, Play, Key, Eye } from 'lucide-react';
import { Question, ExamMode } from '../types';
import { parseQuestionsPDF, processExtractedText } from '../utils/pdfParser';

interface Step1UploadQuestionsProps {
  questions: Question[];
  onQuestionsLoaded: (questions: Question[]) => void;
  onStartExam: (mode: ExamMode) => void;
  onOptionalUploadKeys: () => void;
}

export const Step1UploadQuestions: React.FC<Step1UploadQuestionsProps> = ({
  questions,
  onQuestionsLoaded,
  onStartExam,
  onOptionalUploadKeys,
}) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [showPasteModal, setShowPasteModal] = useState(false);
  const [pastedText, setPastedText] = useState('');
  const [selectedMode, setSelectedMode] = useState<ExamMode>('exam');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File) => {
    if (!file || file.type !== 'application/pdf') {
      setErrorMsg('Por favor selecciona un archivo PDF válido.');
      return;
    }

    setErrorMsg(null);
    setIsProcessing(true);

    try {
      const extracted = await parseQuestionsPDF(file);
      if (extracted.length === 0) {
        setErrorMsg('No se detectaron preguntas en el PDF. Si es una imagen escaneada, puedes usar el botón "Pegar Texto del Examen" abajo.');
      } else {
        onQuestionsLoaded(extracted);
      }
    } catch (err: any) {
      console.error(err);
      setErrorMsg('Error al procesar el archivo PDF: ' + (err.message || 'Formato no soportado'));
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

  const handleSetTargetCount = (targetCount: number) => {
    const currentMap = new Map<number, Question>();
    questions.forEach((q) => currentMap.set(q.number, q));

    const newList: Question[] = [];
    for (let i = 1; i <= targetCount; i++) {
      if (currentMap.has(i)) {
        newList.push(currentMap.get(i)!);
      } else {
        newList.push({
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

    onQuestionsLoaded(newList);
  };

  const handleProcessPastedText = () => {
    if (!pastedText.trim()) return;

    const extracted = processExtractedText(pastedText);
    if (extracted.length > 0) {
      onQuestionsLoaded(extracted);
      setShowPasteModal(false);
      setPastedText('');
      setErrorMsg(null);
    } else {
      // Create questions 1 to 200 automatically if raw text couldn't be parsed
      handleSetTargetCount(200);
      setShowPasteModal(false);
      setPastedText('');
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Introduction Banner */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200/80">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-800">
                Paso 1: Carga el PDF de Preguntas del Examen
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Sube el archivo PDF que contiene las preguntas (hasta 200 preguntas).
              </p>
            </div>
          </div>

          <button
            onClick={() => setShowPasteModal(true)}
            className="text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold px-3.5 py-2 rounded-xl border border-slate-300 transition flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <Clipboard className="w-4 h-4 text-blue-600" />
            <span>Pegar Texto / Opciones</span>
          </button>
        </div>
      </div>

      {/* Drop Zone */}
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
            ? 'border-blue-500 bg-blue-50/50 scale-[0.99]'
            : questions.length > 0
            ? 'border-emerald-400 bg-emerald-50/20'
            : 'border-slate-300 hover:border-blue-400 hover:bg-slate-50/80'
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
            <Loader2 className="w-10 h-10 text-blue-600 animate-spin" />
            <p className="text-sm font-semibold text-slate-700">
              Extrayendo hasta 200 preguntas del PDF 1...
            </p>
            <p className="text-xs text-slate-500">Analizando diseño por columnas y orden secuencial.</p>
          </div>
        ) : questions.length > 0 ? (
          <div className="py-4 flex flex-col items-center justify-center space-y-2">
            <div className="p-3 bg-emerald-100 text-emerald-600 rounded-full">
              <CheckCircle className="w-8 h-8" />
            </div>
            <p className="text-lg font-bold text-emerald-800">
              ¡{questions.length} Preguntas Listas!
            </p>
            <p className="text-xs text-slate-500">
              Haz clic para reemplazar el PDF o ajusta el total de preguntas abajo.
            </p>
          </div>
        ) : (
          <div className="py-6 flex flex-col items-center justify-center space-y-3">
            <div className="p-4 bg-blue-50 text-blue-600 rounded-full">
              <Upload className="w-8 h-8" />
            </div>
            <div>
              <p className="text-base font-semibold text-slate-800">
                Arrastra aquí el PDF del Examen o haz clic para seleccionar
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Soporta PDFs de 1 a 200+ preguntas (formatos 1., 1.-, 1), Pregunta 1, etc.)
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Quick Count Preset Toolbar */}
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200/80 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 text-slate-700 font-medium">
          <Layers className="w-4 h-4 text-blue-600" />
          <span>Ajustar total de preguntas del examen:</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {[50, 100, 150, 200].map((count) => (
            <button
              key={count}
              onClick={() => handleSetTargetCount(count)}
              className={`px-3 py-1.5 rounded-xl font-bold transition cursor-pointer ${
                questions.length === count
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
              }`}
            >
              Fijar {count} Preguntas
            </button>
          ))}
        </div>
      </div>

      {/* Error Message */}
      {errorMsg && (
        <div className="bg-red-50 text-red-700 p-4 rounded-xl text-sm border border-red-200">
          {errorMsg}
        </div>
      )}

      {/* Questions Preview */}
      {questions.length > 0 && (() => {
        const detectedKeysCount = questions.filter(q => q.correctOptionIndex !== null && q.correctOptionIndex !== undefined).length;
        return (
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200/80 space-y-4">
            <div className="flex items-center justify-between border-b pb-3 border-slate-100 flex-wrap gap-2">
              <h3 className="font-semibold text-slate-800 flex items-center gap-2">
                <FileText className="w-4 h-4 text-blue-600" />
                Vista Previa de Preguntas ({questions.length})
              </h3>
              <div className="flex items-center gap-2">
                <span className="text-xs text-blue-600 bg-blue-50 px-2.5 py-1 rounded-full font-medium border border-blue-200">
                  {questions.length} Preguntas Listas
                </span>
                {detectedKeysCount > 0 && (
                  <span className="text-xs text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded-full font-bold border border-emerald-300 animate-pulse">
                    ✓ {detectedKeysCount} Claves Verde Detectadas
                  </span>
                )}
              </div>
            </div>

            <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
              {questions.slice(0, 4).map((q, index) => (
                <div key={`preview-q-${index}-${q.id}`} className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs">
                  <p className="font-semibold text-slate-800">
                    #{q.number} {q.title}
                  </p>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {q.options.map((opt, optIdx) => (
                      <span
                        key={`preview-opt-${opt.letter}-${optIdx}`}
                        className="px-2 py-1 rounded border font-mono bg-white border-slate-200 text-slate-700"
                      >
                        <strong className="text-blue-600">
                          {opt.letter})
                        </strong>{' '}
                        {opt.text}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
              {questions.length > 4 && (
                <p className="text-center text-xs text-slate-400 italic">
                  ...y {questions.length - 4} preguntas más (Total: {questions.length}).
                </p>
              )}
            </div>

            <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-2 text-xs text-slate-600">
                <span className="font-medium">Modo:</span>
                <button
                  onClick={() => setSelectedMode('exam')}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition ${
                    selectedMode === 'exam'
                      ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 border-slate-200'
                  }`}
                >
                  Simulacro Real (Sin Claves)
                </button>
                <button
                  onClick={() => setSelectedMode('practice')}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition ${
                    selectedMode === 'practice'
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 border-slate-200'
                  }`}
                >
                  Modo Práctica
                </button>
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                <button
                  onClick={onOptionalUploadKeys}
                  className="flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold px-4 py-2.5 rounded-xl border border-slate-300 transition text-xs cursor-pointer"
                  title="Si deseas cargar el solucionario antes de responder"
                >
                  <Key className="w-3.5 h-3.5 text-amber-600" />
                  <span>Cargar Solucionario Primero</span>
                </button>

                <button
                  onClick={() => onStartExam(selectedMode)}
                  className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-6 py-2.5 rounded-xl shadow-lg shadow-emerald-600/20 transition text-xs cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Comenzar Simulacro ({questions.length} Preguntas)</span>
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Paste Modal */}
      {showPasteModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center gap-2 text-slate-800">
              <Clipboard className="w-5 h-5 text-blue-600" />
              <h3 className="text-lg font-bold">Pegar Texto del Examen</h3>
            </div>

            <p className="text-xs text-slate-500">
              Pega aquí el texto extraído del examen (por ejemplo de un archivo PDF copiado directamente o Word) para procesar las 200 preguntas automáticamente.
            </p>

            <textarea
              value={pastedText}
              onChange={(e) => setPastedText(e.target.value)}
              placeholder="Pega aquí el texto del examen con las preguntas y alternativas..."
              className="w-full h-44 p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />

            <div className="flex items-center justify-between pt-2">
              <button
                onClick={() => handleSetTargetCount(200)}
                className="text-xs text-blue-600 hover:underline font-semibold"
              >
                o Generar 200 Preguntas vacías
              </button>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowPasteModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleProcessPastedText}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md transition"
                >
                  Procesar Texto
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
