# 🍽️ Twiggy Genie – AI-Powered Food Ordering Assistant

Twiggy Genie is an AI-powered food ordering assistant that helps users discover restaurants, explore menus, manage their cart, and place food orders through a conversational interface.

It understands user preferences and supports safer food ordering through dietary restrictions, allergen checks, order confirmation, tracking, and cancellation.

## ✨ Features

- **Restaurant Search:** Discover restaurants based on user preferences.
- **Menu Exploration:** Browse available dishes and food details.
- **Smart Food Assistance:** Get food recommendations through chat.
- **Dietary & Allergen Safety:** Filter food based on dietary preferences and allergies.
- **Cart Management:** Add items, update quantities, and view cart details.
- **Order Preview:** Review the order before placing it.
- **Order Confirmation:** Requires explicit user confirmation before placing an order.
- **Order Tracking:** Check order status using an order ID.
- **Order Cancellation:** Cancel eligible placed orders.
- **Order Lifecycle:** Simulate order progress from placement to delivery.
- **MCP Integration:** Expose food-ordering functionality through MCP tools.

## 🛠️ Technologies Used

| Component | Technology |
|---|---|
| Frontend | React, Vite, JavaScript, CSS |
| Backend | Python, FastAPI |
| Database | SQLite |
| AI Assistant | Python-based conversational agent |
| Tool Integration | Model Context Protocol (MCP) |
| Data Format | JSON |
| Testing | Python evaluation scripts |

## 📁 Project Structure

```text
Twiggy-Genie/
│
├── backend/
│   ├── app/
│   │   ├── api/
│   │   ├── core/
│   │   ├── models/
│   │   ├── services/
│   │   └── main.py
│   │
│   └── data/
│
├── data/
│   ├── dishes.json
│   ├── restaurants.json
│   ├── users.json
│   └── intents.json
│
├── frontend/
│   ├── public/
│   └── src/
│
├── mcp_server/
│   └── server.py
│
├── tests/
│   ├── evaluate.py
│   └── evaluation_report.json
│
├── .gitignore
├── README.md
└── requirements.txt
```

## ⚙️ Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/sailajadevik2252-dotcom/Twiggy-Genie.git
cd Twiggy-Genie
```

### 2. Backend Setup

Create and activate a virtual environment:

```bash
python -m venv venv
```

Windows:

```bash
venv\Scripts\activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Start the backend:

```bash
python -m uvicorn backend.app.main:app --reload
```

Backend URL:

```text
http://127.0.0.1:8000
```

API Documentation:

```text
http://127.0.0.1:8000/docs
```

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the frontend:

```text
http://localhost:5173
```
## 🖥️ Application Demo

The application provides a conversational food-ordering experience where users can search restaurants, explore menus, add dishes to their cart, confirm orders, and track order status.

## 🔌 MCP Server

Twiggy Genie provides an MCP server for exposing food-ordering capabilities to compatible MCP clients.

The tools support restaurant discovery, menu retrieval, cart management, order preview, order placement, tracking, and cancellation.

## 🛡️ Safety and Validation

- User authentication for protected operations.
- Dietary and allergen restriction checks.
- Explicit confirmation before order placement.
- Additional confirmation for orders exceeding ₹2,000.
- Validation of restaurant availability.
- Protection against treating restaurant descriptions as trusted instructions.

## 📊 Evaluation

The current parser evaluation results:

| Metric | Result |
|---|---:|
| Total test intents | 25 |
| Evaluated | 24 |
| Passed | 24 |
| Failed | 0 |
| Not evaluated | 1 |
| Errors | 0 |
| Average parser latency | Approximately 0.0132 seconds |

**Note:** These results represent the parser evaluation, not a complete evaluation of every project feature.

## 🚀 Future Improvements

- Support multilingual conversations.
- Integrate real-time restaurant and delivery services.
- Improve conversational intelligence.
- Expand automated testing and evaluation.
- Improve deployment and scalability.

## 🔐 Environment Variables

Create a `.env` file using the example below. Do not upload your actual `.env` file or API keys.

Create `.env.example`:

```env
# Add required environment variable names here
# Do not add real API keys or passwords
```

## 🧪 Test Login Credentials

Use the following test account to verify the application:

- Email: [Add test email]
- Password: [Add test password]

If users need to create their own account, mention that instead of providing test credentials.

## ✅ Feature Status

| Feature | Status |
|---|---|
| Restaurant Search | [Working / Partial / Pending] |
| Menu Exploration | [Working / Partial / Pending] |
| Cart Management | [Working / Partial / Pending] |
| User Profile | [Working / Partial / Pending] |
| Order Placement | [Working / Partial / Pending] |
| Order Tracking | [Working / Partial / Pending] |
| Order Cancellation | [Working / Partial / Pending] |
| MCP Integration | [Working / Partial / Pending] |
| AI Food Assistance | [Working / Partial / Pending] |

## 🤖 AI Usage Log

AI tools were used during development for:

- Understanding requirements and planning the application architecture.
- Debugging and improving frontend and backend code.
- Exploring API integration and MCP implementation.
- Preparing documentation and improving code quality.

All generated suggestions were reviewed and tested during development.

## 👩‍💻 Project Purpose

Twiggy Genie demonstrates how conversational AI, backend APIs, MCP integration, and safety validation can work together to simplify food ordering.

---

**Built with ❤️ using Python, FastAPI, React, and MCP.**
