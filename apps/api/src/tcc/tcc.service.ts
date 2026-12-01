import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AvisosService } from '../avisos/avisos.service';
import {
  hojeNaUniversidade,
  paraDataIso,
  situacaoDoPrazo,
} from '../prazos/prazos.regras';
import { AtualizarTccDto } from './dto/atualizar-tcc.dto';
import { CriarTccDto } from './dto/criar-tcc.dto';
import { TransferirTccDto } from './dto/transferir-tcc.dto';
import { TccDetalhado, TccRepository } from './tcc.repository';

@Injectable()
export class TccService {
  constructor(
    private readonly repo: TccRepository,
    private readonly avisos: AvisosService,
  ) {}

  async criar(alunoId: number, dto: CriarTccDto) {
    if (await this.repo.buscarPorAluno(alunoId)) {
      throw new ConflictException('Você já possui um TCC cadastrado.');
    }

    const orientador = await this.repo.buscarOrientador(dto.orientadorId);
    if (!orientador || !orientador.pessoa.ativo) {
      throw new NotFoundException('Orientador não encontrado.');
    }

    try {
      const tcc = await this.repo.criarSeHouverVaga(
        {
          alunoId,
          titulo: dto.titulo.trim(),
          resumo: dto.resumo.trim(),
          areaPesquisa: dto.areaPesquisa.trim(),
          orientadorId: dto.orientadorId,
        },
        orientador.limiteOrientandos,
      );
      if (!tcc) {
        throw new ConflictException('Orientador sem vagas disponíveis.');
      }
      return this.paraResposta(tcc);
    } catch (erro) {
      // Dois envios simultaneos do mesmo aluno
      if ((erro as { code?: string }).code === 'P2002') {
        throw new ConflictException('Você já possui um TCC cadastrado.');
      }
      throw erro;
    }
  }

  async meu(alunoId: number) {
    return this.paraResposta(await this.buscarOuFalhar(alunoId));
  }

  async atualizar(alunoId: number, dto: AtualizarTccDto) {
    const atual = await this.buscarOuFalhar(alunoId);
    const tcc = await this.repo.atualizar(atual.id, {
      titulo: dto.titulo?.trim(),
      resumo: dto.resumo?.trim(),
      areaPesquisa: dto.areaPesquisa?.trim(),
    });
    return this.paraResposta(tcc);
  }

  async listarOrientadores() {
    const orientadores = await this.repo.listarOrientadores();
    return orientadores.map((p) => {
      const limite = p.orientador?.limiteOrientandos ?? 0;
      const ocupadas = p.orientador?._count.vinculos ?? 0;
      return {
        id: p.id,
        nome: p.nome,
        email: p.email,
        areaAtuacao: p.orientador?.areaAtuacao ?? null,
        vagasDisponiveis: Math.max(limite - ocupadas, 0),
      };
    });
  }

  async listarOrientandos(orientadorId: number) {
    const hoje = hojeNaUniversidade();
    const tccs = await this.repo.listarOrientandos(orientadorId);
    return tccs.map((t) => {
      const prazo = t.prazos[0];
      return {
        id: t.id,
        titulo: t.titulo,
        status: t.status,
        aluno: {
          id: t.aluno.pessoa.id,
          nome: t.aluno.pessoa.nome,
          email: t.aluno.pessoa.email,
          matricula: t.aluno.matricula,
          periodo: t.aluno.periodo,
          telefone: t.aluno.pessoa.telefone,
        },
        proximoPrazo: prazo
          ? {
              tipo: prazo.tipo,
              dataLimite: paraDataIso(prazo.dataLimite),
              ...situacaoDoPrazo(prazo, hoje),
            }
          : null,
        ultimaVersao: t.versoes[0] ?? null,
        etapasEmAvaliacao: t.etapas,
      };
    });
  }

