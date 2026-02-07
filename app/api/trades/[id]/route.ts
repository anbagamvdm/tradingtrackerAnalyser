import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import Trade from '@/models/Trade';

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    await dbConnect();
    const body = await request.json();

    const updatedTrade = await Trade.findByIdAndUpdate(id, body, {
      new: true,
      runValidators: true,
    });

    if (!updatedTrade) {
      return NextResponse.json({ success: false, error: 'Trade not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: updatedTrade });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    await dbConnect();
    
    const deletedTrade = await Trade.findByIdAndDelete(id);

    if (!deletedTrade) {
      return NextResponse.json({ success: false, error: 'Trade not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: {} });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
}
