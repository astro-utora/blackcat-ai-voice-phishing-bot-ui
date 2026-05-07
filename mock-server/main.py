"""
Mock WebSocket Server for Testing Avatar Integration
Simulates the conversation history websocket responses as documented in websocket_api_guide.md 
"""

import asyncio
import json
import time
import uvicorn
import uuid
from datetime import datetime
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from typing import Dict, List, Optional
from pydantic import BaseModel
import random
import pandas as pd
import os
import yaml
import base64
import struct
import math

app = FastAPI(title="Mock Avatar WebSocket Server", version="1.0.0")

# Enable CORS for frontend connection
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mock data for realistic simulation - Natural conversation flow
MOCK_CONVERSATIONS = {
    "+1234567890": [
        {"role": "user", "content": "Hello, is this customer support?", "delay": 2},
        {"role": "assistant", "content": "Yes, this is customer support. How can I help you today?", "delay": 3},
        {"role": "user", "content": "I'm having trouble with my recent order", "delay": 4},
        {"role": "assistant", "content": "I'd be happy to help you with your order. Can you provide your order number?", "delay": 3},
        {"role": "user", "content": "Sure, it's order #ORD-2024-001", "delay": 3},
        {"role": "assistant", "content": "Thank you. Let me look up your order details now.", "delay": 4},
    ],
    "+1987654321": [
        {"role": "user", "content": "Hi, I need to update my billing information", "delay": 3},
        {"role": "assistant", "content": "I can help you with billing. For security, can you verify your email?", "delay": 4},
        {"role": "user", "content": "It's john.doe@email.com", "delay": 2},
        {"role": "assistant", "content": "Perfect. What billing information would you like to update?", "delay": 3},
        {"role": "user", "content": "I need to change my credit card", "delay": 3},
        {"role": "assistant", "content": "I'll help you update that through our secure portal.", "delay": 4},
    ],
    "+1555123456": [
        {"role": "user", "content": "Is this tech support?", "delay": 2},
        {"role": "assistant", "content": "Yes, you've reached technical support. What can I help you with?", "delay": 3},
        {"role": "user", "content": "My internet connection keeps dropping", "delay": 4},
        {"role": "assistant", "content": "I understand how frustrating that is. Let's run some diagnostics.", "delay": 4},
        {"role": "user", "content": "Okay, what do you need me to do?", "delay": 2},
        {"role": "assistant", "content": "First, can you tell me what type of router you're using?", "delay": 3},
    ],
    "+1444789012": [
        {"role": "user", "content": "Hello, I have a question about my account", "delay": 2},
        {"role": "assistant", "content": "Hello! I'm here to help. What's your question?", "delay": 3},
        {"role": "user", "content": "How do I reset my password?", "delay": 3},
        {"role": "assistant", "content": "I can guide you through the password reset process step by step.", "delay": 4},
        {"role": "user", "content": "That would be great, thank you", "delay": 2},
        {"role": "assistant", "content": "Let's start by going to the login page and clicking 'Forgot Password'.", "delay": 3},
    ]
}

PHONE_NUMBERS = {
    "+1234567890": "+1234567890",
    "+1987654321": "+1987654321", 
    "+1555123456": "+1555123456",
    "+1444789012": "+1444789012"
}

def generate_mock_audio_chunk(duration_seconds: float = 2.0, sample_rate: int = 16000) -> str:
    """
    Generate mock audio data as base64 encoded PCM audio
    Creates a simple sine wave tone for testing purposes
    """
    # Calculate number of samples
    num_samples = int(duration_seconds * sample_rate)
    
    # Generate a simple sine wave (440 Hz - A4 note)
    frequency = 440.0
    audio_data = []
    
    for i in range(num_samples):
        # Generate sine wave sample
        t = i / sample_rate
        
        # Create a sine wave at 440Hz with envelope and variation
        sine_wave = math.sin(2.0 * math.pi * frequency * t)
        envelope = (0.5 + 0.3 * (i / num_samples)) * (1.0 - i / num_samples)  # fade in and out
        variation = random.uniform(0.8, 1.2)  # add some variation
        
        sample = int(32767 * 0.3 * sine_wave * envelope * variation)
        
        # Add some noise for realism
        noise = random.randint(-500, 500)
        sample = max(-32767, min(32767, sample + noise))
        
        # Pack as 16-bit signed integer (little-endian)
        audio_data.append(struct.pack('<h', sample))
    
    # Combine all samples
    audio_bytes = b''.join(audio_data)
    
    # Encode as base64
    return base64.b64encode(audio_bytes).decode('utf-8')

