# AI Startup Validator Web App

## Startup reports

Only the title and description are required. Open **Advanced startup details** for optional market, customer, financial and team information. Closing the section preserves the answers. Check imported PDF values before submission. Currency defaults to INR and changes the unit for all amounts without converting them.

The financial calculator uses monthly amounts per paying customer. It prioritizes supplied values, then calculated revenue per customer, then labeled AI estimates. When the starting customer count is unknown the projection starts at zero. A dash means a missing input or an undefined ratio. Each month applies churn to existing customers before adding new customers. The conservative scenario scales acquisition volume by 0.75 and costs by 1.15. The optimistic scenario uses 1.25 and 0.90. Editing assumptions in the browser leaves the saved calculation and exported PDF unchanged.

Private financial model inputs are omitted from shared links and collaborator copies. The owner's PDF contains those values. The AI receives the original idea, nonfinancial context, budget range and qualitative constraints. Text entered manually or extracted from a pitch deck may appear in the assessment. PDF extraction sends document text to the configured AI provider.

### Optional market search

Set `TAVILY_API_KEY` in the server environment and restart the server to enable the public research topic under **Customers and demand**. Only a manually entered topic triggers a [Tavily search](https://docs.tavily.com/documentation/api-reference/endpoint/search), which may use paid credits. The search provider receives the topic. The configured AI provider receives the excerpts. Search results are research leads and require independent verification. With no key, topic or usable results, the report uses founder evidence and clearly labeled estimates.

### Verification

Run `npm --prefix server test` from the repository root with Node 22 or newer. The tests simulate both AI providers and search, and generate PDFs in a temporary directory. Run `npm --prefix client run build` for the production frontend. The server uses the shared field definitions and formulas under `client/src/lib`, so include those files in deployments.

🧠 **AI-Powered Analysis** | ⚛️ **React + Tailwind** | 🖥️ **Node.js + Express** | 📊 **Dynamic Graphs** | 📁 **PDF Reports**

## Overview

The AI Startup Validator is a comprehensive web application that analyzes startup and project ideas using artificial intelligence. Users can submit their ideas and receive detailed analysis including:

- **Uniqueness Analysis**: How original is your idea?
- **Competitor Research**: Who's already in the market?
- **Market Viability**: What's the potential for success?
- **Risk Assessment**: What challenges might you face?
- **Actionable Insights**: Concrete next steps for your venture

## Features

- 🎯 **Intelligent Analysis**: Google Gemini AI provides deep insights
- 📈 **Visual Analytics**: Interactive charts and graphs using Recharts
- 📄 **Professional Reports**: Downloadable PDF reports with comprehensive analysis
- 🎨 **Modern UI**: Clean, responsive design with Tailwind CSS
- ⚡ **Fast & Secure**: Express.js backend with optimized API endpoints

## Tech Stack

### Frontend
- **React.js** - Component-based UI library
- **Tailwind CSS** - Utility-first CSS framework
- **Recharts** - Data visualization library
- **Axios** - HTTP client for API calls

### Backend
- **Node.js** - JavaScript runtime
- **Express.js** - Web application framework
- **Google Gemini** - AI/ML model for analysis
- **PDFKit** - PDF generation library
- **CORS** - Cross-origin resource sharing

## Project Structure

```
idea-validator/
├── client/                 # React frontend
│   ├── public/
│   ├── src/
│   │   ├── components/     # Reusable UI components
│   │   ├── pages/         # Main application pages
│   │   ├── services/      # API service calls
│   │   └── utils/         # Utility functions
│   └── package.json
├── server/                # Node.js backend
│   ├── controllers/       # Request handlers
│   ├── services/         # Business logic
│   ├── routes/           # API routes
│   ├── utils/            # Helper functions
│   └── package.json
└── README.md
```

## Quick Start

### Prerequisites
- Node.js (v16 or higher)
- npm or yarn
- Google Gemini API key

### Installation

1. **Clone and setup the project**:
   ```bash
   git clone <repository-url>
   cd idea-validator
   ```

2. **Backend setup**:
   ```bash
   cd server
   npm install
   # Create .env file with your API keys
   cp .env.example .env
   npm run dev
   ```

3. **Frontend setup**:
   ```bash
   cd ../client
   npm install
   npm start
   ```

4. **Access the application**:
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:5000

## Environment Variables

Create a `.env` file in the server directory:

```env
PORT=5000
GEMINI_API_KEY=your_google_gemini_api_key
NODE_ENV=development
```

## API Endpoints

- `POST /api/analyze` - Submit startup idea for analysis
- `GET /api/report/:id` - Download PDF report
- `GET /api/health` - Health check endpoint

## Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

For questions or issues, please open a GitHub issue or contact the development team.
