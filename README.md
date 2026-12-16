

\# AI-Powered User Management Assistant



\## Project Overview



An AI-powered web application that combines a conversational

chatbot with user management functionality. Users can perform

CRUD operations using natural language commands and interact

with a locally hosted large language model.



\## Features



\- AI-powered conversational assistant

\- Create, Read, Update and Delete user records

\- Natural language command processing

\- MongoDB database integration

\- Persistent conversation memory

\- Multiple chat sessions

\- Real-time AI response streaming

\- Stop response generation

\- Markdown formatting

\- Syntax-highlighted code blocks

\- Copy code and response functionality

\- Regenerate AI responses

\- Automatic conversation titles

\- Rename and delete conversations

\- User deletion confirmation

\- Duplicate email validation

\- ChatGPT-style dark interface



\## Technology Stack



\### Frontend

\- HTML5

\- CSS3

\- JavaScript



\### Backend

\- Node.js

\- Express.js

\- REST API



\### Database

\- MongoDB

\- Mongoose



\### Artificial Intelligence

\- Ollama

\- Qwen2.5 7B



\### Supporting Libraries

\- Marked.js

\- DOMPurify

\- Highlight.js



\## System Architecture



Frontend Interface

&#x20;       |

Node.js and Express REST API

&#x20;       |

&#x20;  -----------------

&#x20;  |               |

MongoDB         Ollama AI

Database        Qwen2.5 7B



\## Project Structure



user-crud-api/

&#x20;   index.js

&#x20;   package.json

&#x20;   package-lock.json

&#x20;   README.md

&#x20;   public/

&#x20;       index.html

&#x20;       style.css

&#x20;       script.js



\## Installation and Setup



Prerequisites:



\- Node.js

\- MongoDB Community Server

\- Ollama

\- Qwen2.5 7B model



Install project dependencies:



&#x20;   npm install



Download the AI model:



&#x20;   ollama pull qwen2.5:7b



Ensure MongoDB and Ollama are running.



Start the application:



&#x20;   node index.js



Open the application:



&#x20;   http://localhost:3000/index.html



\## REST API Endpoints



| Method | Endpoint | Description |

|--------|----------|-------------|

| GET | /users | Retrieve all users |

| POST | /users | Create a user |

| PUT | /users/:id | Update a user |

| DELETE | /users/:id | Delete a user |

| POST | /ai | Process AI messages |

| GET | /chats | Retrieve conversations |

| GET | /chats/:id | Open a conversation |

| PATCH | /chats/:id | Rename a conversation |

| DELETE | /chats/:id | Delete a conversation |

| POST | /chats/:id/regenerate | Regenerate an eligible answer |



\## Example AI Commands



\- Show me all registered users.

\- Create a new user.

\- Update user ID 2 name to a new name.

\- Delete user ID 2.

\- Explain Python programming.

\- What did we discuss previously?



\## Security and Validation



\- Duplicate email validation

\- User input validation

\- Confirmation before AI-assisted user deletion

\- HTML sanitization for AI-generated responses

\- Restricted regeneration of database operations



\## Current Limitations



\- Designed for local, single-user operation.

\- Authentication is not yet implemented.

\- Conversation context is limited.

\- Formatting libraries currently require internet access.

\- Final integration and security checks are required.



\## Future Enhancements



\- Microservices architecture

\- API Gateway

\- JWT authentication

\- Login and registration

\- Role-based access control

\- Docker containerization

\- Fully offline formatting libraries

\- Cloud deployment



\## Conclusion



The project demonstrates the integration of artificial

intelligence, REST APIs, database management and modern

web development to provide an interactive conversational

user management system.



