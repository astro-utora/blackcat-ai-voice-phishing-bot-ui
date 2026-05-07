# Avatar Mock Server

A comprehensive WebSocket server that simulates conversation history and avatar interactions for development and testing purposes. This server provides realistic conversation flows for testing avatar-based applications without requiring actual backend services.

## Overview

This mock server simulates a complete conversation WebSocket API that supports:
- Multiple conversation sessions
- Realistic conversation flows with natural timing
- **Audio chunk streaming with base64 encoded audio data**
- **Inbound and outbound audio direction support**
- WebSocket event broadcasting
- Call placement API for testing session initiation
- Phone number management with Excel file integration
- Spoof number management with Excel file integration
- Persona management with YAML file integration
- Pretext management with YAML file integration

## Quick Start

### Method 1: Using the Launcher Script (Recommended)
```bash
python server_launcher.py
```

### Method 2: Manual Setup
1. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

2. Start the server:
   ```bash
   python main.py
   ```

## Server Information

- **Host**: `0.0.0.0` (accessible from any network interface)
- **Port**: `8000`
- **HTTP API**: `http://localhost:8000`
- **WebSocket Base**: `ws://localhost:8000/ws/conversation`

## API Endpoints

### HTTP Endpoints

#### `GET /`
Returns server information and available endpoints.

**Response:**
```json
{
  "message": "Mock Avatar WebSocket Server with Audio Chunk Support",
  "endpoints": {
    "place_call": "POST http://localhost:8000/api/v1/call/place",
    "end_call": "DELETE http://localhost:8000/api/v1/calls/{call_id}",
    "sample_calls": "GET http://localhost:8000/api/v1/call/samples",
    "get_calls": "GET http://localhost:8000/calls",
    "phone_numbers": "GET http://localhost:8000/api/v1/phone-numbers",
    "spoof_numbers": "GET http://localhost:8000/api/v1/spoof-numbers",
    "personas": "GET http://localhost:8000/api/v1/personas",
    "pretexts": "GET http://localhost:8000/api/v1/pretexts",
    "global_conversation": "ws://localhost:8000/ws/conversation",
    "specific_call": "ws://localhost:8000/ws/conversation/{phone_number}"
  },
  "websocket_events": {
    "conversation_update": "Text conversation messages",
    "audio_chunk": "Base64 encoded audio with direction (inbound/outbound)",
    "call_event": "Call lifecycle events (started, ended)",
    "connection_established": "WebSocket connection confirmation"
  },
  "available_calls": ["+1234567890", "+1987654321", "+1555123456", "+1444789012"],
  "phone_numbers": {...}
}
```

#### `GET /calls`
Returns available mock conversation scenarios.

**Response:**
```json
{
  "calls": [
    {
      "phone_number": "+1234567890",
      "status": "available",
      "message_count": 6
    }
  ]
}
```

#### `GET /api/v1/phone-numbers`
Returns a list of phone numbers with associated information from an Excel file. The endpoint reads phone number data from `data/phone_numbers.xlsx` and returns structured contact information.

**Response:**
```json
{
  "phone_numbers": [
    {
      "phone_number": "+1234567890"
    },
    {
      "phone_number": "+1987654321"
    }
  ],
  "total_count": 8
}
```

**Response Fields:**
- `phone_numbers` (array): List of phone number records
  - `phone_number` (string): The phone number in international format
- `total_count` (number): Total number of phone numbers returned

**Error Responses:**
- `404 Not Found`: Excel file not found at expected location
- `500 Internal Server Error`: Excel file is empty or has incorrect format

**Excel File Format:**
The Excel file must be located at `data/phone_numbers.xlsx` and contain the following columns:
- `phone_number` - Phone number in string format

#### `GET /api/v1/spoof-numbers`
Returns a list of spoof numbers from an Excel file. The endpoint reads spoof number data from `data/spoof_numbers.xlsx` and returns structured spoof number information.

**Response:**
```json
{
  "spoof_numbers": [
    {
      "spoof_number": "+1800555123"
    },
    {
      "spoof_number": "+1888999456"
    }
  ],
  "total_count": 5
}
```

