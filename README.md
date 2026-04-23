# StudyBuddy Lite

StudyBuddy Lite is a beginner-friendly web app where you:
- paste notes
- generate a 5-question quiz
- answer and score yourself
- ask short questions in chat mode

## Features

- **Quiz mode:** Generates multiple choice questions from notes
- **Chat mode:** Answers questions based on notes
- **Fallback logic:** Works even without API key (basic local behavior)
- **OpenAI support:** Uses OpenAI when `OPENAI_API_KEY` is provided

## Setup

1. Install dependencies:

```powershell
& "C:\Program Files\nodejs\npm.cmd" install
```

2. Create `.env.local` from the example:

```powershell
copy .env.local.example .env.local
```

3. (Optional) Add your key in `.env.local`:

```env
OPENAI_API_KEY=your_openai_api_key_here
```

4. Run the development server:

```powershell
& "C:\Program Files\nodejs\npm.cmd" run dev
```

5. Open [http://localhost:3000](http://localhost:3000)

## Notes for Windows PowerShell

If `npm` does not work directly due to execution policy, use the explicit command path:
- `& "C:\Program Files\nodejs\npm.cmd" run dev`
- `& "C:\Program Files\nodejs\npx.cmd" --version`
