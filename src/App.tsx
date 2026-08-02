import React, { useState } from 'react';
import { Question, ExamMode } from './types';
import { Header } from './components/Header';
import { Step1UploadQuestions } from './components/Step1UploadQuestions';
import { Step2UploadKeys } from './components/Step2UploadKeys';
import { QuizScreen } from './components/QuizScreen';
import { ResultsScreen } from './components/ResultsScreen';

export default function App() {
  const [currentStep, setCurrentStep] = useState<
    'upload-questions' | 'upload-keys' | 'quiz' | 'results'
  >('upload-questions');

  const [questions, setQuestions] = useState<Question[]>([]);
  const [examMode, setExamMode] = useState<ExamMode>('exam');
  const [userAnswers, setUserAnswers] = useState<(number | null)[]>([]);

  const handleQuestionsLoaded = (loadedQuestions: Question[]) => {
    setQuestions(loadedQuestions);
    setUserAnswers(new Array(loadedQuestions.length).fill(null));
  };

  const handleKeysUpdated = (updatedQuestions: Question[]) => {
    setQuestions(updatedQuestions);
  };

  const handleStartExam = (mode: ExamMode) => {
    setExamMode(mode);
    setCurrentStep('quiz');
  };

  const handleAnswerSelect = (questionIndex: number, optionIndex: number) => {
    setUserAnswers((prev) => {
      const copy = [...prev];
      copy[questionIndex] = optionIndex;
      return copy;
    });
  };

  const handleFinishQuiz = () => {
    // Direct user to Solucionario / Key Verification step after completing quiz
    setCurrentStep('upload-keys');
  };

  const handleCalculateResults = () => {
    setCurrentStep('results');
  };

  const [showResetModal, setShowResetModal] = useState(false);

  const handleReset = () => {
    if (questions.length === 0) {
      setQuestions([]);
      setUserAnswers([]);
      setCurrentStep('upload-questions');
    } else {
      setShowResetModal(true);
    }
  };

  const confirmReset = () => {
    setQuestions([]);
    setUserAnswers([]);
    setCurrentStep('upload-questions');
    setShowResetModal(false);
  };

  const keysCount = questions.filter(
    (q) => q.correctOptionIndex !== null && q.correctOptionIndex !== undefined
  ).length;

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800 flex flex-col font-sans antialiased">
      <Header
        currentStep={currentStep}
        questionsCount={questions.length}
        keysCount={keysCount}
        onReset={handleReset}
      />

      <main className="flex-1 p-4 sm:p-6 md:p-8">
        {currentStep === 'upload-questions' && (
          <Step1UploadQuestions
            questions={questions}
            onQuestionsLoaded={handleQuestionsLoaded}
            onStartExam={handleStartExam}
            onOptionalUploadKeys={() => setCurrentStep('upload-keys')}
          />
        )}

        {currentStep === 'quiz' && (
          <QuizScreen
            questions={questions}
            mode={examMode}
            userAnswers={userAnswers}
            onAnswerSelect={handleAnswerSelect}
            onFinish={handleFinishQuiz}
          />
        )}

        {currentStep === 'upload-keys' && (
          <Step2UploadKeys
            questions={questions}
            onKeysUpdated={handleKeysUpdated}
            onPrevStep={() => (userAnswers.some(a => a !== null) ? setCurrentStep('quiz') : setCurrentStep('upload-questions'))}
            onCalculateResults={handleCalculateResults}
            onGoToQuiz={() => setCurrentStep('quiz')}
          />
        )}

        {currentStep === 'results' && (
          <ResultsScreen
            questions={questions}
            userAnswers={userAnswers}
            onReset={handleReset}
            onEditKeys={() => setCurrentStep('upload-keys')}
            onRetakeQuiz={() => setCurrentStep('quiz')}
          />
        )}
      </main>

      {showResetModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <h3 className="text-lg font-bold text-slate-800">¿Reiniciar Examen?</h3>
            <p className="text-xs text-slate-600">
              Se borrarán las preguntas cargadas y las respuestas seleccionadas para iniciar una nueva sesión.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setShowResetModal(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition"
              >
                Cancelar
              </button>
              <button
                onClick={confirmReset}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold shadow-md transition"
              >
                Sí, Reiniciar
              </button>
            </div>
          </div>
        </div>
      )}

      <footer className="bg-slate-900 text-slate-400 text-center py-4 text-xs border-t border-slate-800">
        <p className="font-medium">
          Simulador Pro PDF — Sistema de Cotejo de Claves en Verde | By: <span className="text-slate-200">M. Talledo</span>
        </p>
      </footer>
    </div>
  );
}
