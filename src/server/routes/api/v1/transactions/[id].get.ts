import { defineEventHandler, getRouterParam, getHeader, createError } from 'h3';
import { prisma } from '../../../../lib/prisma';
import jwt from 'jsonwebtoken';

const SECRET = process.env['JWT_SECRET'] || 'chave-secreta-padrao-dev';

export default defineEventHandler(async (event) => {

    const authHeader = getHeader(event, 'Authorization');
    if (!authHeader) {
        throw createError({ statusCode: 401, message: 'Token não fornecido' });
    }

    const token = authHeader.replace('Bearer ', '');
    let userId: string;

    try {
        const decoded: any = jwt.verify(token, SECRET);
        userId = decoded.userId;
    } catch (e) {
        throw createError({ statusCode: 401, message: 'Token inválido' });
    }


    const id = getRouterParam(event, 'id');

    if (!id) {
        throw createError({ statusCode: 400, message: 'ID inválido' });
    }


    const transaction = await prisma.transaction.findFirst({
        where: {
            id: id,
            userId: userId
        }
    });

    if (!transaction) {
        throw createError({ statusCode: 404, message: 'Transação não encontrada' });
    }

    return {
        success: true,
        data: transaction
    };
});