**Response Fields:**
- `spoof_numbers` (array): List of spoof number records
  - `spoof_number` (string): The spoof number in international format
- `total_count` (number): Total number of spoof numbers returned

**Error Responses:**
- `404 Not Found`: Excel file not found at expected location
- `500 Internal Server Error`: Excel file is empty or has incorrect format

**Excel File Format:**
The Excel file must be located at `data/spoof_numbers.xlsx` and contain the following columns:
- `spoof_number` - Spoof number in string format

#### `GET /api/v1/personas`
Returns a list of personas from a YAML file. The endpoint reads persona data from `data/personas.yaml` and returns structured persona information with ID and name.

**Response:**
```json
{
  "personas": [
    {
      "id": "sarah_compliance",
      "name": "Sarah",
      "avatar_id": "Ann_Therapist_public"
    },
    {
      "id": "emily_it_support",
      "name": "Emily",
      "avatar_id": "Elenora_IT_Sitting_public"
    },
    {
      "id": "jeremy_soc",
      "name": "Jeremy",
      "avatar_id": "Bryan_FitnessCoach_public"
    },
    {
      "id": "marta_endpoint",
      "name": "Marta",
      "avatar_id": "Shawn_Therapist_public"
    }
  ],
  "total_count": 4
}
```

**Response Fields:**
- `personas` (array): List of persona records
  - `id` (string): Unique identifier for the persona (e.g., "sarah_compliance")
  - `name` (string): Display name of the persona (e.g., "Sarah")
  - `avatar_id` (string): Avatar identifier for the persona (e.g., "Ann_Therapist_public")
- `total_count` (number): Total number of personas returned

**Error Responses:**
- `404 Not Found`: YAML file not found at expected location
- `500 Internal Server Error`: YAML file is malformed or has incorrect structure

**YAML File Format:**
The YAML file must be located at `data/personas.yaml` and follow this structure:
```yaml
personas:
  persona_id:
    name: "Display Name"
    avatar_id: "Avatar_Identifier"
    # other persona fields...
```

#### `GET /api/v1/pretexts`
Returns a list of pretexts from a YAML file. The endpoint reads pretext data from `data/pretexts.yaml` and returns structured pretext information with ID and objective.

**Response:**
```json
{
  "pretexts": [
    {
      "id": "medicare_compliance_check",
      "objective": "Verify store-level compliance with new Medicare/Medicaid security regulations"
    },
    {
      "id": "it_productivity_check",
      "objective": "Assess IT system performance and identify productivity improvements"
    },
    {
      "id": "physical_security_audit",
      "objective": "Conduct routine security verification and compliance check"
    },
    {
      "id": "endpoint_compliance_matrix",
      "objective": "Update endpoint security compliance documentation"
    }
  ],
  "total_count": 4
}
```

**Response Fields:**
- `pretexts` (array): List of pretext records
  - `id` (string): Unique identifier for the pretext (e.g., "medicare_compliance_check")
  - `objective` (string): Description of the pretext objective
- `total_count` (number): Total number of pretexts returned

**Error Responses:**
- `404 Not Found`: YAML file not found at expected location
- `500 Internal Server Error`: YAML file is malformed or has incorrect structure

**YAML File Format:**
The YAML file must be located at `data/pretexts.yaml` and follow this structure:
```yaml
pretexts:
  pretext_id:
    objective: "Description of pretext objective"
    # other pretext fields...
```

#### `POST /api/v1/call/place`
Places a call with specified parameters. Returns call information including unique call ID.

**Request Body:**
```json
{
  "phone_number": "923353709694",
  "persona_id": "tech_support",
  "pretext_id": "tech_support_verification", 
  "spoof_number": "923353709694",
  "use_random_target": false,
  "use_random_spoof": false
}
```

**Request Parameters:**
- `phone_number` (string, required): Target phone number to call
- `persona_id` (string, required): Persona/avatar to use for the call
- `pretext_id` (string, required): Pretext scenario for the call
- `spoof_number` (string, required): Number to display as caller ID
- `use_random_target` (boolean, required): Whether to use random target number
- `use_random_spoof` (boolean, required): Whether to use random spoof number