def generate_speech_audio_chunk(text_length: int, direction: str) -> str:
    """
    Generate mock audio that simulates speech duration based on text length
    """
    # Estimate speech duration (average 150 words per minute, 5 chars per word)
    chars_per_second = (150 * 5) / 60  # roughly 12.5 chars/second
    duration = max(0.5, text_length / chars_per_second)  # minimum 0.5 seconds
    
    # Add some variation based on direction
    if direction == "inbound":
        duration *= random.uniform(0.8, 1.2)  # User speech varies more
    else:
        duration *= random.uniform(0.9, 1.1)  # Agent speech more consistent
    
    return generate_mock_audio_chunk(duration)

class MockWebSocketManager:
    def __init__(self):
        self.active_connections: Dict[str, List[WebSocket]] = {}
        self.call_simulations: Dict[str, asyncio.Task] = {}
        self.active_calls: Dict[str, Dict] = {}  # Track calls by call_id
        
    async def connect(self, websocket: WebSocket, phone_number: str = None):
        await websocket.accept()
        
        if phone_number not in self.active_connections:
            self.active_connections[phone_number] = []
        self.active_connections[phone_number].append(websocket)
        
        # Send connection established message
        print(f"🔌 WebSocket connected for phone: {phone_number}")
        await self.send_message(websocket, {
            "type": "connection_established",
            "phone_number": phone_number,
            "timestamp": time.time()
        })
        print(f"📡 Connection established message sent for phone: {phone_number}")
        
        # Start call simulation if not already running
        if phone_number and phone_number not in self.call_simulations:
            self.call_simulations[phone_number] = asyncio.create_task(
                self.simulate_call(phone_number)
            )
    
    async def disconnect(self, websocket: WebSocket, phone_number: str = None):
        if phone_number in self.active_connections:
            if websocket in self.active_connections[phone_number]:
                self.active_connections[phone_number].remove(websocket)
            
            # If no more connections, stop simulation
            if not self.active_connections[phone_number] and phone_number in self.call_simulations:
                self.call_simulations[phone_number].cancel()
                del self.call_simulations[phone_number]
    
    async def send_message(self, websocket: WebSocket, message: dict):
        try:
            await websocket.send_text(json.dumps(message))
        except:
            pass  # Connection might be closed
    
    async def broadcast_to_call(self, phone_number: str, message: dict):
        if phone_number in self.active_connections:
            for websocket in self.active_connections[phone_number][:]:  # Copy list to avoid modification during iteration
                try:
                    await websocket.send_text(json.dumps(message))
                except:
                    # Remove dead connections
                    if websocket in self.active_connections[phone_number]:
                        self.active_connections[phone_number].remove(websocket)
    
    async def handle_client_message(self, websocket: WebSocket, message: str, phone_number: str = None):
        try:
            data = json.loads(message)
            message_type = data.get("type")
            
            if message_type == "ping":
                await self.send_message(websocket, {
                    "type": "pong",
                    "timestamp": time.time()
                })
            
            elif message_type == "get_history":
                target_phone_number = data.get("phone_number", phone_number)
                await self.send_conversation_history(websocket, target_phone_number)
            
            elif message_type == "get_status":
                await self.send_message(websocket, {
                    "type": "status",
                    "data": {
                        "phone_number": phone_number,
                        "connected_at": time.time() - 30,
                        "last_ping": time.time()
                    },
                    "timestamp": time.time()
                })
                
        except json.JSONDecodeError:
            await self.send_message(websocket, {
                "type": "error", 
                "data": {
                    "message": "Invalid JSON format",
                    "error": "JSON decode error"
                },
                "timestamp": time.time()
            })
    
    async def send_conversation_history(self, websocket: WebSocket, phone_number: str):
        # For testing, start with empty history - conversation will build as simulation runs
        await self.send_message(websocket, {
            "type": "conversation_history",
            "phone_number": phone_number,
            "data": {
                "history": [],  # Start fresh - no pre-existing conversation
                "total_messages": 0
            },
            "timestamp": time.time()
        })
    
    async def end_call(self, call_id: str):
        """End a call by call_id"""
        if call_id not in self.active_calls:
            raise HTTPException(status_code=404, detail=f"Call {call_id} not found")
        
        call_info = self.active_calls[call_id]
        phone_number = call_info.get("phone_number")
        
        # Cancel the call simulation if it exists
        if phone_number and phone_number in self.call_simulations:
            self.call_simulations[phone_number].cancel()
            del self.call_simulations[phone_number]
        
        # Send call ended event to all connected clients for this call
        if phone_number:
            await self.broadcast_to_call(phone_number, {
                "type": "call_event",
                "phone_number": phone_number,
                "data": {
                    "type": "call_ended",
                    "call_id": call_id,
                    "reason": "ended_by_request",
                    "timestamp": time.time()
                },
                "timestamp": time.time()
            })
        
        # Remove call from active calls
        del self.active_calls[call_id]
    
    async def simulate_call(self, phone_number: str):
        """Simulate a realistic call conversation with audio chunks"""
        try:
            # Generate a call_id for this simulation
            call_id = str(uuid.uuid4())
            
            # Send call started event
            await self.broadcast_to_call(phone_number, {
                "type": "call_event",
                "phone_number": phone_number,
                "data": {
                    "type": "call_started",
                    "call_id": call_id,
                    "phone_number": PHONE_NUMBERS.get(phone_number, "+1000000000"),
                    "persona_id": "customer_support_agent",
                    "pretext_id": "support_greeting",
                    "timestamp": time.time()
                },
                "timestamp": time.time()
            })
            
            # Wait for avatar session to be ready
            print(f"Waiting for avatar session to be ready for {phone_number}...")
            await asyncio.sleep(5)  # Natural delay for setup
            print(f"Starting conversation simulation for {phone_number}...")
            
            # Get conversation script for this call
            if phone_number in MOCK_CONVERSATIONS:
                conversation = MOCK_CONVERSATIONS[phone_number]
            else:
                # If phone number doesn't match, pick a random conversation as default
                available_conversations = list(MOCK_CONVERSATIONS.values())
                conversation = random.choice(available_conversations) if available_conversations else []
                print(f"Phone number {phone_number} not found in MOCK_CONVERSATIONS, using random conversation as default")
            message_count = 0
            
            # Send conversation messages with realistic timing and audio chunks
            for message in conversation:
                # Wait for the specified delay
                await asyncio.sleep(message["delay"])
                
                message_count += 1
                
                # Determine audio direction based on role
                direction = "inbound" if message["role"] == "user" else "outbound"
                
                # Generate mock audio chunk based on message content
                audio_data = generate_speech_audio_chunk(len(message["content"]), direction)
                
                # Send audio chunk first (simulates real-time audio streaming)
                audio_chunk_message = {
                    "type": "audio_chunk",
                    "call_id": call_id,
                    "data": {
                        "audio": audio_data,
                        "direction": direction,
                        "timestamp": time.time()
                    }
                }
                
                print(f"Sending {direction} audio chunk for: {message['content'][:30]}...")
                await self.broadcast_to_call(phone_number, audio_chunk_message)
                
                # Small delay between audio and text (simulates speech-to-text processing)
                await asyncio.sleep(0.5)
                
                # Send conversation update
                websocket_message = {
                    "type": "conversation_update", 
                    "phone_number": phone_number,
                    "data": {
                        "role": message["role"],
                        "content": message["content"],
                        "timestamp": time.time()
                    },
                    "timestamp": time.time()
                }
                
                print(f"Sending {message['role']} message: {message['content'][:50]}...")
                await self.broadcast_to_call(phone_number, websocket_message)
            
            # Wait a bit then end the call
            await asyncio.sleep(10)
            
            # Send call ended event
            await self.broadcast_to_call(phone_number, {
                "type": "call_event",
                "phone_number": phone_number,
                "data": {
                    "type": "call_ended",
                    "call_id": call_id,
                    "duration": sum(msg["delay"] for msg in conversation) + 12,  # Total duration
                    "total_messages": message_count,
                    "timestamp": time.time()
                },
                "timestamp": time.time()
            })
            
        except asyncio.CancelledError:
            # Simulation was cancelled (client disconnected)
            pass
        except Exception as e:
            # Send error message
            await self.broadcast_to_call(phone_number, {
                "type": "error",
                "data": {
                    "message": f"Simulation error: {str(e)}",
                    "error": "SIMULATION_ERROR"
                },
                "timestamp": time.time()
            })

