import { NextRequest, NextResponse } from 'next/server';

interface EndCallResponse {
  status: string;
  call_id: string;
  timestamp: string;
}

interface RouteParams {
  params: {
    call_id: string;
  };
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const { call_id } = params;
    
    // Validate call_id parameter
    if (!call_id) {
      return NextResponse.json(
        { error: 'Missing required parameter: call_id' },
        { status: 400 }
      );
    }

    console.log('End call request for call_id:', call_id);

    // Forward the request to the mock server
    const mockServerUrl = process.env.NEXT_PUBLIC_BACKEND_SERVER_URL || 'http://127.0.0.1:8000';
        
    const response = await fetch(`${mockServerUrl}/api/v1/calls/${call_id}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'User-Agent': 'NextJS-Server'
      }
    });

    console.log('Mock server response status:', response.status);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Mock server error:', response.status, errorText);
      
      // Handle specific error cases
      if (response.status === 404) {
        return NextResponse.json(
          { error: `Call ${call_id} not found` },
          { status: 404 }
        );
      }
      
      return NextResponse.json(
        { error: `Mock server error: ${response.status} ${errorText}` },
        { status: response.status }
      );
    }

    const result: EndCallResponse = await response.json();
    console.log('Call ended successfully:', result);

    return NextResponse.json(result, { status: 200 });
    
  } catch (error) {
    console.error('Error in end-call API:', error);
    
    const errorObj = error as Error;
    console.error('Error name:', errorObj?.name);
    console.error('Error message:', errorObj?.message);
    console.error('Error stack:', errorObj?.stack);
    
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