**Response:**
```json
{
  "call_id": "0547f6b7-c912-4bd5-b40f-b0e687dac24c",
  "status": "calling",
  "phone_number": "923353709694",
  "timestamp": "2025-01-27T22:31:17.938121"
}
```

**Response Fields:**
- `call_id` (string): Unique identifier for the placed call
- `status` (string): Current call status (always "calling" for new calls)
- `phone_number` (string): The phone number that was called
- `timestamp` (string): ISO timestamp when the call was placed

**Error Responses:**
- `400 Bad Request`: Missing required fields or invalid JSON
- `500 Internal Server Error`: Server-side error during call placement

#### `DELETE /api/v1/calls/{call_id}`
Ends an active call by call ID. Cancels the call simulation and notifies connected WebSocket clients.

**Path Parameters:**
- `call_id` (string, required): Unique identifier of the call to end

**Response:**
```json
{
  "status": "ended",
  "call_id": "0547f6b7-c912-4bd5-b40f-b0e687dac24c",
  "timestamp": "2025-01-27T22:35:42.123456"
}
```

**Response Fields:**
- `status` (string): Call status (always "ended" for successful termination)
- `call_id` (string): The identifier of the call that was ended
- `timestamp` (string): ISO timestamp when the call was ended

**Error Responses:**
- `404 Not Found`: Call with specified call_id does not exist
- `500 Internal Server Error`: Server-side error during call termination

#### `GET /api/v1/call/samples`
Returns enriched sample call data by combining phone number information from Excel with persona details from YAML configuration. This endpoint provides comprehensive call setup data with all necessary fields for call execution.

**Response:**
```json
{
  "samples": [
    {
      "persona": "sarah_compliance",
      "phone_number": "864-222-7300",
      "ivr_digits": "2,4",
      "lags": "10,5",
      "avatar_id": "Ann_Therapist_public",
      "default_pretext": "medicare_compliance_check"
    },
    {
      "persona": "emily_it_support",
      "phone_number": "951-601-3000",
      "ivr_digits": "5",
      "lags": "5",
      "avatar_id": "Elenora_IT_Sitting_public",
      "default_pretext": "it_productivity_check"
    }
  ],
  "total_count": 7
}
```

**Response Fields:**
- `samples` (array): List of enriched sample call records
  - `persona` (string): Persona identifier from Excel (e.g., "sarah_compliance")
  - `phone_number` (string): Target phone number from Excel
  - `ivr_digits` (string): IVR navigation sequence from Excel
  - `lags` (string): Timing delays between actions from Excel
  - `avatar_id` (string): Avatar identifier from persona YAML (e.g., "Ann_Therapist_public")
  - `default_pretext` (string): Default pretext ID from persona YAML (e.g., "medicare_compliance_check")
- `total_count` (number): Total number of sample call records returned

**Data Enrichment:**
The endpoint automatically enriches Excel data by:
1. Reading base call data from `data/phone_numbers.xlsx` (Persona, Phone Number, IVR Digits, Lags)
2. Looking up persona details in `data/personas.yaml`
3. Adding corresponding `avatar_id` and `default_pretext` fields from persona configuration
4. Using fallback values (`default_avatar`, `default_pretext`) if persona is not found

**Error Responses:**
- `404 Not Found`: Excel or YAML files not found at expected locations
- `500 Internal Server Error`: Files are empty, malformed, or missing required columns/sections

**File Dependencies:**
- Excel file: `data/phone_numbers.xlsx` with columns: `Persona`, `Phone Number`, `IVR Digits`, `Lags`
- YAML file: `data/personas.yaml` with personas section containing `avatar_id` and `default_pretext`

### WebSocket Endpoints

#### `ws://localhost:8000/ws/conversation`
Global conversation monitoring endpoint for all conversations.

#### `ws://localhost:8000/ws/conversation/{phone_number}`
Specific conversation monitoring for a particular phone number.

**Available Phone Numbers:**
- `+1234567890` - Customer support scenario (order inquiry)
- `+1987654321` - Billing update scenario  
- `+1555123456` - Technical support scenario (internet issues)
- `+1444789012` - General account support scenario (password reset)

## WebSocket Event Types

### Incoming Events (Client → Server)

