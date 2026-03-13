import { defineEventHandler, readBody, getHeader, createError } from 'h3';
import { prisma } from '../../../../lib/prisma';
import jwt from 'jsonwebtoken';
import { addMonths } from 'date-fns';

const SECRET = process.env['JWT_SECRET'] || 'chave-secreta-padrao-dev';


interface CreateTransactionBody {
    description: string;
    amount: number;
    type: 'income' | 'expense';
    category: string;
    date: string;
    status: 'Pago' | 'Pendente';


    installments?: number;
    isInstallment?: boolean;
}

export default defineEventHandler(async (event) => {

    const authHeader = getHeader(event, 'Authorization');
    if (!authHeader) throw createError({ statusCode: 401, message: 'Token não fornecido' });
    const token = authHeader.replace('Bearer ', '');
    let userId: string;
    try {
        const decoded: any = jwt.verify(token, SECRET);
        userId = decoded.userId;
    } catch (e) {
        throw createError({ statusCode: 401, message: 'Token inválido' });
    }

    const body = await readBody<CreateTransactionBody>(event);

    if (!body.description || !body.amount || !body.category) {
        throw createError({ statusCode: 400, message: 'Dados incompletos' });
    }

    try {
        const baseDate = new Date(body.date);


        if (body.isInstallment && body.installments && body.installments > 1) {


            const installmentValue = Number(body.amount) / body.installments;



            const parentTransaction = await prisma.transaction.create({
                data: {
                    description: `${body.description} (Total)`,
                    amount: Number(body.amount),
                    type: body.type,
                    category: body.category,
                    status: body.status,
                    date: baseDate,
                    userId: userId,
                    totalInstallments: body.installments,

                }
            });



            const installmentsData = Array.from({ length: body.installments }).map((_, index) => {
                const installmentNumber = index + 1;


                const installmentDate = addMonths(baseDate, index);

                return prisma.transaction.create({
                    data: {
                        description: `${body.description} (${installmentNumber}/${body.installments})`,
                        amount: installmentValue,
                        type: body.type,
                        category: body.category,
                        status: index === 0 ? body.status : 'Pendente',
                        date: installmentDate,
                        userId: userId,
                        parentId: parentTransaction.id,
                        installmentNumber: installmentNumber,
                        totalInstallments: body.installments
                    }
                });
            });

            await prisma.$transaction(installmentsData);

            return {
                success: true,
                message: `Compra parcelada em ${body.installments}x criada com sucesso!`,
                data: parentTransaction
            };

        } else {

            const transaction = await prisma.transaction.create({
                data: {
                    description: body.description,
                    amount: Number(body.amount),
                    type: body.type,
                    category: body.category,
                    status: body.status,
                    date: baseDate,
                    userId: userId
                }
            });

            return {
                success: true,
                message: 'Transação criada com sucesso',
                data: transaction
            };
        }

    } catch (error) {
        console.error('Erro ao criar transação:', error);
        throw createError({ statusCode: 500, message: 'Erro interno ao salvar transação' });
    }
});
