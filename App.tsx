import React, { useState, useCallback, useEffect, useRef } from 'react';
import { GameState, QuizQuestion, Difficulty } from './types';
import { generateQuiz } from './services/geminiService';
import { Header } from './components/Header';
import { Button } from './components/Button';
import { 
  Brain, 
  CheckCircle2, 
  XCircle, 
  Trophy, 
  AlertCircle, 
  Loader2, 
  ArrowRight,
  History,
  FlaskConical,
  Globe2,
  Clapperboard,
  Medal,
  Laptop,
  Music,
  PenTool,
  Timer,
  Clock,
  Share2
} from 'lucide-react';
import { Helmet } from 'react-helmet-async';
import { initGA, logPageView, logEvent } from './utils/analytics';

// Define available categories
const CATEGORIES = [
  { id: 'general', label: '일반 상식', topic: 'general knowledge', icon: Brain },
  { id: 'history', label: '역사', topic: 'history', icon: History },
  { id: 'science', label: '과학', topic: 'science', icon: FlaskConical },
  { id: 'geography', label: '세계 지리', topic: 'geography', icon: Globe2 },
  { id: 'culture', label: '영화/드라마', topic: 'movies and tv shows', icon: Clapperboard },
  { id: 'music', label: '음악/K-POP', topic: 'music and k-pop', icon: Music },
  { id: 'sports', label: '스포츠', topic: 'sports', icon: Medal },
  { id: 'tech', label: 'IT/기술', topic: 'technology and computers', icon: Laptop },
  { id: 'custom', label: '직접 입력', topic: '', icon: PenTool },
];

