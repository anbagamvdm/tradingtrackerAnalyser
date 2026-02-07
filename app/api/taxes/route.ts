import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import Tax from '@/models/Tax';

export async function POST(request: Request) {
  try {
    await dbConnect();
    const data = await request.json();
    const taxEntry = await Tax.create(data);
    return NextResponse.json({ success: true, data: taxEntry }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
}

export async function GET() {
  try {
    await dbConnect();
    const taxes = await Tax.find({});
    return NextResponse.json({ success: true, data: taxes });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
}