# Pydantic models for API requests/responses
class PlaceCallRequest(BaseModel):
    phone_number: str
    persona_id: str
    pretext_id: str
    spoof_number: str
    use_random_target: bool
    use_random_spoof: bool

class PlaceCallResponse(BaseModel):
    call_id: str
    status: str
    phone_number: str
    timestamp: str

class PhoneNumberRecord(BaseModel):
    phone_number: str

class PhoneNumberListResponse(BaseModel):
    phone_numbers: List[PhoneNumberRecord]
    total_count: int

class SpoofNumberRecord(BaseModel):
    spoof_number: str

class SpoofNumberListResponse(BaseModel):
    spoof_numbers: List[SpoofNumberRecord]
    total_count: int

class PersonaRecord(BaseModel):
    id: str
    name: str
    avatar_id: str

class PersonaListResponse(BaseModel):
    personas: List[PersonaRecord]
    total_count: int

class PretextRecord(BaseModel):
    id: str
    objective: str

class PretextListResponse(BaseModel):
    pretexts: List[PretextRecord]
    total_count: int

class SampleCallRecord(BaseModel):
    persona: str
    phone_number: str
    ivr_digits: str
    lags: str
    avatar_id: str
    default_pretext: str

class SampleCallListResponse(BaseModel):
    samples: List[SampleCallRecord]
    total_count: int

