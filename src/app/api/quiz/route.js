import { NextResponse } from "next/server";

const MIN_QUESTIONS = 1;
const MAX_QUESTIONS = 20;

function shuffle(array) {
  const copied = [...array];
  for (let index = copied.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [copied[index], copied[swapIndex]] = [copied[swapIndex], copied[index]];
  }
  return copied;
}

function extractKeywords(text) {
  return Array.from(
    new Set(
      text
        .toLowerCase()
        .match(/[a-z][a-z-]{3,}/g)
        ?.filter((word) => word.length >= 5) || [],
    ),
  );
}

function toDisplayWord(word) {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

function buildFallbackQuestions(notesText, questionCount) {
  const rawSentences = notesText
    .replace(/\s+/g, " ")
    .split(/[.!?]/)
    .map((part) => part.trim())
    .filter((part) => part.length > 20);

  const source = rawSentences.length ? rawSentences : [notesText.trim()];
  const keywordPool = extractKeywords(notesText);
  const selected = Array.from({ length: questionCount }, (_, index) => {
    return source[index % source.length];
  });

  return selected.map((sentence, questionIndex) => {
    const sentenceKeywords = extractKeywords(sentence);
    const correctWord = sentenceKeywords[0] || keywordPool[0] || "information";
    const wordRegex = new RegExp(`\\b${correctWord}\\b`, "i");
    const blankedSentence = sentence.replace(wordRegex, "_____");

    const distractorWords = shuffle(
      keywordPool.filter((word) => word !== correctWord && !sentenceKeywords.includes(word)),
    ).slice(0, 3);

    while (distractorWords.length < 3) {
      distractorWords.push(`Option${questionIndex + distractorWords.length + 1}`);
    }

    const options = shuffle([toDisplayWord(correctWord), ...distractorWords.map(toDisplayWord)]).slice(0, 4);
    const answerIndex = options.findIndex((option) => option.toLowerCase() === correctWord.toLowerCase());
    const promptVariants = [
      "Based on your notes, what word correctly completes this statement?",
      "Which term best fills the blank from your notes?",
      "From your study notes, choose the correct missing word.",
      "Complete this note correctly using the right term.",
    ];

    return {
      question: `${promptVariants[questionIndex % promptVariants.length]} "${blankedSentence}"`,
      options,
      answerIndex: answerIndex >= 0 ? answerIndex : 0,
    };
  });
}

export async function POST(request) {
  try {
    const body = await request.json();
    const notes = body?.notes?.trim();
    const requestedQuestionCount = Number(body?.questionCount);
    const questionCount = Number.isFinite(requestedQuestionCount)
      ? Math.max(MIN_QUESTIONS, Math.min(MAX_QUESTIONS, Math.floor(requestedQuestionCount)))
      : 5;

    if (!notes) {
      return NextResponse.json({ error: "Notes are required." }, { status: 400 });
    }

    const openAiKey = process.env.OPENAI_API_KEY;

    if (!openAiKey) {
      return NextResponse.json({
        source: "fallback",
        questions: buildFallbackQuestions(notes, questionCount),
      });
    }

    const prompt = `
Create exactly ${questionCount} multiple choice quiz questions from the student's notes.
Return only strict JSON with this shape:
{
  "questions": [
    {
      "question": "string",
      "options": ["string", "string", "string", "string"],
      "answerIndex": 0
    }
  ]
}
Rules:
- exactly ${questionCount} items in questions
- 4 options each
- answerIndex must be 0 to 3
- no markdown, no extra text

Notes:
${notes}
`.trim();

    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${openAiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4.1-mini",
        input: prompt,
      }),
    });

    if (!response.ok) {
      throw new Error("OpenAI request failed.");
    }

    const data = await response.json();
    const rawOutput = data?.output_text || "";
    const parsed = JSON.parse(rawOutput);
    const questions = Array.isArray(parsed?.questions) ? parsed.questions.slice(0, questionCount) : [];

    if (!questions.length) {
      throw new Error("No quiz questions generated.");
    }

    return NextResponse.json({ source: "openai", questions });
  } catch (error) {
    return NextResponse.json(
      {
        error: "Failed to create quiz.",
        details: error.message,
      },
      { status: 500 },
    );
  }
}
