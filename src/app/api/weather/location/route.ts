import { NextRequest, NextResponse } from 'next/server';
import { searchWeatherLocations, WeatherServiceError } from '@/lib/weather';

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get('q')?.trim() || '';
  if (query.length < 2 || query.length > 100) {
    return NextResponse.json(
      { success: false, error: 'Enter a location with at least two characters.' },
      { status: 400 }
    );
  }

  try {
    const locations = await searchWeatherLocations(query);
    return NextResponse.json({ success: true, locations });
  } catch (error) {
    if (error instanceof WeatherServiceError) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 502 }
      );
    }

    console.error('Weather location search failed:', error);
    return NextResponse.json(
      { success: false, error: 'Could not search for that location.' },
      { status: 500 }
    );
  }
}