class EndCallResponse(BaseModel):
    status: str
    call_id: str
    timestamp: str

# Create global manager instance
mock_manager = MockWebSocketManager()

@app.get("/")
async def root():
    return {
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
        "available_calls": list(PHONE_NUMBERS.keys()),
        "phone_numbers": PHONE_NUMBERS
    }

@app.get("/calls")
async def get_available_calls():
    """Get list of available mock calls"""
    return {
        "calls": [
            {
                "phone_number": phone_number,
                "status": "active" if phone_number in mock_manager.call_simulations else "available",
                "message_count": len(MOCK_CONVERSATIONS.get(phone_number, []))
            }
            for phone_number, phone in PHONE_NUMBERS.items()
        ]
    }

@app.get("/api/test-audio")
async def get_test_audio():
    """Generate test audio for debugging"""
    try:
        # Generate 1 second of test audio
        audio_data = generate_mock_audio_chunk(1.0)
        return {
            "audio": audio_data,
            "duration": 1.0,
            "sample_rate": 16000,
            "format": "16-bit PCM, mono, little-endian",
            "message": "Test audio generated successfully"
        }
    except Exception as e:
        return {
            "error": str(e),
            "message": "Failed to generate test audio"
        }

@app.get("/test-audio")
async def serve_audio_test_page():
    """Serve the audio test page"""
    return FileResponse("audio_test.html", media_type="text/html")

