import { defineEventHandler, readBody, getRouterParam, getHeader, createError } from 'h3';
import { prisma } from '../../../../lib/prisma';
import jwt from 'jsonwebtoken';

const SECRET = process.env['JWT_SECRET'] || 'chave-secreta-padrao-dev';

export default defineEventHandler(async (event) => {

    const authHeader = getHeader(event, 'Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
        throw createError({ statusCode: 401, message: 'Token não fornecido ou inválido' });
    }

    const token = authHeader.split(' ')[1];
    let userId: string;

    try {
        const decoded: any = jwt.verify(token, SECRET);
        userId = decoded.id;
    } catch (err) {
        throw createError({ statusCode: 401, message: 'Sessão inválida ou expirada' });
    }


    const id = getRouterParam(event, 'id');
    const body = await readBody(event);

    if (!id) {
        throw createError({ statusCode: 400, message: 'ID da transação é obrigatório' });
    }


    const existingTransaction = await prisma.transaction.findFirst({
        where: { id: id, userId: userId }
    });

    if (!existingTransaction) {
        throw createError({ statusCode: 404, message: 'Transação não encontrada ou acesso negado' });
    }


    try {
        const updatedTransaction = await prisma.transaction.update({
            where: { id: id },
            data: {
                description: body.description,
                amount: body.amount,
                type: body.type,
                category: body.category,
                date: body.date,
                status: body.status
            }
        });

        return {
            success: true,
            message: 'Transação atualizada com sucesso',
            data: updatedTransaction
        };

    } catch (error) {
        console.error('Erro ao atualizar transação:', error);
        throw createError({ statusCode: 500, message: 'Erro interno ao atualizar transação' });
    }
});
