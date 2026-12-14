import { NextRequest, NextResponse } from 'next/server';
import { fetchWeatherData, isValidCoordinates, WeatherServiceError } from '@/lib/weather';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const latitudeValue = searchParams.get('lat');
  const longitudeValue = searchParams.get('lng');
  const latitude = Number(latitudeValue);
  const longitude = Number(longitudeValue);

  if (!latitudeValue || !longitudeValue || !isValidCoordinates(latitude, longitude)) {
    return NextResponse.json(
      { success: false, error: 'A valid latitude and longitude are required.' },
      { status: 400 }
    );
  }

  try {
    const weather = await fetchWeatherData(latitude, longitude);
    return NextResponse.json({ success: true, weather });
  } catch (error) {
    if (error instanceof WeatherServiceError) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 502 }
      );
    }

    console.error('Weather API route failed:', error);
    return NextResponse.json(
      { success: false, error: 'Weather data is temporarily unavailable.' },
      { status: 500 }
    );
  }
}