  async listarTodos() {
    const tccs = await this.repo.listarTodos();
    return tccs.map((t) => ({
      id: t.id,
      titulo: t.titulo,
      status: t.status,
      aluno: { ...t.aluno.pessoa, matricula: t.aluno.matricula },
      orientadorAtual: t.vinculos[0]?.orientador.pessoa ?? null,
    }));
  }

  async listarOrientacoes(tccId: number) {
    if (!(await this.repo.buscarParticipantes(tccId))) {
      throw new NotFoundException('TCC não encontrado.');
    }
    const vinculos = await this.repo.listarOrientacoes(tccId);
    return vinculos.map((v) => ({
      id: v.id,
      ativo: v.ativo,
      dataInicio: paraDataIso(v.dataInicio),
      dataFim: v.dataFim ? paraDataIso(v.dataFim) : null,
      motivoEncerramento: v.motivoEncerramento,
      orientador: v.orientador.pessoa,
    }));
  }

  // RF11: troca o orientador; o vinculo antigo fica no historico com o motivo
  async transferir(tccId: number, dto: TransferirTccDto) {
    const tcc = await this.repo.buscarParticipantes(tccId);
    if (!tcc) throw new NotFoundException('TCC não encontrado.');

    if (tcc.vinculos[0]?.orientadorId === dto.novoOrientadorId) {
      throw new BadRequestException('Este professor já orienta o TCC.');
    }

    const novo = await this.repo.buscarOrientador(dto.novoOrientadorId);
    if (!novo || !novo.pessoa.ativo) {
      throw new NotFoundException('Orientador não encontrado.');
    }

    // As checagens acima sao rapidas; as que valem sao refeitas dentro da trava
    const { resultado, anteriorId } = await this.repo.transferir(
      tccId,
      dto.novoOrientadorId,
      novo.limiteOrientandos,
      dto.motivo.trim(),
    );
    if (resultado === 'MESMO_ORIENTADOR') {
      throw new BadRequestException('Este professor já orienta o TCC.');
    }
    if (resultado === 'SEM_VAGA') {
      throw new ConflictException('Orientador sem vagas disponíveis.');
    }

    const [aluno, novoOrientador] = await Promise.all([
      this.repo.buscarNome(tcc.alunoId),
      this.repo.buscarNome(dto.novoOrientadorId),
    ]);
    const nomeAluno = aluno?.nome ?? 'o aluno';
    const nomeNovo = novoOrientador?.nome ?? 'outro professor';

    await this.avisos.notificar([tcc.alunoId], {
      tipo: 'ORIENTADOR_ALTERADO',
      titulo: `Seu TCC agora é orientado por ${nomeNovo}.`,
      link: '/aluno',
    });
    await this.avisos.notificar([dto.novoOrientadorId], {
      tipo: 'ORIENTADOR_ALTERADO',
      titulo: `Você agora orienta ${nomeAluno}.`,
      link: `/orientador/avaliar?tcc=${tccId}`,
    });
    if (anteriorId) {
      await this.avisos.notificar([anteriorId], {
        tipo: 'ORIENTADOR_ALTERADO',
        titulo: `A orientação de ${nomeAluno} passou para ${nomeNovo}.`,
      });
    }

    return this.listarOrientacoes(tccId);
  }

  private async buscarOuFalhar(alunoId: number) {
    const tcc = await this.repo.buscarPorAluno(alunoId);
    if (!tcc) {
      throw new NotFoundException('Você ainda não cadastrou o TCC.');
    }
    return tcc;
  }

  private paraResposta(tcc: TccDetalhado) {
    const vinculo = tcc.vinculos[0];
    return {
      id: tcc.id,
      titulo: tcc.titulo,
      resumo: tcc.resumo,
      areaPesquisa: tcc.areaPesquisa,
      status: tcc.status,
      dataInicio: tcc.dataInicio,
      orientadorAtual: vinculo
        ? {
            id: vinculo.orientador.pessoa.id,
            nome: vinculo.orientador.pessoa.nome,
            email: vinculo.orientador.pessoa.email,
            areaAtuacao: vinculo.orientador.areaAtuacao,
          }
        : null,
    };
  }
}