@app.get("/api/v1/phone-numbers", response_model=PhoneNumberListResponse)
async def get_phone_numbers():
    """Get list of phone numbers from Excel file"""
    excel_file_path = "data/phone_numbers.xlsx"
    
    try:
        # Check if Excel file exists
        if not os.path.exists(excel_file_path):
            raise HTTPException(status_code=404, detail="Phone numbers Excel file not found")
        
        # Read Excel file
        df = pd.read_excel(excel_file_path)
        
        # Validate required columns
        required_columns = ['phone_number']
        if not all(col in df.columns for col in required_columns):
            raise HTTPException(
                status_code=500, 
                detail=f"Excel file must contain columns: {', '.join(required_columns)}"
            )
        
        # Convert DataFrame to list of PhoneNumberRecord objects
        phone_numbers = []
        for _, row in df.iterrows():
            phone_number_record = PhoneNumberRecord(
                phone_number=str(row['phone_number'])
            )
            phone_numbers.append(phone_number_record)
        
        # Create response
        response = PhoneNumberListResponse(
            phone_numbers=phone_numbers,
            total_count=len(phone_numbers)
        )
        
        print(f"Returning {len(phone_numbers)} phone numbers from Excel file")
        
        return response
        
    except pd.errors.EmptyDataError:
        raise HTTPException(status_code=500, detail="Excel file is empty")
    except Exception as e:
        print(f"Error reading phone numbers: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error reading phone numbers: {str(e)}")

@app.get("/api/v1/spoof-numbers", response_model=SpoofNumberListResponse)
async def get_spoof_numbers():
    """Get list of spoof numbers from Excel file"""
    excel_file_path = "data/spoof_numbers.xlsx"
    
    try:
        # Check if Excel file exists
        if not os.path.exists(excel_file_path):
            raise HTTPException(status_code=404, detail="Spoof numbers Excel file not found")
        
        # Read Excel file
        df = pd.read_excel(excel_file_path)
        
        # Validate required columns
        required_columns = ['spoof_number']
        if not all(col in df.columns for col in required_columns):
            raise HTTPException(
                status_code=500, 
                detail=f"Excel file must contain columns: {', '.join(required_columns)}"
            )
        
        # Convert DataFrame to list of SpoofNumberRecord objects
        spoof_numbers = []
        for _, row in df.iterrows():
            spoof_number_record = SpoofNumberRecord(
                spoof_number=str(row['spoof_number'])
            )
            spoof_numbers.append(spoof_number_record)
        
        # Create response
        response = SpoofNumberListResponse(
            spoof_numbers=spoof_numbers,
            total_count=len(spoof_numbers)
        )
        
        print(f"Returning {len(spoof_numbers)} spoof numbers from Excel file")
        
        return response
        
    except pd.errors.EmptyDataError:
        raise HTTPException(status_code=500, detail="Excel file is empty")
    except Exception as e:
        print(f"Error reading spoof numbers: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error reading spoof numbers: {str(e)}")

@app.get("/api/v1/personas", response_model=PersonaListResponse)
async def get_personas():
    """Get list of personas from YAML file"""
    yaml_file_path = "data/personas.yaml"
    
    try:
        # Check if YAML file exists
        if not os.path.exists(yaml_file_path):
            raise HTTPException(status_code=404, detail="Personas YAML file not found")
        
        # Read YAML file
        with open(yaml_file_path, 'r', encoding='utf-8') as file:
            data = yaml.safe_load(file)
        
        # Validate structure
        if 'personas' not in data:
            raise HTTPException(
                status_code=500, 
                detail="YAML file must contain 'personas' section"
            )
        
        # Convert YAML data to list of PersonaRecord objects
        personas = []
        for persona_id, persona_data in data['personas'].items():
            if 'name' not in persona_data or 'avatar_id' not in persona_data:
                continue  # Skip personas without name or avatar_id
            
            persona_record = PersonaRecord(
                id=persona_id,
                name=persona_data['name'],
                avatar_id=persona_data['avatar_id']
            )
            personas.append(persona_record)
        
        # Create response
        response = PersonaListResponse(
            personas=personas,
            total_count=len(personas)
        )
        
        print(f"Returning {len(personas)} personas from YAML file")
        
        return response
        
    except yaml.YAMLError as e:
        raise HTTPException(status_code=500, detail=f"Error parsing YAML file: {str(e)}")
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail="Personas YAML file not found")
    except Exception as e:
        print(f"Error reading personas: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error reading personas: {str(e)}")

