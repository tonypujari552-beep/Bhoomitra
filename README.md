
# 🌱 Bhoomitra – AI Smart Farming Assistant

Bhoomitra is an AI-powered agricultural assistant designed to help farmers understand crop diseases, insects, crop care and farming practices.

## Features

- AI farming assistant
- Crop insect information
- Crop disease information
- AI image analysis
- Crop care guidance
- Multilingual responses
- Voice input
- Text-to-speech
- Mobile-friendly interface
- Secure backend API

## Technology Stack

- HTML5
- CSS3
- JavaScript
- Node.js
- Express.js
- Google Gemini API

## Project Structure

Bhoomitra/
- package.json
- server.js
- render.yaml
- .env.example
- .gitignore
- .npmrc
- README.md
- public/
  - index.html
  - style.css
  - script.js
  - manifest.json
  - icons/

## Installation

Install Node.js 20 or newer.

Run:

npm install

Create a `.env` file using `.env.example`.

Add your Gemini API key:

GEMINI_API_KEY=your_actual_api_key

Start the server:

npm start

Open:

http://localhost:3000

## Deployment

1. Upload the project to GitHub.
2. Create a new Web Service on Render.
3. Connect your GitHub repository.
4. Build Command: npm install
5. Start Command: npm start
6. Add GEMINI_API_KEY in Environment Variables.
7. Deploy the application.

## API Endpoints

GET /api/health

POST /api/chat

POST /api/analyze-image

## Security

- API keys remain on the server.
- Request rate limiting enabled.
- Input validation enabled.
- Helmet security headers enabled.

## Disclaimer

AI-generated agricultural information is educational guidance, not a substitute for laboratory diagnosis or local agricultural expert advice.

Always follow registered product labels and local agricultural regulations.

## License

All rights reserved.
