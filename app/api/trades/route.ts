import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import Trade from '@/models/Trade';

export async function POST(req: Request) {
  try {
    await dbConnect();
    const body = await req.json();

    // Check for mandatory fields manually if needed, 
    // although Mongoose will throw a validation error.
    const trade = await Trade.create(body);

    return NextResponse.json({ success: true, data: trade }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 400 }
    );
  }
}

export async function GET() {
  try {
    await dbConnect();
    const trades = await Trade.find({});
    return NextResponse.json({ success: true, data: trades });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
}
