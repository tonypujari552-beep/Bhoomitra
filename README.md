
# 🌱 Fasal Mitra Pro

AI-powered multilingual smart farming assistant designed to help farmers with crop care, pest identification, plant diseases and agricultural guidance.

## Features

- AI-powered farming assistance
- Multilingual farming support
- Crop-related question answering
- Pest and insect information
- Crop disease guidance
- Crop care recommendations
- Responsive mobile-friendly interface
- Node.js and Express backend
- Google Gemini AI integration

## Technology Stack

- HTML
- CSS
- JavaScript
- Node.js
- Express.js
- Google Gemini API
- Render

## Project Structure

```text
Fasal-Mitra-Pro/
├── package.json
├── server.js
├── render.yaml
├── .env.example
├── .gitignore
├── .npmrc
├── README.md
├── .nvmrc
└── public/
    └── index.html
```

## Installation

Install Node.js 20 or later.

Clone the repository:

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

Open the project directory:

```bash
cd Fasal-Mitra-Pro
```

Install dependencies:

```bash
npm install
```

Create a `.env` file and configure:

```env
PORT=3000
GEMINI_API_KEY=YOUR_GEMINI_API_KEY
GEMINI_MODEL=gemini-2.5-flash
```

Start the application:

```bash
npm start
```

Open:

```text
http://localhost:3000
```

## API Endpoints

### Health Check

```text
GET /api/health
```

### AI Farming Assistant

```text
POST /api/ask
```

Example request:

```json
{
  "question": "How can I protect my tomato crop?",
  "language": "English"
}
```

## Deployment

This project supports deployment on Render.

1. Upload the project to GitHub.
2. Connect the repository to Render.
3. Select the Web Service deployment option.
4. Add `GEMINI_API_KEY` in Environment Variables.
5. Deploy the application.

## Environment Variables

| Variable | Description |
|---|---|
| PORT | Server port |
| GEMINI_API_KEY | Gemini API key |
| GEMINI_MODEL | Gemini model name |
| NODE_ENV | Application environment |

## Security

- Never upload your actual API key.
- Keep `.env` private.
- Use environment variables for secrets.

## Project

**Name:** Fasal Mitra Pro

**Purpose:** Smart agricultural assistance through AI.

---

Made for smarter farming. 🌾