#### `ping`
Heartbeat message to keep connection alive.
```json
{
  "type": "ping"
}
```

#### `get_history`
Request conversation history for a phone number.
```json
{
  "type": "get_history",
  "phone_number": "+1234567890"
}
```

#### `get_status`
Request current connection status.
```json
{
  "type": "get_status"
}
```

### Outgoing Events (Server → Client)

#### `connection_established`
Sent when WebSocket connection is established.
```json
{
  "type": "connection_established",
  "phone_number": "+1234567890",
  "timestamp": 1703123456.789
}
```

#### `pong`
Response to ping messages.
```json
{
  "type": "pong",
  "timestamp": 1703123456.789
}
```

#### `conversation_history`
Initial conversation history (starts empty, builds during simulation).
```json
{
  "type": "conversation_history",
  "phone_number": "+1234567890",
  "data": {
    "history": [],
    "total_messages": 0
  },
  "timestamp": 1703123456.789
}
```

#### `call_event`
Call lifecycle events (start/end).

**Call Started:**
```json
{
  "type": "call_event",
  "phone_number": "+1234567890",
  "data": {
    "type": "call_started",
    "phone_number": "+1234567890",
    "persona_id": "customer_support_agent",
    "pretext_id": "support_greeting",
    "timestamp": 1703123456.789
  },
  "timestamp": 1703123456.789
}
```

**Call Ended:**
```json
{
  "type": "call_event",
  "phone_number": "+1234567890",
  "data": {
    "type": "call_ended",
    "duration": 28,
    "total_messages": 6,
    "timestamp": 1703123456.789
  },
  "timestamp": 1703123456.789
}
```

#### `conversation_update`
Real-time conversation messages with natural timing.
```json
{
  "type": "conversation_update",
  "phone_number": "+1234567890",
  "data": {
    "role": "user",
    "content": "Hello, is this customer support?",
    "timestamp": 1703123456.789
  },
  "timestamp": 1703123456.789
}
```

#### `status`
Connection status information.
```json
{
  "type": "status",
  "data": {
    "phone_number": "+1234567890",
    "connected_at": 1703123426.789,
    "last_ping": 1703123456.789
  },
  "timestamp": 1703123456.789
}
```

#### `audio_chunk`
Real-time audio streaming events with base64 encoded audio data.
```json
{
  "type": "audio_chunk",
  "call_id": "550e8400-e29b-41d4-a716-446655440000",
  "data": {
    "audio": "UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=",
    "direction": "inbound",
    "timestamp": 1703123456.789
  }
}
```

**Audio Chunk Fields:**
- `call_id` (string): Unique identifier for the call session
- `data.audio` (string): Base64 encoded PCM audio data (16-bit, 16kHz)
- `data.direction` (string): Audio direction - `"inbound"` (user speaking) or `"outbound"` (agent speaking)
- `data.timestamp` (number): Unix timestamp when audio was captured

**Audio Format:**
- Sample Rate: 16,000 Hz
- Bit Depth: 16-bit signed integers
- Channels: Mono (1 channel)
- Encoding: PCM (Pulse Code Modulation)
- Container: Base64 encoded raw audio bytes

**Audio Direction:**
- `"inbound"`: Audio from the call recipient (user/customer)
- `"outbound"`: Audio from the call initiator (agent/avatar)

#### `error`
Error messages for invalid requests or server issues.
```json
{
  "type": "error",
  "data": {
    "message": "Invalid JSON format",
    "error": "JSON decode error"
  },
  "timestamp": 1703123456.789
}
```

## Conversation Scenarios

All conversation scenarios now include both text messages and corresponding audio chunks with realistic timing and direction.

### Customer Support (+1234567890)
A realistic customer service interaction about a recent order issue.
- **Duration**: ~20 seconds
- **Messages**: 6 exchanges
- **Audio Chunks**: 6 audio segments (3 inbound, 3 outbound)
- **Scenario**: Order inquiry and support

### Billing Support (+1987654321)  
A billing update conversation with security verification.
- **Duration**: ~19 seconds
- **Messages**: 6 exchanges
- **Audio Chunks**: 6 audio segments (3 inbound, 3 outbound)
- **Scenario**: Credit card update process

