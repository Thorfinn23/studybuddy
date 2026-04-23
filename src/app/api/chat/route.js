import { NextResponse } from "next/server";

function localAnswer(notes, question) {
  const sentence = notes
    .replace(/\s+/g, " ")
    .split(/[.!?]/)
    .map((part) => part.trim())
    .find((part) => {
      const qWords = question.toLowerCase().split(/\s+/).filter((word) => word.length > 4);
      return qWords.some((word) => part.toLowerCase().includes(word));
    });

  if (sentence) {
    return `Based on your notes: ${sentence}.`;
  }

  return "I could not find a direct match in your notes. Add more details in your notes and ask again.";
}

export async function POST(request) {
  try {
    const body = await request.json();
    const notes = body?.notes?.trim();
    const question = body?.question?.trim();

    if (!notes || !question) {
      return NextResponse.json({ error: "Notes and question are required." }, { status: 400 });
    }

    const openAiKey = process.env.OPENAI_API_KEY;
    if (!openAiKey) {
      return NextResponse.json({
        source: "fallback",
        answer: localAnswer(notes, question),
      });
    }

    const prompt = `
You are a helpful study buddy.
Answer the question using only the provided notes.
If the answer is not in notes, say that clearly.
Keep answer short and beginner friendly.

Notes:
${notes}

Question:
${question}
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
    const answer = data?.output_text?.trim();
    if (!answer) {
      throw new Error("No answer generated.");
    }

    return NextResponse.json({ source: "openai", answer });
  } catch (error) {
    return NextResponse.json(
      {
        error: "Failed to answer question.",
        details: error.message,
      },
      { status: 500 },
    );
  }
}
