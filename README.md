# Interactive Avatar Next.js Demo

A real-time conversational AI avatar application built with Next.js and HeyGen's Streaming Avatar SDK. This demo showcases interactive voice conversations with AI avatars, complete with realistic conversation scenarios and WebSocket-based real-time communication.

![Demo](public/demo-01.png)

![Demo](public/demo-02.png)

## 🌟 Features

- **Real-time Avatar Conversations**: Interactive voice-based conversations with AI avatars
- **Multiple Avatar Personas**: Choose from various professional avatars (therapists, doctors, fitness coaches, tech experts)
- **WebSocket Integration**: Real-time conversation updates and message streaming
- **Mock Conversation Server**: Built-in testing server with realistic conversation scenarios
- **Call Placement API**: Integrated call placement system with mock server backend
- **Professional UI**: Clean, responsive interface built with Tailwind CSS and Radix UI
- **Conversation History**: Track and review conversation history in real-time
- **Connection Management**: Robust connection handling with automatic reconnection
- **Call Simulation**: Simulate phone-based conversations with different scenarios
- **Error Handling**: Graceful error handling with user-friendly error messages

## 🎭 Available Avatars

- **Ann Therapist** - Professional therapy sessions
- **Shawn Therapist** - Alternative therapy persona  
- **Bryan Fitness Coach** - Fitness and health guidance
- **Dexter Doctor** - Medical consultations
- **Elenora Tech Expert** - IT and technical support