### Technical Support (+1555123456)
Technical support for internet connectivity issues.
- **Duration**: ~18 seconds
- **Messages**: 6 exchanges  
- **Audio Chunks**: 6 audio segments (3 inbound, 3 outbound)
- **Scenario**: Network troubleshooting

### Account Support (+1444789012)
General account support for password reset assistance.
- **Duration**: ~17 seconds
- **Messages**: 6 exchanges
- **Audio Chunks**: 6 audio segments (3 inbound, 3 outbound)
- **Scenario**: Password reset guidance

### Audio Simulation Features
- **Realistic Duration**: Audio length varies based on message content length
- **Natural Timing**: Audio chunks are sent before text messages (simulating speech-to-text processing)
- **Direction Support**: Proper inbound/outbound direction based on speaker role
- **Base64 Encoding**: All audio data is properly encoded for WebSocket transmission

## Testing 

### Testing Audio Chunk Events

#### Using JavaScript WebSocket
```javascript
class AudioChunkTester {
    constructor(phoneNumber) {
        this.phoneNumber = phoneNumber;
        this.socket = null;
        this.audioContext = null;
        this.connect();
    }
    
    async connect() {
        this.socket = new WebSocket(`ws://localhost:8000/ws/conversation/${this.phoneNumber}`);
        
        // Initialize Web Audio API
        this.audioContext = new (window.AudioContext || window.webkitAudioContext)({
            sampleRate: 16000
        });
        
        this.socket.onopen = () => {
            console.log('🔌 Connected to audio WebSocket');
        };
        
        this.socket.onmessage = (event) => {
            const message = JSON.parse(event.data);
            
            if (message.type === 'audio_chunk') {
                this.handleAudioChunk(message);
            } else if (message.type === 'conversation_update') {
                console.log(`💬 ${message.data.role}: ${message.data.content}`);
            }
        };
    }
    
    handleAudioChunk(message) {
        const { audio, direction, timestamp } = message.data;
        const callId = message.call_id;
        
        console.log(`🎵 Audio chunk received:`);
        console.log(`   Call ID: ${callId}`);
        console.log(`   Direction: ${direction}`);
        console.log(`   Audio length: ${audio.length} chars`);
        console.log(`   Timestamp: ${new Date(timestamp * 1000).toISOString()}`);
        
        // Optionally decode and play audio
        this.playAudioChunk(audio);
    }
    
    async playAudioChunk(base64Audio) {
        try {
            // Decode base64 to bytes
            const audioBytes = Uint8Array.from(atob(base64Audio), c => c.charCodeAt(0));
            
            // Convert to AudioBuffer (you may need additional processing for PCM data)
            // This is a simplified example - actual implementation may vary
            console.log(`🔊 Playing audio chunk (${audioBytes.length} bytes)`);
            
        } catch (error) {
            console.error('Error playing audio:', error);
        }
    }
}

// Test with a specific phone number
const tester = new AudioChunkTester('+1234567890');
```

#### Using Python WebSocket
```python
import asyncio
import websockets
import json
import base64
from datetime import datetime

async def test_audio_chunks():
    uri = "ws://localhost:8000/ws/conversation/+1234567890"
    
    async with websockets.connect(uri) as websocket:
        print("🔌 Connected to audio WebSocket")
        
        async for message in websocket:
            data = json.loads(message)
            
            if data["type"] == "audio_chunk":
                call_id = data["call_id"]
                audio_data = data["data"]
                direction = audio_data["direction"]
                audio_b64 = audio_data["audio"]
                timestamp = audio_data["timestamp"]
                
                print(f"🎵 Audio chunk received:")
                print(f"   Call ID: {call_id}")
                print(f"   Direction: {direction}")
                print(f"   Audio length: {len(audio_b64)} chars")
                print(f"   Timestamp: {datetime.fromtimestamp(timestamp)}")
                
                # Decode audio bytes
                audio_bytes = base64.b64decode(audio_b64)
                print(f"   Decoded bytes: {len(audio_bytes)}")
                print()
                
            elif data["type"] == "conversation_update":
                role = data["data"]["role"]
                content = data["data"]["content"]
                print(f"💬 {role}: {content}")
                print()

