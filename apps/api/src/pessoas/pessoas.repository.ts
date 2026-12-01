import { Injectable } from '@nestjs/common';
import type { Papel } from '../generated/prisma/enums';
import { PrismaService } from '../prisma/prisma.service';

const SELECT_PUBLICO = {
  id: true,
  nome: true,
  email: true,
  papel: true,
  ativo: true,
  criadoEm: true,
} as const;

export interface NovaPessoa {
  nome: string;
  email: string;
  senhaHash: string;
  telefone: string | null;
  papel: Papel;
  aluno?: {
    matricula: string;
    curso: string;
    periodo: number;
  };
  orientador?: { areaAtuacao: string; limiteOrientandos?: number };
  avaliador?: { areaAtuacao: string; instituicao: string };
  coordenador?: { departamento: string };
}

@Injectable()
export class PessoasRepository {
  constructor(private readonly prisma: PrismaService) {}

  buscarPorEmail(email: string) {
    return this.prisma.pessoa.findUnique({ where: { email } });
  }

  buscarPublicoPorId(id: number) {
    return this.prisma.pessoa.findUnique({
      where: { id },
      select: SELECT_PUBLICO,
    });
  }

  async matriculaExiste(matricula: string) {
    const aluno = await this.prisma.aluno.findUnique({
      where: { matricula },
      select: { pessoaId: true },
    });
    return aluno !== null;
  }

  criar(dados: NovaPessoa) {
    return this.prisma.pessoa.create({
      data: {
        nome: dados.nome,
        email: dados.email,
        senhaHash: dados.senhaHash,
        telefone: dados.telefone,
        papel: dados.papel,
        aluno: dados.aluno ? { create: dados.aluno } : undefined,
        orientador: dados.orientador ? { create: dados.orientador } : undefined,
        avaliador: dados.avaliador ? { create: dados.avaliador } : undefined,
        coordenador: dados.coordenador
          ? { create: dados.coordenador }
          : undefined,
      },
      select: SELECT_PUBLICO,
    });
  }

  listar(papel?: Papel) {
    return this.prisma.pessoa.findMany({
      where: papel ? { papel } : undefined,
      orderBy: { nome: 'asc' },
      select: {
        ...SELECT_PUBLICO,
        telefone: true,
        aluno: {
          select: {
            matricula: true,
            curso: true,
            periodo: true,
          },
        },
        orientador: {
          select: {
            areaAtuacao: true,
            limiteOrientandos: true,
            _count: { select: { vinculos: { where: { ativo: true } } } },
          },
        },
        avaliador: { select: { areaAtuacao: true, instituicao: true } },
        coordenador: { select: { departamento: true } },
      },
    });
  }

  async buscarContato(pessoaId: number) {
    const pessoa = await this.prisma.pessoa.findUnique({
      where: { id: pessoaId },
      select: { telefone: true, email: true },
    });
    return pessoa;
  }

  atualizarTelefone(pessoaId: number, telefone: string | null) {
    return this.prisma.pessoa.update({
      where: { id: pessoaId },
      data: { telefone },
    });
  }

  atualizarSenha(pessoaId: number, senhaHash: string) {
    return this.prisma.pessoa.update({
      where: { id: pessoaId },
      data: { senhaHash },
    });
  }
}
