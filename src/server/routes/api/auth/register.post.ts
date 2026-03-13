import { defineEventHandler, readBody } from 'h3';
import { prisma } from '../../../../server/lib/prisma';
import bcrypt from 'bcryptjs';

interface RegisterBody {
    email: string;
    password: string;
    name?: string;
}

export default defineEventHandler(async (event) => {
    try {
        const body = await readBody<RegisterBody>(event);

        if (!body.email || !body.password) {
            return {
                success: false,
                message: 'Email e senha são obrigatórios'
            };
        }

        const usuarioExistente = await prisma.user.findUnique({
            where: { email: body.email }
        });

        if (usuarioExistente) {
            return {
                success: false,
                message: 'Este e-mail já está cadastrado'
            };
        }

        const hashedPassword = await bcrypt.hash(body.password, 10);

        const novoUsuario = await prisma.user.create({
            data: {
                email: body.email,
                password: hashedPassword,
                name: body.name || ''
            }
        });

        return {
            success: true,
            message: 'Usuário criado com sucesso!',
            user: {
                id: novoUsuario.id,
                email: novoUsuario.email,
                name: novoUsuario.name
            }
        };
    } catch (error) {
        console.error('Erro ao criar usuário:', error);
        return {
            success: false,
            message: 'Erro interno ao criar usuário'
        };
    }
});