# Run the test
asyncio.run(test_audio_chunks())
```

#### Using cURL to trigger audio events
```bash
# Start WebSocket connection in one terminal
wscat -c ws://localhost:8000/ws/conversation/+1234567890

# The connection will automatically start sending audio chunks and conversation updates
# Audio chunks will appear as JSON messages with "type": "audio_chunk"
```

### Testing the Phone Numbers API

#### Using cURL
```bash
# Test phone numbers endpoint
curl -X GET http://localhost:8000/api/v1/phone-numbers
```

#### Using JavaScript Fetch
```javascript
// Test phone numbers API
async function testPhoneNumbers() {
  try {
    const response = await fetch('http://localhost:8000/api/v1/phone-numbers');
    const result = await response.json();
    console.log('Phone numbers:', result);
    // Expected: { phone_numbers: [...], total_count: number }
  } catch (error) {
    console.error('Error fetching phone numbers:', error);
  }
}

testPhoneNumbers();
```

#### Using Python Requests
```python
import requests

# Test phone numbers API
def test_phone_numbers():
    url = 'http://localhost:8000/api/v1/phone-numbers'
    
    try:
        response = requests.get(url)
        response.raise_for_status()
        result = response.json()
        print(f"Phone numbers retrieved: {result['total_count']}")
        for phone in result['phone_numbers']:
            print(f"  {phone['id']}: {phone['name']} ({phone['phone_number']}) - {phone['role']}")
        return result
    except requests.exceptions.RequestException as e:
        print(f"Error fetching phone numbers: {e}")
        return None

# Run test
test_phone_numbers()
```

### Testing the Spoof Numbers API

#### Using cURL
```bash
# Test spoof numbers endpoint
curl -X GET http://localhost:8000/api/v1/spoof-numbers
```

#### Using JavaScript Fetch
```javascript
// Test spoof numbers API
async function testSpoofNumbers() {
  try {
    const response = await fetch('http://localhost:8000/api/v1/spoof-numbers');
    const result = await response.json();
    console.log('Spoof numbers:', result);
    // Expected: { spoof_numbers: [...], total_count: number }
  } catch (error) {
    console.error('Error fetching spoof numbers:', error);
  }
}

testSpoofNumbers();
```

#### Using Python Requests
```python
import requests

# Test spoof numbers API
def test_spoof_numbers():
    url = 'http://localhost:8000/api/v1/spoof-numbers'
    
    try:
        response = requests.get(url)
        response.raise_for_status()
        result = response.json()
        print(f"Spoof numbers retrieved: {result['total_count']}")
        for spoof in result['spoof_numbers']:
            print(f"  {spoof['id']}: {spoof['spoof_number']}")
        return result
    except requests.exceptions.RequestException as e:
        print(f"Error fetching spoof numbers: {e}")
        return None

# Run test
test_spoof_numbers()
```

### Testing the Personas API

#### Using cURL
```bash
# Test personas endpoint
curl -X GET http://localhost:8000/api/v1/personas
```

#### Using JavaScript Fetch
```javascript
// Test personas API
async function testPersonas() {
  try {
    const response = await fetch('http://localhost:8000/api/v1/personas');
    const result = await response.json();
    console.log('Personas:', result);
    // Expected: { personas: [...], total_count: number }
  } catch (error) {
    console.error('Error fetching personas:', error);
  }
}

testPersonas();
```

#### Using Python Requests
```python
import requests

# Test personas API
def test_personas():
    url = 'http://localhost:8000/api/v1/personas'
    
    try:
        response = requests.get(url)
        response.raise_for_status()
        result = response.json()
        print(f"Personas retrieved: {result['total_count']}")
        for persona in result['personas']:
            print(f"  {persona['id']}: {persona['name']}")
        return result
    except requests.exceptions.RequestException as e:
        print(f"Error fetching personas: {e}")
        return None

