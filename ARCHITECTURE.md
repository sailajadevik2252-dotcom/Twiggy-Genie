# 🏗️ Twiggy Genie – System Architecture

## 1. Project Overview

Twiggy Genie is an AI-powered food ordering assistant that allows users to discover restaurants, explore menus, manage carts, place orders, and track their orders.

The application uses a React frontend, Python FastAPI backend, SQLite database, and Model Context Protocol (MCP) integration.

## 2. System Architecture

```text
          USER
            |
            v
     React + Vite Frontend
            |
            v
       FastAPI Backend
            |
      +-----+------+
      |            |
      v            v
  API Routes    Core Services
      |            |
      +------+-----+
             |
             v
       Data Storage
        SQLite / JSON
             |
             v
       Order Response
             |
             v
       React Frontend
             |
             v
            USER

       MCP Server
            |
            v
     Backend Services
```

## 3. Technology Stack

| Component | Technology |
|---|---|
| Frontend | React, Vite, JavaScript, CSS |
| Backend | Python, FastAPI |
| Database | SQLite |
| Data Storage | JSON |
| AI Assistant | Python-based conversational agent |
| Tool Integration | Model Context Protocol |
| Testing | Python evaluation scripts |

## 4. Frontend Architecture

The frontend is developed using React and Vite.

Responsibilities:
- Display restaurants and food menus.
- Allow users to manage their cart.
- Collect user preferences and profile information.
- Display order confirmation and tracking details.
- Communicate with backend APIs.

## 5. Backend Architecture

The backend uses Python FastAPI.

Responsibilities:
- Handle API requests.
- Manage restaurant and menu information.
- Process cart and order operations.
- Validate dietary restrictions and allergens.
- Handle user authentication and profiles.
- Manage order tracking and cancellation.

## 6. Data Model

The application manages the following data:

- **Users:** User details, authentication information, and food preferences.
- **Restaurants:** Restaurant names, details, and availability.
- **Dishes:** Food names, prices, and dietary information.
- **Orders:** Order ID, selected items, total amount, and order status.

SQLite and JSON files are used for data storage in the project.

## 7. API Flow

1. User interacts with the React frontend.
2. Frontend sends an HTTP request to the FastAPI backend.
3. Backend validates the request.
4. Relevant service processes the operation.
5. Data is retrieved or updated.
6. Backend sends a JSON response.
7. Frontend displays the result to the user.

## 8. MCP Integration

The MCP server exposes food-ordering capabilities as tools for compatible MCP clients.

These tools support restaurant discovery, menu retrieval, cart management, order preview, order placement, tracking, and cancellation.

## 9. Safety and Validation

- Authentication for protected operations.
- Dietary and allergen validation.
- Explicit confirmation before order placement.
- Additional confirmation for orders exceeding ₹2,000.
- Validation of restaurant availability.

## 10. Design Decisions and Trade-offs

- **React and Vite:** Used for a responsive and component-based frontend.
- **FastAPI:** Provides lightweight API development and automatic API documentation.
- **SQLite and JSON:** Used for simple data storage and project development.
- **MCP:** Allows food-ordering functionality to be exposed as tools to compatible AI clients.

These choices keep the project relatively simple while demonstrating frontend, backend, data management, and AI tool integration.