@app.get("/api/v1/pretexts", response_model=PretextListResponse)
async def get_pretexts():
    """Get list of pretexts from YAML file"""
    yaml_file_path = "data/pretexts.yaml"
    
    try:
        # Check if YAML file exists
        if not os.path.exists(yaml_file_path):
            raise HTTPException(status_code=404, detail="Pretexts YAML file not found")
        
        # Read YAML file
        with open(yaml_file_path, 'r', encoding='utf-8') as file:
            data = yaml.safe_load(file)
        
        # Validate structure
        if 'pretexts' not in data:
            raise HTTPException(
                status_code=500, 
                detail="YAML file must contain 'pretexts' section"
            )
        
        # Convert YAML data to list of PretextRecord objects
        pretexts = []
        for pretext_id, pretext_data in data['pretexts'].items():
            if 'objective' not in pretext_data:
                continue  # Skip pretexts without objective
            
            pretext_record = PretextRecord(
                id=pretext_id,
                objective=pretext_data['objective']
            )
            pretexts.append(pretext_record)
        
        # Create response
        response = PretextListResponse(
            pretexts=pretexts,
            total_count=len(pretexts)
        )
        
        print(f"Returning {len(pretexts)} pretexts from YAML file")
        
        return response
        
    except yaml.YAMLError as e:
        raise HTTPException(status_code=500, detail=f"Error parsing YAML file: {str(e)}")
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail="Pretexts YAML file not found")
    except Exception as e:
        print(f"Error reading pretexts: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error reading pretexts: {str(e)}")

@app.get("/api/v1/call/samples", response_model=SampleCallListResponse)
async def get_sample_calls():
    """Get list of sample calls from Excel file with enriched persona data"""
    excel_file_path = "data/phone_numbers.xlsx"
    personas_file_path = "data/personas.yaml"
    
    try:
        # Check if files exist
        if not os.path.exists(excel_file_path):
            raise HTTPException(status_code=404, detail="Phone numbers Excel file not found")
        
        if not os.path.exists(personas_file_path):
            raise HTTPException(status_code=404, detail="Personas YAML file not found")
        
        # Read Excel file
        df = pd.read_excel(excel_file_path)
        
        # Validate required columns
        required_columns = ['Persona', 'Phone Number', 'IVR Digits', 'Lags']
        missing_columns = [col for col in required_columns if col not in df.columns]
        if missing_columns:
            raise HTTPException(
                status_code=500, 
                detail=f"Excel file must contain columns: {', '.join(missing_columns)}"
            )
        
        # Read personas YAML file
        with open(personas_file_path, 'r', encoding='utf-8') as file:
            personas_data = yaml.safe_load(file)
        
        if 'personas' not in personas_data:
            raise HTTPException(
                status_code=500, 
                detail="Personas YAML file must contain 'personas' section"
            )
        
        # Convert DataFrame to list of SampleCallRecord objects with enriched data
        samples = []
        for _, row in df.iterrows():
            persona_id = str(row['Persona'])
            persona_info = personas_data['personas'].get(persona_id, {})
            
            # Get avatar_id and default_pretext from persona data, or use defaults
            avatar_id = persona_info.get('avatar_id', 'default_avatar')
            default_pretext = persona_info.get('default_pretext', 'default_pretext')
            
            sample_record = SampleCallRecord(
                persona=persona_id,
                phone_number=str(row['Phone Number']),
                ivr_digits=str(row['IVR Digits']),
                lags=str(row['Lags']),
                avatar_id=avatar_id,
                default_pretext=default_pretext
            )
            samples.append(sample_record)
        
        # Create response
        response = SampleCallListResponse(
            samples=samples,
            total_count=len(samples)
        )
        
        print(f"Returning {len(samples)} sample call records with enriched persona data")
        
        return response
        
    except pd.errors.EmptyDataError:
        raise HTTPException(status_code=500, detail="Excel file is empty")
    except yaml.YAMLError as e:
        raise HTTPException(status_code=500, detail=f"Error parsing personas YAML file: {str(e)}")
    except Exception as e:
        print(f"Error reading sample calls: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error reading sample calls: {str(e)}")

