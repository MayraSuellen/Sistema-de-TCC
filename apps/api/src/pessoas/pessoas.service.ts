import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import type { Papel } from '../generated/prisma/enums';
import { AtualizarContatoDto } from './dto/atualizar-contato.dto';
import { CriarPessoaDto } from './dto/criar-pessoa.dto';
import { NovaPessoa, PessoasRepository } from './pessoas.repository';
import { normalizarTelefone } from './pessoas.regras';

@Injectable()
export class PessoasService {
  constructor(private readonly repo: PessoasRepository) {}

  async criar(dto: CriarPessoaDto) {
    const email = dto.email.trim().toLowerCase();

    if (await this.repo.buscarPorEmail(email)) {
      throw new ConflictException('E-mail já cadastrado.');
    }

    const nova: NovaPessoa = {
      nome: dto.nome.trim(),
      email,
      senhaHash: await bcrypt.hash(dto.senha, 10),
      telefone: this.telefoneOuNull(dto.telefone),
      papel: dto.papel,
    };

    if (dto.papel === 'ALUNO') {
      const matricula = dto.matricula!.trim();
      if (await this.repo.matriculaExiste(matricula)) {
        throw new ConflictException('Matrícula já cadastrada.');
      }
      nova.aluno = {
        matricula,
        curso: dto.curso!.trim(),
        periodo: dto.periodo!,
      };
    } else if (dto.papel === 'ORIENTADOR') {
      nova.orientador = {
        areaAtuacao: dto.areaAtuacao!.trim(),
        limiteOrientandos: dto.limiteOrientandos,
      };
    } else if (dto.papel === 'AVALIADOR') {
      nova.avaliador = {
        areaAtuacao: dto.areaAtuacao!.trim(),
        instituicao: dto.instituicao!.trim(),
      };
    } else {
      nova.coordenador = { departamento: dto.departamento!.trim() };
    }

    return this.repo.criar(nova);
  }

  // RF01: lista da coordenacao, com os dados do perfil de cada papel
  async listar(papel?: Papel) {
    const pessoas = await this.repo.listar(papel);
    return pessoas.map((p) => ({
      id: p.id,
      nome: p.nome,
      email: p.email,
      telefone: p.papel === 'ALUNO' ? p.telefone : null,
      papel: p.papel,
      ativo: p.ativo,
      criadoEm: p.criadoEm,
      aluno: p.aluno,
      orientador: p.orientador
        ? {
            areaAtuacao: p.orientador.areaAtuacao,
            limiteOrientandos: p.orientador.limiteOrientandos,
            orientandosAtivos: p.orientador._count.vinculos,
          }
        : null,
      avaliador: p.avaliador,
      coordenador: p.coordenador,
    }));
  }

  // Contato do usuario autenticado
  async meuContato(pessoaId: number) {
    const contato = await this.repo.buscarContato(pessoaId);
    if (!contato) throw new NotFoundException('Usuário não encontrado.');
    return contato;
  }

  async atualizarContato(pessoaId: number, dto: AtualizarContatoDto) {
    await this.repo.atualizarTelefone(
      pessoaId,
      this.telefoneOuNull(dto.telefone),
    );
    return this.meuContato(pessoaId);
  }

  async atualizarSenha(pessoaId: number, senha: string) {
    const senhaHash = await bcrypt.hash(senha, 10);
    await this.repo.atualizarSenha(pessoaId, senhaHash);
    return { atualizado: true };
  }

  private telefoneOuNull(texto?: string) {
    if (!texto?.trim()) return null;
    const telefone = normalizarTelefone(texto);
    if (!telefone) {
      throw new BadRequestException(
        'Telefone inválido: informe o DDD e o número, ex.: (27) 99999-8888.',
      );
    }
    return telefone;
  }
}