const TIME_LIMIT = 20; // Seconds per question

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>(GameState.START);
  const [difficulty, setDifficulty] = useState<Difficulty>(Difficulty.NORMAL);
  const [selectedCategory, setSelectedCategory] = useState(CATEGORIES[0]);
  const [customTopic, setCustomTopic] = useState("");
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [isAnswerChecked, setIsAnswerChecked] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState("AI가 문제를 생각하고 있습니다...");
  const [timeLeft, setTimeLeft] = useState(TIME_LIMIT);

  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    initGA();
    logPageView();
  }, []);

  // Timer Logic
  useEffect(() => {
    if (gameState === GameState.PLAYING && !isAnswerChecked && timeLeft > 0) {
      timerRef.current = setTimeout(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (timeLeft === 0 && !isAnswerChecked) {
      handleTimeUp();
    }

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [gameState, isAnswerChecked, timeLeft]);

  const handleTimeUp = () => {
    setIsAnswerChecked(true);
    setSelectedAnswer(null); // No answer selected
  };

  const handleStartGame = useCallback(async () => {
    const topic = selectedCategory.id === 'custom' ? customTopic : selectedCategory.topic;
    
    if (!topic.trim()) {
      alert("주제를 입력해주세요!");
      return;
    }

    setGameState(GameState.LOADING);
    setScore(0);
    setCurrentQuestionIndex(0);
    setSelectedAnswer(null);
    setIsAnswerChecked(false);
    setTimeLeft(TIME_LIMIT);
    
    const label = selectedCategory.id === 'custom' ? customTopic : selectedCategory.label;

    // Rotate loading messages for UX
    const messages = [
      `${label} 백과사전을 펼치는 중...`,
      "재미있는 문제를 고르는 중...",
      "난이도를 조절하는 중...",
      "문제를 생성하고 있습니다..."
    ];
    let msgIndex = 0;
    const msgInterval = setInterval(() => {
      msgIndex = (msgIndex + 1) % messages.length;
      setLoadingMessage(messages[msgIndex]);
    }, 1500);

    try {
      const generatedQuestions = await generateQuiz(difficulty, topic);
      setQuestions(generatedQuestions);
      setGameState(GameState.PLAYING);
    } catch (error) {
      console.error(error);
      setGameState(GameState.ERROR);
    } finally {
      clearInterval(msgInterval);
    }
  }, [difficulty, selectedCategory, customTopic]);

  const handleAnswerSelect = (index: number) => {
    if (isAnswerChecked) return;
    setSelectedAnswer(index);
  };

  const handleSubmitAnswer = () => {
    if (selectedAnswer === null) return;
    
    setIsAnswerChecked(true);
    if (selectedAnswer === questions[currentQuestionIndex].correctAnswerIndex) {
      setScore(prev => prev + 1);
    }
  };

  const handleNextQuestion = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
      setSelectedAnswer(null);
      setIsAnswerChecked(false);
      setTimeLeft(TIME_LIMIT);
    } else {
      setGameState(GameState.FINISHED);
    }
  };

  const renderStartScreen = () => (
    <div className="flex flex-col items-center text-center space-y-8 max-w-2xl w-full animate-fade-in">
      <Helmet>
        <title>AI 상식 퀴즈 마스터 - 나만의 퀴즈 만들기</title>
      </Helmet>
      <div className="bg-white p-6 md:p-8 rounded-3xl shadow-xl border border-indigo-50 w-full">
        <div className="w-16 h-16 bg-indigo-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <selectedCategory.icon className="w-8 h-8 text-indigo-600" />
        </div>
        <h2 className="text-2xl font-bold text-slate-800 mb-2">퀴즈 주제를 선택하세요</h2>
        <p className="text-slate-500 mb-8">AI가 선택한 주제로 즉석에서 퀴즈를 만들어드립니다.</p>
        
        {/* Category Selection */}
        <div className="mb-8 text-left">
          <label className="block text-sm font-semibold text-slate-700 mb-3">주제</label>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-3 gap-3">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat)}
                className={`flex flex-col items-center justify-center p-3 rounded-xl text-sm font-medium transition-all duration-200 border-2 ${
                  selectedCategory.id === cat.id
                    ? 'bg-indigo-50 border-indigo-500 text-indigo-700 shadow-sm'
                    : 'bg-white border-slate-100 text-slate-600 hover:border-indigo-200 hover:bg-slate-50'
                }`}
              >
                <cat.icon className={`w-6 h-6 mb-2 ${selectedCategory.id === cat.id ? 'text-indigo-600' : 'text-slate-400'}`} />
                {cat.label}
              </button>
            ))}
          </div>
          
          {selectedCategory.id === 'custom' && (
             <div className="mt-4 animate-slide-up">
                <label className="block text-xs text-slate-500 mb-1 ml-1">원하는 주제를 입력하세요</label>
                <input 
                  type="text"
                  value={customTopic}
                  onChange={(e) => setCustomTopic(e.target.value)}
                  placeholder="예: 포켓몬, 커피의 역사, 2000년대 발라드..."
                  className="w-full px-4 py-3 rounded-xl border-2 border-indigo-200 focus:border-indigo-500 focus:ring focus:ring-indigo-200 focus:ring-opacity-50 outline-none transition-all"
                  autoFocus
                />
             </div>
          )}
        </div>

        {/* Difficulty Selection */}
        <div className="mb-8 text-left">
          <label className="block text-sm font-semibold text-slate-700 mb-3">난이도</label>
          <div className="grid grid-cols-3 gap-3">
            {Object.values(Difficulty).map((diff) => (
              <button
                key={diff}
                onClick={() => setDifficulty(diff)}
                className={`py-2 px-4 rounded-lg text-sm font-medium transition-all duration-200 transform active:scale-95 ${
                  difficulty === diff
                    ? 'bg-slate-800 text-white shadow-md scale-105'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {diff}
              </button>
            ))}
          </div>
        </div>

        <Button 
          onClick={handleStartGame} 
          fullWidth 
          size="lg"
          disabled={selectedCategory.id === 'custom' && !customTopic.trim()}
        >
          퀴즈 시작하기
        </Button>
      </div>
    </div>
  );

  const renderLoadingScreen = () => (
    <div className="flex flex-col items-center justify-center space-y-6 text-center p-8 animate-fade-in">
      <div className="relative">
        <div className="absolute inset-0 bg-indigo-200 rounded-full blur-xl opacity-50 animate-pulse"></div>
        <Loader2 className="w-16 h-16 text-indigo-600 animate-spin relative z-10" />
      </div>
      <h3 className="text-xl font-semibold text-slate-800">{loadingMessage}</h3>
      <p className="text-slate-400 text-sm">
        Gemini 2.5가 <span className="font-bold text-indigo-500">
          {selectedCategory.id === 'custom' ? customTopic : selectedCategory.label}
        </span> 문제를 만드는 중...
      </p>
    </div>
  );

  const renderQuizScreen = () => {
    const currentQuestion = questions[currentQuestionIndex];
    const isLastQuestion = currentQuestionIndex === questions.length - 1;
    
    // Timer Color Logic
    let timerColor = "bg-green-500";
    if (timeLeft <= 5) timerColor = "bg-red-500";
    else if (timeLeft <= 10) timerColor = "bg-yellow-500";

    return (
      <div className="w-full max-w-xl animate-slide-up">
        <Helmet>
          <title>{selectedCategory.label} 퀴즈 푸는 중 - AI 상식 퀴즈 마스터</title>
        </Helmet>
        {/* Header Info */}
        <div className="flex justify-between items-center mb-4">
           <span className="flex items-center gap-2 text-sm font-medium text-slate-500">
             <selectedCategory.icon className="w-4 h-4" />
             <span className="truncate max-w-[150px]">
               {selectedCategory.id === 'custom' ? customTopic : selectedCategory.label}
             </span>
          </span>
          <div className="flex items-center gap-3">
             <div className="flex items-center gap-1 text-sm font-bold text-slate-600 bg-slate-100 px-3 py-1 rounded-full">
               <Clock className="w-3.5 h-3.5" />
               <span className={timeLeft <= 5 ? "text-red-500" : ""}>{timeLeft}초</span>
             </div>
             <span className="bg-indigo-100 text-indigo-700 px-3 py-1 rounded-full text-xs font-bold">
              {difficulty}
            </span>
          </div>
        </div>

        {/* Progress Bar (Questions) */}
        <div className="w-full bg-slate-200 h-2 rounded-full mb-6 overflow-hidden">
          <div 
            className="bg-indigo-500 h-full transition-all duration-500 ease-out rounded-full"
            style={{ width: `${((currentQuestionIndex + 1) / questions.length) * 100}%` }}
          />
        </div>

        {/* Timer Bar */}
        <div className="w-full h-1 bg-slate-100 rounded-full mb-6 overflow-hidden">
             <div 
              className={`h-full transition-all duration-1000 linear ${timerColor}`}
              style={{ width: `${(timeLeft / TIME_LIMIT) * 100}%` }}
             />
        </div>

        <div className="bg-white p-6 md:p-8 rounded-3xl shadow-lg border border-slate-100 mb-6 transition-all duration-300">
          <h3 className="text-xl md:text-2xl font-bold text-slate-800 leading-relaxed mb-8">
            {currentQuestion.question}
          </h3>

          <div className="space-y-3">
            {currentQuestion.options.map((option, idx) => {
              const isSelected = selectedAnswer === idx;
              const isCorrect = idx === currentQuestion.correctAnswerIndex;
              
              let optionBaseClass = "w-full p-4 rounded-xl text-left transition-all duration-300 flex items-center justify-between group border-2 relative overflow-hidden";
              let stateClass = "border-slate-100 hover:border-indigo-200 bg-white text-slate-700 hover:bg-slate-50";
              let animationClass = "";
              
              if (isSelected && !isAnswerChecked) {
                stateClass = "border-indigo-500 bg-indigo-50 text-indigo-700 shadow-md scale-[1.02] ring-1 ring-indigo-200";
              }
              
              if (isAnswerChecked) {
                if (isCorrect) {
                  stateClass = "border-green-500 bg-green-50 text-green-700 font-medium shadow-md ring-1 ring-green-200";
                } else if (isSelected) {
                  stateClass = "border-red-500 bg-red-50 text-red-700 shadow-sm";
                  animationClass = "animate-shake";
                } else {
                  stateClass = "border-slate-100 opacity-50 grayscale-[0.5]";
                }
              }

              return (
                <button
                  key={idx}
                  onClick={() => handleAnswerSelect(idx)}
                  disabled={isAnswerChecked}
                  className={`${optionBaseClass} ${stateClass} ${animationClass}`}
                >
                  <span className="z-10 relative font-medium">{option}</span>
                  {isAnswerChecked && isCorrect && (
                    <CheckCircle2 className="w-5 h-5 text-green-600 animate-pop-in z-10" />
                  )}
                  {isAnswerChecked && isSelected && !isCorrect && (
                    <XCircle className="w-5 h-5 text-red-600 animate-pop-in z-10" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {isAnswerChecked && (
          <div className="bg-slate-800 text-slate-100 p-6 rounded-2xl mb-6 animate-pop-in shadow-xl border border-slate-700 transform origin-bottom">
            <h4 className="font-bold text-lg mb-2 flex items-center gap-2">
              {timeLeft === 0 && selectedAnswer === null ? (
                <>
                  <span className="text-2xl">⏰</span> 시간 초과!
                </>
              ) : selectedAnswer === currentQuestion.correctAnswerIndex ? (
                <>
                  <span className="text-2xl">🎉</span> 정답입니다!
                </>
              ) : (
                <>
                  <span className="text-2xl">😅</span> 아쉽네요.
                </>
              )}
            </h4>
            <p className="text-slate-300 leading-relaxed text-sm md:text-base pl-1">
              {currentQuestion.explanation}
            </p>
          </div>
        )}

        <div className="flex gap-4">
          {!isAnswerChecked ? (
            <Button 
              fullWidth 
              onClick={handleSubmitAnswer} 
              disabled={selectedAnswer === null}
              className="shadow-lg shadow-indigo-200"
            >
              정답 확인하기
            </Button>
          ) : (
            <Button 
              fullWidth 
              onClick={handleNextQuestion}
              className="flex items-center justify-center gap-2 animate-pop-in"
            >
              {isLastQuestion ? '결과 보기' : '다음 문제'}
              <ArrowRight className="w-4 h-4" />
            </Button>
          )}
        </div>
      </div>
    );
  };

  const renderFinishedScreen = () => {
    const percentage = Math.round((score / questions.length) * 100);
    let message = "";
    let icon = <Trophy className="w-16 h-16 text-yellow-500 animate-bounce" />;
    
    if (percentage === 100) message = `${selectedCategory.label === '직접 입력' ? customTopic : selectedCategory.label}의 마스터시군요!`;
    else if (percentage >= 80) message = "훌륭해요! 꽤 많은 것을 알고 계시네요.";
    else if (percentage >= 60) message = "잘했습니다! 평균 이상이시네요.";
    else message = "수고하셨습니다! 새로운 지식을 얻어가세요.";

    return (
      <div className="flex flex-col items-center text-center max-w-md w-full animate-pop-in">
        <Helmet>
          <title>퀴즈 결과 - AI 상식 퀴즈 마스터</title>
        </Helmet>
        <div className="bg-white p-8 rounded-3xl shadow-xl border border-indigo-50 w-full">
          <div className="mb-6 flex justify-center">
            <div className="bg-yellow-50 p-6 rounded-full ring-4 ring-yellow-100 shadow-inner">
              {icon}
            </div>
          </div>
          
          <h2 className="text-3xl font-bold text-slate-800 mb-2">{score * 20}점</h2>
          <p className="text-indigo-600 font-medium mb-6">총 {questions.length}문제 중 {score}문제 정답</p>
          
          <div className="bg-slate-50 p-4 rounded-xl mb-8 border border-slate-100">
            <p className="text-slate-700 font-medium">"{message}"</p>
          </div>

          <div className="space-y-3">
            <Button 
              onClick={() => {
                const text = `[AI 상식 퀴즈 마스터]\n${selectedCategory.label} 퀴즈에서 ${score * 20}점을 받았습니다!\n당신도 도전해보세요!`;
                navigator.clipboard.writeText(text).then(() => {
                  alert("결과가 클립보드에 복사되었습니다!");
                  logEvent("Share", "Click", "Result Share");
                });
              }} 
              variant="secondary" 
              fullWidth
              className="flex items-center justify-center gap-2"
            >
              <Share2 className="w-4 h-4" />
              결과 공유하기
            </Button>
            <Button onClick={handleStartGame} fullWidth>
              다시 도전하기
            </Button>
            <Button onClick={() => setGameState(GameState.START)} variant="secondary" fullWidth>
              다른 주제 선택하기
            </Button>
          </div>
        </div>
      </div>
    );
  };

  const renderErrorScreen = () => (
    <div className="bg-white p-8 rounded-3xl shadow-xl border border-red-100 text-center max-w-md w-full animate-shake">
      <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
      <h3 className="text-lg font-bold text-slate-800 mb-2">오류가 발생했습니다</h3>
      <p className="text-slate-500 mb-6">문제를 불러오는 도중 문제가 생겼습니다. 잠시 후 다시 시도해주세요.</p>
      <Button onClick={handleStartGame}>다시 시도</Button>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-indigo-50 flex flex-col">
      <Header />
      
      <main className="flex-1 flex flex-col items-center justify-center p-4 w-full max-w-5xl mx-auto pb-12">
        {gameState === GameState.START && renderStartScreen()}
        {gameState === GameState.LOADING && renderLoadingScreen()}
        {gameState === GameState.PLAYING && renderQuizScreen()}
        {gameState === GameState.FINISHED && renderFinishedScreen()}
        {gameState === GameState.ERROR && renderErrorScreen()}
      </main>
    </div>
  );
};

export default App;