import { NextRequest, NextResponse } from 'next/server';
import { PhoneNumberListResponse } from '../../types/phone-numbers';

export async function GET(request: NextRequest) {
  try {
    console.log('Fetching phone numbers from server...');

    const mockServerUrl = process.env.NEXT_PUBLIC_BACKEND_SERVER_URL || 'http://127.0.0.1:8000';
        
    const response = await fetch(`${mockServerUrl}/api/v1/phone-numbers`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'User-Agent': 'NextJS-Server'
      },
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

    const result: PhoneNumberListResponse = await response.json();
    console.log('Phone numbers fetched successfully:', result.total_count, 'phone numbers');

    return NextResponse.json(result, { status: 200 });
    
  } catch (error) {
    console.error('Error in phone-numbers API:', error);
    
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
