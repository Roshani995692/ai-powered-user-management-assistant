# AI-Powered User Management Assistant

An AI-powered full-stack web application that combines a conversational chatbot with intelligent user management using a microservices architecture and a locally hosted Large Language Model (LLM).

## Project Overview

This application enables users to perform database operations through natural language commands and interact with an AI assistant through a ChatGPT-style interface.

The project demonstrates AI integration, REST API development, database management, frontend development and microservices architecture.

## Key Features

- AI-powered conversational assistant
- Natural language command processing
- Create, Read, Update and Delete (CRUD) operations
- Real-time AI response streaming
- Persistent conversation memory
- Multiple chat sessions
- Chat history management
- Stop response generation
- Code syntax highlighting
- Copy response functionality
- Dark-themed user interface
- Local LLM integration

## Technology Stack

| Technology | Purpose |
|---|---|
| HTML5 | Frontend structure |
| CSS3 | User interface styling |
| JavaScript | Frontend functionality |
| Node.js | Backend runtime |
| Express.js | REST API development |
| MongoDB | Database management |
| Mongoose | Database integration |
| Ollama | Local AI model execution |
| Qwen2.5 7B | Large Language Model |
| REST APIs | Service communication |
| NDJSON | Real-time response streaming |
| Git and GitHub | Version control |

## System Architecture

```mermaid
flowchart TD
    A[Web Interface] --> B[API Gateway - Port 3000]
    B --> C[User Service - Port 3001]
    B --> D[AI Service - Port 3002]
    B --> E[Chat Service - Port 3003]
    C --> F[(MongoDB)]
    E --> F
    D --> G[Ollama]
    G --> H[Qwen2.5 7B]
```

## Microservices

### API Gateway
Routes incoming requests and coordinates communication between services.

### User Service
Handles user registration, retrieval, updates and deletion.

### AI Service
Processes natural language commands and generates AI responses using Ollama and Qwen2.5.

### Chat Service
Manages conversation sessions and persistent chat history.

## Example Commands

- Show me all registered users.
- Create a user named Aman with email aman@example.com.
- Update user ID 7 name to Sneha.
- Delete user ID 7.
- Explain Python programming in five simple points.

## Project Structure

```text
user-crud-api/
├── gateway/
│   ├── index.js
│   ├── ai-workflow.js
│   └── services.js
├── services/
│   ├── ai-service/
│   ├── chat-service/
│   └── user-service/
├── public/
│   ├── index.html
│   ├── script.js
│   └── style.css
├── package.json
├── package-lock.json
├── start-project.bat
├── .gitignore
└── README.md
```

## Installation and Setup

### Prerequisites

- Node.js and npm
- MongoDB Community Server
- Ollama
- Git

### 1. Clone the repository

```bash
git clone https://github.com/Roshani995692/ai-powered-user-management-assistant.git
cd ai-powered-user-management-assistant
```

### 2. Install dependencies

```bash
npm install
```

### 3. Download the AI model

```bash
ollama pull qwen2.5:7b
```

### 4. Start the application

Ensure MongoDB and Ollama are running.

On Windows, execute:

```cmd
start-project.bat
```

### 5. Open the application

Visit http://localhost:3000 in your browser.

## Skills Demonstrated

- Full-stack web development
- Backend engineering
- REST API development
- Microservices architecture
- Database integration
- Large Language Model integration
- Natural language processing
- Real-time streaming
- API gateway implementation
- Git version control
- Debugging and problem-solving

## Future Enhancements

- User authentication and authorization
- Docker containerization
- Cloud deployment
- Retrieval-Augmented Generation (RAG)
- Automated testing
- Advanced analytics

## Project Status

Functional local development prototype intended for learning and portfolio demonstration. Production deployment and authentication are future enhancements.

## Project Screenshot

### AI Assistant Interface

![AI Assistant Interface](./ai-assistant-interface.png)
