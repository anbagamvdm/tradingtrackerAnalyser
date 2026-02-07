import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import Capital from '@/models/Capital';

export async function POST(request: Request) {
  try {
    await dbConnect();
    const data = await request.json();
    const capitalEntry = await Capital.create(data);
    return NextResponse.json({ success: true, data: capitalEntry }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
}

export async function GET() {
  try {
    await dbConnect();
    const transactions = await Capital.find({});
    return NextResponse.json({ success: true, data: transactions });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
}