# Run test
test_personas()
```

### Testing the Pretexts API

#### Using cURL
```bash
# Test pretexts endpoint
curl -X GET http://localhost:8000/api/v1/pretexts
```

#### Using JavaScript Fetch
```javascript
// Test pretexts API
async function testPretexts() {
  try {
    const response = await fetch('http://localhost:8000/api/v1/pretexts');
    const result = await response.json();
    console.log('Pretexts:', result);
    // Expected: { pretexts: [...], total_count: number }
  } catch (error) {
    console.error('Error fetching pretexts:', error);
  }
}

testPretexts();
```

#### Using Python Requests
```python
import requests

# Test pretexts API
def test_pretexts():
    url = 'http://localhost:8000/api/v1/pretexts'
    
    try:
        response = requests.get(url)
        response.raise_for_status()
        result = response.json()
        print(f"Pretexts retrieved: {result['total_count']}")
        for pretext in result['pretexts']:
            print(f"  {pretext['id']}: {pretext['objective']}")
        return result
    except requests.exceptions.RequestException as e:
        print(f"Error fetching pretexts: {e}")
        return None

# Run test
test_pretexts()
```

### Testing the Place Call API

#### Using cURL
```bash
# Test place call endpoint
curl -X POST http://localhost:8000/api/v1/call/place \
  -H "Content-Type: application/json" \
  -d '{
    "phone_number": "923353709694",
    "persona_id": "tech_support",
    "pretext_id": "tech_support_verification",
    "spoof_number": "923353709694", 
    "use_random_target": false,
    "use_random_spoof": false
  }'
```

#### Using JavaScript Fetch
```javascript
// Test place call API
async function testPlaceCall() {
  try {
    const response = await fetch('http://127.0.0.1:8000/api/v1/call/place', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        phone_number: '923353709694',
        persona_id: 'tech_support',
        pretext_id: 'tech_support_verification',
        spoof_number: '923353709694',
        use_random_target: false,
        use_random_spoof: false
      })
    });
    
    const result = await response.json();
    console.log('Call placed:', result);
    // Expected: { call_id: "...", status: "calling", phone_number: "...", timestamp: "..." }
  } catch (error) {
    console.error('Error placing call:', error);
  }
}

testPlaceCall();
```

#### Using Python Requests
```python
import requests
import json

# Test place call API
def test_place_call():
    url = 'http://localhost:8000/api/v1/call/place'
    payload = {
        'phone_number': '923353709694',
        'persona_id': 'tech_support', 
        'pretext_id': 'tech_support_verification',
        'spoof_number': '923353709694',
        'use_random_target': False,
        'use_random_spoof': False
    }
    
    try:
        response = requests.post(url, json=payload)
        response.raise_for_status()
        result = response.json()
        print(f"Call placed successfully: {result}")
        return result
    except requests.exceptions.RequestException as e:
        print(f"Error placing call: {e}")
        return None

# Run test
test_place_call()
```

### Testing the End Call API

#### Using cURL
```bash
# Test end call endpoint (replace with actual call_id from place call response)
curl -X DELETE http://localhost:8000/api/v1/calls/0547f6b7-c912-4bd5-b40f-b0e687dac24c
```

#### Using JavaScript Fetch
```javascript
// Test end call API
async function testEndCall(callId) {
  try {
    const response = await fetch(`http://127.0.0.1:8000/api/v1/calls/${callId}`, {
      method: 'DELETE'
    });
    
    const result = await response.json();
    console.log('Call ended:', result);
    // Expected: { status: "ended", call_id: "...", timestamp: "..." }
  } catch (error) {
    console.error('Error ending call:', error);
  }
}

// Use call_id from place call response
testEndCall('0547f6b7-c912-4bd5-b40f-b0e687dac24c');
```

#### Using Python Requests
```python
import requests

# Test end call API
def test_end_call(call_id):
    url = f'http://localhost:8000/api/v1/calls/{call_id}'
    
    try:
        response = requests.delete(url)
        response.raise_for_status()
        
        result = response.json()
        print('Call ended:', result)
        # Expected: { "status": "ended", "call_id": "...", "timestamp": "..." }
        
    except requests.exceptions.RequestException as e:
        print(f'Error ending call: {e}')

