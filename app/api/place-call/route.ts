import { NextRequest, NextResponse } from 'next/server';

interface PlaceCallRequest {
  phone_number: string;
  persona_id: string;
  pretext_id: string;
  spoof_number: string;
  use_random_target: boolean;
  use_random_spoof: boolean;
  dtmf_digits?: string;
  lags?: string;
}

interface PlaceCallResponse {
  call_id: string;
  status: string;
  phone_number: string;
  timestamp: string;
}

export async function POST(request: NextRequest) {
  try {
    const body: PlaceCallRequest = await request.json();
    
    // Validate required fields
    if (!body.persona_id || !body.pretext_id) {
      return NextResponse.json(
        { error: 'Missing required fields: persona_id, pretext_id' },
        { status: 400 }
      );
    }
    
    // Validate that either phone_number is provided or use_random_target is true
    if (!body.phone_number && !body.use_random_target) {
      return NextResponse.json(
        { error: 'Either phone_number must be provided or use_random_target must be true' },
        { status: 400 }
      );
    }

    console.log('Place call request:', body);

    // Forward the request to the mock server
    const mockServerUrl = process.env.NEXT_PUBLIC_BACKEND_SERVER_URL || 'http://127.0.0.1:8000';
        
    // Using real mock server
    const response = await fetch(`${mockServerUrl}/api/v1/call/place`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'User-Agent': 'NextJS-Server'
      },
      body: JSON.stringify(body),
    });

    console.log('Mock server response status:', response.status);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Mock server error:', response.status, errorText);
      
      return NextResponse.json(
        { error: `Mock server error: ${response.status} ${errorText}` },
        { status: response.status }
      );
    }

    const result: PlaceCallResponse = await response.json();
    console.log('Call placed successfully:', result);

    return NextResponse.json(result, { status: 200 });
    
  } catch (error) {
    console.error('Error in place-call API:', error);
    
    const errorObj = error as Error;
    console.error('Error name:', errorObj?.name);
    console.error('Error message:', errorObj?.message);
    console.error('Error stack:', errorObj?.stack);
    
    if (error instanceof SyntaxError) {
      return NextResponse.json(
        { error: 'Invalid JSON in request body' },
        { status: 400 }
      );
    }
    
    // More specific error for fetch failures
    if (errorObj?.cause || errorObj?.message?.includes('fetch')) {
      return NextResponse.json(
        { error: `Network error: ${errorObj.message}` },
        { status: 503 }
      );
    }
    
    return NextResponse.json(
      { error: `Internal server error: ${errorObj?.message || 'Unknown error'}` },
      { status: 500 }
    );
  }
}