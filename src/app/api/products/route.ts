
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const products = await prisma.product.findMany({
      orderBy: { createdAt: 'desc' }
    });
    return NextResponse.json(products);
  } catch (error) {
    return NextResponse.json({ error: 'Erro ao buscar produtos' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, location, sn, quantity, belongsTo, isMultiple, snList } = body;

    
    if (isMultiple && snList && snList.length > 0) {
      const creates = snList
        .filter((s: string) => s.trim() !== '')
        .map((serial: string) => {
          return prisma.product.create({
            data: {
              name,
              location,
              belongsTo: belongsTo || 'Matriz',
              sn: serial,
              quantity: 1,
              isBatch: true, 
            },
          });
        });
      
      await Promise.all(creates);
      return NextResponse.json({ message: 'Lote criado com sucesso' }, { status: 201 });
    } 
    

    else {
      const newProduct = await prisma.product.create({
        data: {
          name,
          location,
          sn: sn || null,
          quantity: Number(quantity) || 0,
          belongsTo: belongsTo || 'Matriz',
          isBatch: false, 
        },
      });
      return NextResponse.json(newProduct, { status: 201 });
    }
  } catch (error) {
    return NextResponse.json({ error: 'Erro ao criar produto' }, { status: 500 });
  }
}