import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const cameras = await prisma.camera.findMany({
      orderBy: { createdAt: 'desc' }
    });
    return NextResponse.json(cameras);
  } catch (error) {
    return NextResponse.json({ error: 'Erro ao buscar câmeras' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const newCamera = await prisma.camera.create({
      data: {
        name: body.name,
        brand: body.brand,
        location: body.location,
        type: body.type,
        sn: body.sn || null,
      },
    });
    return NextResponse.json(newCamera, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: 'Erro ao cadastrar câmera' }, { status: 500 });
  }
}