## 📋 Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** (v18 or higher)
- **pnpm** (recommended) or npm/yarn
- **Python 3.7+** (for the mock server)
- **HeyGen API Key** (sign up at [HeyGen](https://heygen.com))

## 🚀 Quick Start

### 1. Clone the Repository

```bash
git clone <repository-url>
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Environment Setup

Create a `.env` file in the root directory:

```env
HEYGEN_API_KEY=your_heygen_api_key_here
NEXT_PUBLIC_BASE_API_URL=https://api.heygen.com
NEXT_PUBLIC_BACKEND_WS_URL=ws://127.0.0.1:8000
NEXT_PUBLIC_BACKEND_SERVER_URL=http://127.0.0.1:8000
```

### 4. Start the Development Server

```bash
npm run dev
```

The application will be available at `http://localhost:3000`.

### 5. Start the Mock Server (Optional)

For testing conversation scenarios:

```bash
cd mock-server
python server_launcher.py
```

The mock server will be available at `http://localhost:8000`.

## 🔧 Configuration

### Avatar Configuration

Edit `app/lib/constants.ts` to modify available avatars:

```typescript
export const AVATARS = [
  {
    avatar_id: "your_avatar_id",
    name: "Avatar Name",
  },
  // Add more avatars...
];
```

## 🎯 Usage

### Starting a Conversation

1. **Launch the Application**: Open `http://localhost:3000`
2. **Configure Avatar**: Select your preferred avatar and voice settings
3. **Choose Phone Number**: Select from available phone number scenarios
4. **Start Session**: Click to initialize the session (this will place the call via API)
5. **Call Placement**: The system automatically places a call using the selected persona and phone number
6. **Begin Conversation**: Upon successful call placement, the avatar session starts and conversation begins

### Call Placement Integration

The application now includes an integrated call placement system:

- **Automatic API Call**: When you click "Start Session", the app first calls the `/api/place-call` endpoint
- **Error Handling**: If the call placement fails, you'll see an error message and remain on the configuration page
- **Success Flow**: If successful, the app proceeds to the avatar interface as usual
- **Mock Integration**: Uses the mock server's `/api/v1/call/place` endpoint for testing

### Mock Conversation Scenarios

The mock server provides several pre-built scenarios:

- **Customer Support** (`+1234567890`): Order inquiry and support
- **Billing Support** (`+1987654321`): Credit card update process  
- **Technical Support** (`+1555123456`): Network troubleshooting
- **Account Support** (`+1444789012`): Password reset assistance

### Conversation Features

- **Real-time Chat**: Messages appear instantly during conversations
- **Voice Interaction**: Speak naturally with the avatar
- **Interrupt Capability**: Interrupt the avatar mid-conversation
- **Connection Status**: Monitor connection quality and status
- **History Tracking**: Review complete conversation history

## 🛠️ Development

### Project Structure

```
InteractiveAvatarNextJSDemo/
├── app/                          # Next.js app directory
│   ├── api/get-access-token/     # HeyGen token API endpoint
│   │   └── route.ts              # Token generation API route
│   ├── api/place-call/           # Call placement API endpoint
│   │   └── route.ts              # Call placement API route
│   ├── lib/                      # Shared utilities and constants
│   │   └── constants.ts          # Avatar configurations
│   ├── error.tsx                 # Error boundary page
│   ├── layout.tsx                # Root layout component
│   └── page.tsx                  # Main application page
├── components/                   # React components
│   ├── avatar/                   # Avatar-specific components
│   │   ├── AvatarConfig.tsx      # Avatar configuration panel
│   │   ├── AvatarSection.tsx     # Main avatar display section
│   │   └── AvatarVideo.tsx       # Video stream component
│   ├── call/                     # Call management components
│   │   ├── CallConfig.tsx        # Call configuration interface
│   │   ├── CallStatusBanner.tsx  # Call status indicators
│   │   ├── ConversationHistory.tsx # Chat history display
│   │   └── SessionConfig.tsx     # Session setup interface
│   ├── hooks/                    # Custom React hooks
│   │   ├── context.tsx           # React context providers
│   │   ├── useAvatarSpeechQueue.ts # Avatar speech management
│   │   ├── useBackendWebSocket.ts # WebSocket connections
│   │   ├── useConnectionQuality.ts # Connection monitoring
│   │   ├── useInterrupt.ts       # Conversation interruption
│   │   ├── useMessageHistory.ts  # Message tracking
│   │   ├── useStreamingAvatarSession.ts # Avatar session management
│   │   ├── useWebSocketConnection.ts # Core WebSocket logic
│   │   ├── useWebSocketHeartbeat.ts # Connection heartbeat
│   │   ├── useWebSocketMessages.ts # Message handling
│   │   ├── useWebSocketReconnection.ts # Auto-reconnection
│   │   └── index.ts              # Hook exports
│   ├── layout/                   # Layout components
│   │   ├── ConnectionStatusPanel.tsx # Status monitoring panel
│   │   ├── NavBar.tsx            # Navigation bar
│   │   └── SessionHeader.tsx     # Session header display
│   ├── ui/                       # Reusable UI components
│   │   ├── Button.tsx            # Button component
│   │   ├── Field.tsx             # Form field wrapper
│   │   ├── Icons.tsx             # Icon components
│   │   ├── Input.tsx             # Input component
│   │   ├── Select.tsx            # Select dropdown
│   │   └── index.ts              # UI component exports
│   └── AppContainer.tsx          # Main app container
├── mock-server/                  # WebSocket testing server
│   ├── main.py                   # Server implementation
│   ├── server_launcher.py        # Automated launcher
│   ├── requirements.txt          # Python dependencies
│   └── README.md                 # Mock server documentation
├── public/                       # Static assets
│   ├── blackcat-logo.png         # Application logo
│   └── demo.png                  # Demo screenshot
├── styles/                       # Global styles
│   └── globals.css               # Global CSS styles
├── eslint.config.mjs             # ESLint configuration
├── next.config.js                # Next.js configuration
├── package.json                  # Node.js dependencies
├── postcss.config.js             # PostCSS configuration
├── tailwind.config.js            # Tailwind CSS configuration
├── tsconfig.json                 # TypeScript configuration
└── LICENSE                       # MIT license
```

### Key Components

- **`AppContainer.tsx`**: Main application logic and state management
- **`useStreamingAvatarSession.ts`**: Core avatar session management
- **`useBackendWebSocket.ts`**: WebSocket connection handling
- **`ConversationHistory.tsx`**: Real-time conversation display
- **`AvatarSection.tsx`**: Avatar video and controls

### Custom Hooks

- **`useStreamingAvatarSession`**: Manages HeyGen avatar lifecycle
- **`useBackendWebSocket`**: Handles WebSocket connections and events
- **`useMessageHistory`**: Tracks conversation messages
- **`useInterrupt`**: Manages conversation interruption
- **`useConnectionQuality`**: Monitors connection status

## 🧪 Testing

### Mock Server Testing

Start the mock server and test WebSocket connections:

```bash
cd mock-server
python server_launcher.py
```

For detailed mock server documentation and API reference, see [Mock Server README](mock-server/README.md).

## 📚 API Reference

### Environment Variables

| Variable | Description | Required | Default |
|----------|-------------|----------|---------|
| `HEYGEN_API_KEY` | Your HeyGen API key | Yes | - |
| `NEXT_PUBLIC_BASE_API_URL` | HeyGen API base URL | Yes | - |
| `NEXT_PUBLIC_BACKEND_WS_URL` | Backend or Mock server WebSocket URL for conversation updates | No | `ws://127.0.0.1:8000` |
| `NEXT_PUBLIC_BACKEND_SERVER_URL` | Server HTTP URL for API calls | No | `http://127.0.0.1:8000` |

### API Endpoints

#### Next.js API Routes

- **`POST /api/get-access-token`**: Generates HeyGen access tokens
- **`POST /api/place-call`**: Places a call through the mock server

#### Mock Server API Endpoints

- **`GET /`**: Server status and available endpoints
- **`GET /calls`**: List of available mock calls
- **`POST /api/v1/call/place`**: Place a call (returns call ID, status, and timestamp)
- **`WebSocket /ws/conversation`**: Global conversation monitoring
- **`WebSocket /ws/conversation/{phone_number}`**: Specific call conversation monitoring


### WebSocket Events

The application handles various WebSocket events:

- **`connection_established`**: Initial connection confirmation
- **`conversation_history`**: Historical message data
- **`conversation_update`**: New message in real-time
- **`call_event`**: Call start/end notifications
- **`error`**: Error handling and reporting

## 🔗 Links

- [HeyGen Streaming Avatar SDK](https://github.com/HeyGen-Official/StreamingAvatarSDK)
- [HeyGen API Documentation](https://docs.heygen.com/)
- [Next.js Documentation](https://nextjs.org/docs)

## 🆘 Troubleshooting

### Common Issues

**Avatar won't start:**
- Verify your HeyGen API key is correct
- Check that the API key has sufficient credits
- Ensure stable internet connection

**Call placement fails:**
- Ensure the mock server is running on `http://127.0.0.1:8000`
- Check that the `/api/v1/call/place` endpoint is accessible
- Verify `NEXT_PUBLIC_BACKEND_SERVER_URL` environment variable if using a different URL
- Check browser console for detailed error messages

**WebSocket connection fails:**
- Make sure the mock server is running (if using mock scenarios)
- Check console for connection errors
- Verify firewall settings

**"Network error: fetch failed":**
- This usually indicates the mock server is not running
- Start the mock server with `cd mock-server && python main.py`
- Verify the server is accessible at `http://localhost:8000`

### Getting Help

For support and questions:
1. Check the console logs for detailed error messages
2. Review the mock server logs if using local testing
3. Ensure all environment variables are properly configured
4. Verify HeyGen API key permissions and credits