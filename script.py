import os

# Create the complete project structure
project_structure = """
mental-health-platform/
├── frontend/                    # React.js Frontend
│   ├── public/
│   │   ├── index.html
│   │   └── manifest.json
│   ├── src/
│   │   ├── components/          # React Components
│   │   │   ├── Auth/
│   │   │   │   ├── Login.js
│   │   │   │   ├── Register.js
│   │   │   │   └── ProtectedRoute.js
│   │   │   ├── Dashboard/
│   │   │   │   ├── StudentDashboard.js
│   │   │   │   ├── CounselorDashboard.js
│   │   │   │   └── AdminDashboard.js
│   │   │   ├── Chat/
│   │   │   │   ├── ChatInterface.js
│   │   │   │   ├── MessageComponent.js
│   │   │   │   └── CrisisAlert.js
│   │   │   ├── Booking/
│   │   │   │   ├── BookingCalendar.js
│   │   │   │   ├── CounselorList.js
│   │   │   │   └── AppointmentForm.js
│   │   │   ├── Forum/
│   │   │   │   ├── ForumMain.js
│   │   │   │   ├── PostList.js
│   │   │   │   └── CreatePost.js
│   │   │   ├── Resources/
│   │   │   │   ├── ResourceLibrary.js
│   │   │   │   ├── VideoPlayer.js
│   │   │   │   └── Assessment.js
│   │   │   └── Common/
│   │   │       ├── Header.js
│   │   │       ├── Sidebar.js
│   │   │       └── LoadingSpinner.js
│   │   ├── hooks/               # Custom React Hooks
│   │   │   ├── useAuth.js
│   │   │   ├── useWebSocket.js
│   │   │   └── useLocalStorage.js
│   │   ├── services/            # API Services
│   │   │   ├── api.js
│   │   │   ├── authService.js
│   │   │   ├── chatService.js
│   │   │   ├── bookingService.js
│   │   │   └── analyticsService.js
│   │   ├── contexts/            # React Contexts
│   │   │   ├── AuthContext.js
│   │   │   ├── ThemeContext.js
│   │   │   └── NotificationContext.js
│   │   ├── utils/               # Utility Functions
│   │   │   ├── constants.js
│   │   │   ├── helpers.js
│   │   │   └── validators.js
│   │   ├── styles/              # CSS/SCSS Files
│   │   │   ├── globals.css
│   │   │   ├── components.css
│   │   │   └── themes.css
│   │   ├── App.js
│   │   ├── index.js
│   │   └── package.json
│   
├── backend/                     # Node.js Backend
│   ├── config/                  # Configuration Files
│   │   ├── database.js          # MongoDB Connection
│   │   ├── jwt.js               # JWT Configuration
│   │   ├── aws.js               # AWS Services Config
│   │   └── environment.js       # Environment Variables
│   ├── controllers/             # Route Controllers
│   │   ├── authController.js    # Authentication Logic
│   │   ├── userController.js    # User Management
│   │   ├── chatController.js    # AI Chat Logic
│   │   ├── bookingController.js # Appointment System
│   │   ├── forumController.js   # Peer Support
│   │   ├── resourceController.js# Resource Management
│   │   └── adminController.js   # Admin Analytics
│   ├── models/                  # MongoDB Models
│   │   ├── User.js              # User Schema
│   │   ├── Appointment.js       # Appointment Schema
│   │   ├── ChatSession.js       # Chat History Schema
│   │   ├── ForumPost.js         # Forum Post Schema
│   │   ├── Resource.js          # Resource Schema
│   │   └── Analytics.js         # Analytics Schema
│   ├── middleware/              # Express Middleware
│   │   ├── auth.js              # JWT Authentication
│   │   ├── roleCheck.js         # Role-based Access
│   │   ├── validation.js        # Input Validation
│   │   ├── rateLimit.js         # Rate Limiting
│   │   └── errorHandler.js      # Error Handling
│   ├── routes/                  # API Routes
│   │   ├── auth.js              # Authentication Routes
│   │   ├── users.js             # User Routes
│   │   ├── chat.js              # Chat Routes
│   │   ├── appointments.js      # Booking Routes
│   │   ├── forum.js             # Forum Routes
│   │   ├── resources.js         # Resource Routes
│   │   └── admin.js             # Admin Routes
│   ├── services/                # Business Logic Services
│   │   ├── aiService.js         # AI Integration (OpenAI/Gemini)
│   │   ├── emailService.js      # Email Notifications
│   │   ├── smsService.js        # SMS Notifications
│   │   ├── encryptionService.js # Data Encryption
│   │   ├── analyticsService.js  # Data Analytics
│   │   └── moderationService.js # Content Moderation
│   ├── utils/                   # Utility Functions
│   │   ├── logger.js            # Logging System
│   │   ├── validators.js        # Data Validation
│   │   ├── helpers.js           # Helper Functions
│   │   └── constants.js         # Application Constants
│   ├── websocket/               # Real-time Communication
│   │   ├── socketHandlers.js    # Socket Event Handlers
│   │   ├── chatHandler.js       # Chat WebSocket Logic
│   │   └── notificationHandler.js # Notification WebSocket
│   ├── tests/                   # Test Files
│   │   ├── unit/                # Unit Tests
│   │   ├── integration/         # Integration Tests
│   │   └── e2e/                 # End-to-End Tests
│   ├── app.js                   # Express App Configuration
│   ├── server.js                # Server Startup
│   └── package.json             # Node.js Dependencies
│   
├── mobile/                      # React Native Mobile App
│   ├── src/
│   │   ├── components/          # Mobile Components
│   │   ├── screens/             # Mobile Screens
│   │   ├── navigation/          # Navigation Setup
│   │   └── services/            # Mobile Services
│   ├── android/                 # Android Configuration
│   ├── ios/                     # iOS Configuration
│   └── package.json
│   
├── ai-services/                 # AI Integration Layer
│   ├── chatbot/
│   │   ├── nlp_processor.py     # Natural Language Processing
│   │   ├── intent_classifier.py # Intent Recognition
│   │   ├── response_generator.py# Response Generation
│   │   └── crisis_detector.py   # Crisis Detection AI
│   ├── analytics/
│   │   ├── sentiment_analysis.py # Sentiment Analysis
│   │   ├── trend_analyzer.py    # Usage Trend Analysis
│   │   └── risk_assessment.py   # Mental Health Risk Assessment
│   └── requirements.txt
│   
├── database/                    # Database Scripts
│   ├── migrations/              # Database Migrations
│   ├── seeds/                   # Sample Data
│   └── schemas/                 # Database Schemas
│   
├── deployment/                  # Deployment Configuration
│   ├── docker/
│   │   ├── Dockerfile.backend   # Backend Container
│   │   ├── Dockerfile.frontend  # Frontend Container
│   │   └── docker-compose.yml   # Multi-container Setup
│   ├── kubernetes/              # Kubernetes Configuration
│   ├── terraform/               # Infrastructure as Code
│   └── scripts/                 # Deployment Scripts
│   
├── docs/                        # Documentation
│   ├── api/                     # API Documentation
│   ├── setup/                   # Setup Instructions
│   └── architecture/            # System Architecture
│   
├── .env.example                 # Environment Variables Template
├── .gitignore                   # Git Ignore Rules
├── README.md                    # Project Documentation
└── LICENSE                      # License File
"""

print("COMPLETE PROJECT STRUCTURE:")
print("=" * 60)
print(project_structure)