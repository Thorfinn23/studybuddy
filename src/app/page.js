"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";

export default function Home() {
  const [activeMode, setActiveMode] = useState(() => {
    if (typeof window === "undefined") return "quiz";
    const savedMode = localStorage.getItem("studybuddy.mode");
    return savedMode === "chat" ? "chat" : "quiz";
  });
  const [notes, setNotes] = useState(() => {
    if (typeof window === "undefined") return "";
    return localStorage.getItem("studybuddy.notes") || "";
  });
  const [quiz, setQuiz] = useState([]);
  const [questionCount, setQuestionCount] = useState(() => {
    if (typeof window === "undefined") return 5;
    const savedCount = Number(localStorage.getItem("studybuddy.questionCount"));
    if (!Number.isFinite(savedCount)) return 5;
    return Math.max(1, Math.min(20, Math.floor(savedCount)));
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [answers, setAnswers] = useState({});
  const [showScore, setShowScore] = useState(false);
  const [chatQuestion, setChatQuestion] = useState("");
  const [chatAnswer, setChatAnswer] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState("");
  const [lastAction, setLastAction] = useState("Paste notes to start.");
  const [quizHistory, setQuizHistory] = useState(() => {
    if (typeof window === "undefined") return [];
    try {
      const savedHistory = localStorage.getItem("studybuddy.history");
      const parsed = savedHistory ? JSON.parse(savedHistory) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [xp, setXp] = useState(() => {
    if (typeof window === "undefined") return 0;
    const savedXp = Number(localStorage.getItem("studybuddy.xp"));
    return Number.isFinite(savedXp) ? savedXp : 0;
  });
  const [completedQuizzes, setCompletedQuizzes] = useState(() => {
    if (typeof window === "undefined") return 0;
    const savedCount = Number(localStorage.getItem("studybuddy.completedQuizzes"));
    return Number.isFinite(savedCount) ? savedCount : 0;
  });
  const [dailyStreak, setDailyStreak] = useState(() => {
    if (typeof window === "undefined") return 0;
    const savedStreak = Number(localStorage.getItem("studybuddy.dailyStreak"));
    return Number.isFinite(savedStreak) ? savedStreak : 0;
  });
  const [lastStudyDate, setLastStudyDate] = useState(() => {
    if (typeof window === "undefined") return "";
    return localStorage.getItem("studybuddy.lastStudyDate") || "";
  });
  const [levelUpMessage, setLevelUpMessage] = useState("");

  const score = useMemo(() => {
    if (!quiz.length) return 0;
    return quiz.reduce((total, item, index) => {
      return answers[index] === item.answerIndex ? total + 1 : total;
    }, 0);
  }, [answers, quiz]);

  const answeredCount = useMemo(() => Object.keys(answers).length, [answers]);
  const notesWordCount = useMemo(() => {
    const clean = notes.trim();
    if (!clean) return 0;
    return clean.split(/\s+/).length;
  }, [notes]);
  const level = useMemo(() => Math.floor(xp / 100) + 1, [xp]);
  const xpInCurrentLevel = useMemo(() => xp % 100, [xp]);
  const xpToNextLevel = useMemo(() => 100 - xpInCurrentLevel, [xpInCurrentLevel]);
  const safeQuestionCount = useMemo(() => {
    if (!Number.isFinite(questionCount)) return 5;
    return Math.max(1, Math.min(20, Math.floor(questionCount)));
  }, [questionCount]);

  useEffect(() => {
    localStorage.setItem("studybuddy.notes", notes);
  }, [notes]);
  useEffect(() => {
    localStorage.setItem("studybuddy.questionCount", String(safeQuestionCount));
  }, [safeQuestionCount]);

  useEffect(() => {
    localStorage.setItem("studybuddy.mode", activeMode);
  }, [activeMode]);

  useEffect(() => {
    localStorage.setItem("studybuddy.history", JSON.stringify(quizHistory));
  }, [quizHistory]);

  useEffect(() => {
    localStorage.setItem("studybuddy.xp", String(xp));
  }, [xp]);

  useEffect(() => {
    localStorage.setItem("studybuddy.completedQuizzes", String(completedQuizzes));
  }, [completedQuizzes]);

  useEffect(() => {
    localStorage.setItem("studybuddy.dailyStreak", String(dailyStreak));
  }, [dailyStreak]);

  useEffect(() => {
    localStorage.setItem("studybuddy.lastStudyDate", lastStudyDate);
  }, [lastStudyDate]);

  useEffect(() => {
    if (!levelUpMessage) return undefined;
    const timer = setTimeout(() => setLevelUpMessage(""), 3000);
    return () => clearTimeout(timer);
  }, [levelUpMessage]);

  const handleGenerateQuiz = async () => {
    setError("");
    setShowScore(false);
    setAnswers({});
    setQuiz([]);

    if (!notes.trim()) {
      setError("Please paste your notes first.");
      return;
    }

    setLoading(true);
    setLastAction("StudyBuddy is generating your quiz...");
    try {
      const response = await fetch("/api/quiz", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ notes, questionCount: safeQuestionCount }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to generate quiz.");
      }

      setQuiz(data.questions || []);
      setLastAction(`Quiz generated (${safeQuestionCount} questions). Answer all and check your score.`);
    } catch (requestError) {
      setError(requestError.message);
      setLastAction("Could not generate quiz. Try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = () => {
    if (showScore) {
      setLastAction("You already submitted this quiz. Generate a new one for more XP.");
      return;
    }

    if (answeredCount < quiz.length) {
      setError("Answer all questions before submitting.");
      return;
    }

    setError("");
    setShowScore(true);
    const gainedXp = 10;
    const previousXp = xp;
    const nextXp = previousXp + gainedXp;
    const previousLevel = Math.floor(previousXp / 100) + 1;
    const nextLevel = Math.floor(nextXp / 100) + 1;
    setXp(nextXp);
    setCompletedQuizzes((previous) => previous + 1);
    if (nextLevel > previousLevel) {
      setLevelUpMessage(`Level Up! You reached Level ${nextLevel}.`);
    }

    const today = new Date();
    const todayKey = today.toISOString().slice(0, 10);
    const previousDate = lastStudyDate ? new Date(`${lastStudyDate}T00:00:00`) : null;
    const todayDate = new Date(`${todayKey}T00:00:00`);
    const dayDiff = previousDate ? Math.round((todayDate - previousDate) / 86400000) : null;

    if (!lastStudyDate) {
      setDailyStreak(1);
    } else if (dayDiff === 0) {
      setDailyStreak((previous) => previous || 1);
    } else if (dayDiff === 1) {
      setDailyStreak((previous) => previous + 1);
    } else {
      setDailyStreak(1);
    }
    setLastStudyDate(todayKey);

    setLastAction(`Great job! You got ${score} out of ${quiz.length} and earned +${gainedXp} XP.`);
    setQuizHistory((previous) => [
      {
        score,
        total: quiz.length,
        gainedXp,
        createdAt: new Date().toLocaleString(),
      },
      ...previous,
    ].slice(0, 5));
  };

  const handleAskChat = async () => {
    setChatError("");
    setChatAnswer("");

    if (!notes.trim()) {
      setChatError("Paste your notes first so StudyBuddy can answer from them.");
      return;
    }

    if (!chatQuestion.trim()) {
      setChatError("Type your question first.");
      return;
    }

    setChatLoading(true);
    setLastAction("StudyBuddy is thinking...");
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          notes,
          question: chatQuestion,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to get answer.");
      }

      setChatAnswer(data.answer || "No answer returned.");
      setLastAction("Answer ready. Ask another question anytime.");
    } catch (requestError) {
      setChatError(requestError.message);
      setLastAction("Could not answer right now. Try again.");
    } finally {
      setChatLoading(false);
    }
  };

  const applySampleNotes = () => {
    setNotes(
      "Photosynthesis is the process plants use to make food. Plants absorb carbon dioxide from air and water from soil. With sunlight and chlorophyll, they create glucose and release oxygen. This process mostly happens in the leaves.",
    );
    setLastAction("Sample notes inserted. You can now generate a quiz.");
  };

  const clearAll = () => {
    setNotes("");
    setQuiz([]);
    setAnswers({});
    setShowScore(false);
    setError("");
    setChatQuestion("");
    setChatAnswer("");
    setChatError("");
    setQuizHistory([]);
    setXp(0);
    setCompletedQuizzes(0);
    setDailyStreak(0);
    setLastStudyDate("");
    setLevelUpMessage("");
    setQuestionCount(5);
    setLastAction("Cleared. Paste new notes to continue.");
  };

  return (
    <main className="min-h-screen bg-gradient-to-b from-sky-100 via-blue-50 to-cyan-100 px-4 py-10 text-slate-900">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 rounded-3xl border border-sky-200/80 bg-white/90 p-6 shadow-[0_20px_60px_-20px_rgba(56,189,248,0.55)] backdrop-blur">
        {levelUpMessage ? (
          <div className="rounded-2xl border border-cyan-200 bg-gradient-to-r from-cyan-100 to-blue-100 px-4 py-3 text-sm font-semibold text-blue-800 shadow-sm">
            {levelUpMessage}
          </div>
        ) : null}

        <div className="rounded-3xl border border-sky-200 bg-gradient-to-r from-sky-100 to-blue-100 p-4">
          <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
            <div className="flex h-36 w-36 items-center justify-center overflow-hidden rounded-3xl border border-sky-200 bg-white p-2 shadow-md sm:h-40 sm:w-40">
              <Image
                src="/mascot-logo.png"
                alt="StudyBuddy mascot logo"
                width={160}
                height={160}
                className="h-full w-full rounded-2xl bg-white object-contain object-center"
              />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-blue-700">Study Buddy</h1>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs font-semibold">
                <span className="rounded-full bg-blue-600 px-3 py-1 text-white">Level {level}</span>
                <span className="rounded-full bg-cyan-100 px-3 py-1 text-cyan-800">{xp} XP</span>
                <span className="rounded-full bg-sky-100 px-3 py-1 text-blue-700">
                  {xpToNextLevel} XP to Level {level + 1}
                </span>
                <span className="rounded-full bg-indigo-100 px-3 py-1 text-indigo-700">
                  {completedQuizzes} quizzes done
                </span>
                <span className="rounded-full bg-amber-100 px-3 py-1 text-amber-700">
                  {dailyStreak} day streak
                </span>
              </div>
              <div className="mt-2 h-2 w-full max-w-xs overflow-hidden rounded-full bg-sky-100">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-blue-500 to-cyan-500 transition-all"
                  style={{ width: `${xpInCurrentLevel}%` }}
                />
              </div>
              <p className="text-sm text-blue-900/70">
                Your cute AI study buddy. Learn faster, stress less, and make review fun.
              </p>
              <p className="mt-2 text-xs font-medium text-blue-700/80">{lastAction}</p>
            </div>
          </div>
        </div>

        <label className="flex flex-col gap-2">
          <span className="text-sm font-semibold text-blue-800">Your Notes</span>
          <textarea
            className="h-40 rounded-2xl border border-sky-200 bg-white/90 p-3 text-sm outline-none ring-sky-500 transition focus:ring-2"
            placeholder="Example: Photosynthesis is how plants convert sunlight, water, and carbon dioxide into glucose and oxygen..."
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
          />
          <div className="flex flex-wrap items-center gap-2 text-xs text-blue-700/80">
            <span>Words: {notesWordCount}</span>
            <label className="flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-medium text-blue-700">
              <span>Questions</span>
              <input
                type="number"
                min={1}
                max={20}
                value={safeQuestionCount}
                onChange={(event) => {
                  const next = Number(event.target.value);
                  if (!Number.isFinite(next)) {
                    setQuestionCount(5);
                    return;
                  }
                  setQuestionCount(Math.max(1, Math.min(20, Math.floor(next))));
                }}
                className="w-14 rounded-md border border-sky-200 px-2 py-1 text-center text-xs font-semibold outline-none ring-sky-400 focus:ring-2"
              />
            </label>
            <button
              type="button"
              onClick={applySampleNotes}
              className="rounded-full bg-sky-100 px-3 py-1 font-medium text-blue-700 hover:bg-sky-200"
            >
              Use Sample Notes
            </button>
            <button
              type="button"
              onClick={clearAll}
              className="rounded-full bg-red-50 px-3 py-1 font-medium text-red-600 hover:bg-red-100"
            >
              Clear All
            </button>
          </div>
        </label>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setActiveMode("quiz")}
            className={`rounded-2xl px-4 py-2 text-sm font-semibold transition ${
              activeMode === "quiz"
                ? "bg-blue-600 text-white shadow-md"
                : "bg-sky-100 text-blue-700 hover:bg-sky-200"
            }`}
          >
            Quiz Mode
          </button>
          <button
            type="button"
            onClick={() => setActiveMode("chat")}
            className={`rounded-2xl px-4 py-2 text-sm font-semibold transition ${
              activeMode === "chat"
                ? "bg-blue-600 text-white shadow-md"
                : "bg-sky-100 text-blue-700 hover:bg-sky-200"
            }`}
          >
            Chat Mode
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleGenerateQuiz}
            disabled={loading}
            className="rounded-2xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Generating..." : `Generate Quiz (${safeQuestionCount})`}
          </button>
          {activeMode === "quiz" && quiz.length ? (
            <p className="rounded-xl bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
              Progress: {answeredCount}/{quiz.length} answered
            </p>
          ) : null}
          {error ? <p className="text-sm text-red-600">{error}</p> : null}
        </div>

        {activeMode === "quiz" && quiz.length ? (
          <section className="space-y-5 rounded-2xl border border-sky-200 bg-sky-50/80 p-4">
            <h2 className="text-lg font-semibold text-blue-800">Quiz</h2>

            {quiz.map((item, questionIndex) => (
              <div key={`${questionIndex}-${item.question}`} className="space-y-2">
                <p className="font-medium">
                  {questionIndex + 1}. {item.question}
                </p>
                <div className="space-y-2">
                  {item.options.map((option, optionIndex) => (
                    <label key={`${questionIndex}-${option}`} className="flex items-center gap-2 text-sm">
                      <input
                        type="radio"
                        name={`question-${questionIndex}`}
                        value={optionIndex}
                        checked={answers[questionIndex] === optionIndex}
                        onChange={() =>
                          setAnswers((previous) => ({
                            ...previous,
                            [questionIndex]: optionIndex,
                          }))
                        }
                      />
                      <span className="text-slate-700">{option}</span>
                    </label>
                  ))}
                </div>
              </div>
            ))}

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleSubmit}
                className="rounded-2xl bg-cyan-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-cyan-700 disabled:cursor-not-allowed disabled:opacity-60"
                disabled={answeredCount < quiz.length}
              >
                Submit Answers
              </button>
              {showScore ? (
                <p className="rounded-xl bg-cyan-100 px-3 py-1 text-sm font-semibold text-cyan-800">
                  Score: {score} / {quiz.length}
                </p>
              ) : null}
            </div>
          </section>
        ) : null}

        {activeMode === "quiz" && !quiz.length ? (
          <section className="rounded-2xl border border-dashed border-sky-300 bg-sky-50/60 p-5 text-sm text-blue-700">
            Generate a quiz to start your review session.
          </section>
        ) : null}

        <section className="rounded-2xl border border-sky-200 bg-white/80 p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-blue-800">Recent Quiz Scores</h3>
            {quizHistory.length ? (
              <button
                type="button"
                onClick={() => setQuizHistory([])}
                className="text-xs font-medium text-red-600 hover:text-red-700"
              >
                Clear History
              </button>
            ) : null}
          </div>
          {quizHistory.length ? (
            <div className="mt-3 space-y-2">
              {quizHistory.map((entry, index) => (
                <div
                  key={`${entry.createdAt}-${index}`}
                  className="flex items-center justify-between rounded-xl border border-sky-100 bg-sky-50 px-3 py-2 text-xs text-blue-800"
                >
                  <span>Score: {entry.score}/{entry.total}</span>
                  <span>+{entry.gainedXp || 0} XP</span>
                  <span className="text-[11px]">{entry.createdAt}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-3 text-xs text-blue-700/70">No quiz history yet. Finish a quiz to save your score.</p>
          )}
        </section>

        {activeMode === "chat" ? (
          <section className="space-y-4 rounded-2xl border border-sky-200 bg-sky-50/80 p-4">
            <h2 className="text-lg font-semibold text-blue-800">Ask StudyBuddy</h2>
            <textarea
              className="h-24 w-full rounded-2xl border border-sky-200 bg-white p-3 text-sm outline-none ring-sky-500 transition focus:ring-2"
              placeholder="Ask anything from your notes..."
              value={chatQuestion}
              onChange={(event) => setChatQuestion(event.target.value)}
            />
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleAskChat}
                disabled={chatLoading}
                className="rounded-2xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {chatLoading ? "Thinking..." : "Ask"}
              </button>
              {chatError ? <p className="text-sm text-red-600">{chatError}</p> : null}
            </div>
            {chatAnswer ? (
              <div className="rounded-2xl border border-sky-200 bg-white p-3 text-sm leading-6 text-slate-700">
                {chatAnswer}
              </div>
            ) : null}
            {!chatAnswer && !chatLoading ? (
              <p className="text-xs text-blue-700/80">
                Tip: ask specific questions like &quot;What is photosynthesis?&quot; or &quot;What are the main
                steps?&quot;
              </p>
            ) : null}
          </section>
        ) : null}
      </div>
    </main>
  );
}