# Use call_id from place call response  
test_end_call('0547f6b7-c912-4bd5-b40f-b0e687dac24c')
```

### Testing the Sample Calls API

#### Using cURL
```bash
# Test sample calls endpoint
curl -X GET http://localhost:8000/api/v1/call/samples
```

#### Using JavaScript Fetch
```javascript
// Test sample calls API
async function testSampleCalls() {
  try {
    const response = await fetch('http://localhost:8000/api/v1/call/samples');
    const result = await response.json();
    console.log('Sample calls:', result);
    // Expected: { samples: [...], total_count: number }
  } catch (error) {
    console.error('Error fetching sample calls:', error);
  }
}

testSampleCalls();
```

#### Using Python Requests
```python
import requests

# Test sample calls API
def test_sample_calls():
    url = 'http://localhost:8000/api/v1/call/samples'
    
    try:
        response = requests.get(url)
        response.raise_for_status()
        result = response.json()
        print(f"Sample calls retrieved: {result['total_count']}")
        for sample in result['samples']:
            print(f"  {sample['persona']}: {sample['phone_number']}")
            print(f"    Avatar: {sample['avatar_id']}")
            print(f"    Pretext: {sample['default_pretext']}")
            print(f"    IVR: {sample['ivr_digits']}, Lags: {sample['lags']}")
        return result
    except requests.exceptions.RequestException as e:
        print(f"Error fetching sample calls: {e}")
        return None

# Run test
test_sample_calls()
```

## Testing with WebSocket Client

### JavaScript Example
```javascript
const socket = new WebSocket('ws://localhost:8000/ws/conversation/+1234567890');

socket.onopen = function(event) {
    console.log('Connected to mock server');
    
    // Request conversation history
    socket.send(JSON.stringify({
        type: 'get_history',
        phone_number: '+1234567890'
    }));
};

socket.onmessage = function(event) {
    const data = JSON.parse(event.data);
    console.log('Received:', data.type, data);
    
    if (data.type === 'conversation_update') {
        console.log(`${data.data.role}: ${data.data.content}`);
    }
};

// Send periodic ping
setInterval(() => {
    socket.send(JSON.stringify({type: 'ping'}));
}, 30000);
```

### Python Example
```python
import asyncio
import websockets
import json

async def test_websocket():
    uri = "ws://localhost:8000/ws/conversation/+1234567890"
    
    async with websockets.connect(uri) as websocket:
        # Send get history request
        await websocket.send(json.dumps({
            "type": "get_history",
            "phone_number": "+1234567890"
        }))
        
        # Listen for messages
        async for message in websocket:
            data = json.loads(message)
            print(f"Received: {data['type']}")
            
            if data['type'] == 'conversation_update':
                role = data['data']['role']
                content = data['data']['content']
                print(f"{role}: {content}")

asyncio.run(test_websocket())
```

## Development Notes

- Conversations automatically start 5 seconds after WebSocket connection
- Messages are sent with realistic delays (2-4 seconds between messages)
- **Audio chunks are sent before corresponding text messages (simulating speech-to-text processing)**
- **Audio duration varies based on message content length (average 150 words/minute)**
- **Audio direction is properly set: "inbound" for user, "outbound" for agent**
- Each phone number has a predefined conversation script
- Connections are managed per phone number with automatic cleanup
- All timestamps are Unix timestamps with millisecond precision
- The `/api/v1/call/place` endpoint generates unique UUIDs for each call
- Call placement logging includes persona and pretext information for debugging
- **Audio chunks use 16kHz, 16-bit PCM format encoded as base64**
- **Mock audio includes noise and variation for realistic testing**

## Files

- `main.py` - Main WebSocket server implementation
- `server_launcher.py` - Automated setup and launch script
- `requirements.txt` - Python dependencies
- `README.md` - This documentation

## Dependencies

- **FastAPI** - Modern web framework for building APIs
- **Uvicorn** - Lightning-fast ASGI server  
- **WebSockets** - WebSocket support for real-time communication
- **Pydantic** - Data validation for API request/response models
- **Pandas** - Data manipulation and analysis for Excel file reading
- **OpenPyXL** - Excel file reading and writing support
- **PyYAML** - YAML file parsing for persona configurations
- **UUID & Datetime** - Built-in Python modules for call ID generation and timestamps