@app.post("/api/v1/call/place", response_model=PlaceCallResponse)
async def place_call(request: PlaceCallRequest):
    """Mock API endpoint to place a call"""
    # Generate a random UUID for the call
    call_id = str(uuid.uuid4())
    
    # Create ISO timestamp
    timestamp = datetime.utcnow().isoformat()
    
    # Register the call in the manager
    mock_manager.active_calls[call_id] = {
        "phone_number": request.phone_number,
        "persona_id": request.persona_id,
        "pretext_id": request.pretext_id,
        "spoof_number": request.spoof_number,
        "status": "calling",
        "timestamp": timestamp
    }
    
    # Create response
    response = PlaceCallResponse(
        call_id=call_id,
        status="calling",
        phone_number=request.phone_number,
        timestamp=timestamp
    )
    
    print(f"  Mock call placed: {call_id} to {request.phone_number}")
    print(f"   Persona: {request.persona_id}, Pretext: {request.pretext_id}")
    print(f"   Spoof number: {request.spoof_number}")
    
    return response

@app.delete("/api/v1/calls/{call_id}", response_model=EndCallResponse)
async def end_call(call_id: str):
    """End an active call"""
    try:
        await mock_manager.end_call(call_id)
        
        return EndCallResponse(
            status="ended",
            call_id=call_id,
            timestamp=datetime.utcnow().isoformat()
        )
        
    except HTTPException:
        raise  # Re-raise HTTPExceptions from the manager
    except Exception as e:
        print(f"Failed to end call {call_id}: {e}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to end call: {str(e)}"
        )

@app.websocket("/ws/conversation")
async def websocket_global_conversation(websocket: WebSocket):
    """WebSocket endpoint for global conversation monitoring"""
    await mock_manager.connect(websocket, "global")
    
    try:
        while True:
            try:
                message = await websocket.receive_text()
                await mock_manager.handle_client_message(websocket, message, "global")
            except WebSocketDisconnect:
                break
            except Exception as e:
                print(f"Error in global conversation WebSocket: {e}")
                break
    except WebSocketDisconnect:
        pass
    finally:
        await mock_manager.disconnect(websocket, "global")

@app.websocket("/ws/conversation/{phone_number}")
async def websocket_conversation_call(websocket: WebSocket, phone_number: str):
    """WebSocket endpoint for specific call conversation monitoring"""
    await mock_manager.connect(websocket, phone_number)
    
    try:
        while True:
            try:
                message = await websocket.receive_text()
                await mock_manager.handle_client_message(websocket, message, phone_number)
            except WebSocketDisconnect:
                break
            except Exception as e:
                print(f"Error in call {phone_number} WebSocket: {e}")
                break
    except WebSocketDisconnect:
        pass
    finally:
        await mock_manager.disconnect(websocket, phone_number)

if __name__ == "__main__":
    print("Starting Mock Avatar WebSocket Server...")
    print("Available test calls:")
    for phone_number, phone in PHONE_NUMBERS.items():
        print(f"   • {phone_number}: {phone}")
    print("\nServer will be available at:")
    print(" • HTTP: http://localhost:8000")
    print(" • WebSocket: ws://localhost:8000/ws/conversation/{phone_number}")
    print("\nReady for avatar testing!")
    
    uvicorn.run(
        app,
        host="0.0.0.0",
        port=8000,
        log_level="info"
    )