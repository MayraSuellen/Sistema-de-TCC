import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { UsuarioAutenticado } from '../auth/auth.types';
import { paraDataIso } from '../prazos/prazos.regras';
import { HistoricoRepository, TccCompleto } from './historico.repository';
import { montarLinhaDoTempo } from './linha-do-tempo';

// RF08: consulta do historico completo do TCC
@Injectable()
export class HistoricoService {
  constructor(private readonly repo: HistoricoRepository) {}

  async doAluno(alunoId: number) {
    const tcc = await this.repo.idDoTccDoAluno(alunoId);
    if (!tcc) throw new NotFoundException('Você ainda não cadastrou o TCC.');
    return this.doTcc({ id: alunoId, papel: 'ALUNO' }, tcc.id);
  }

  async doTcc(user: UsuarioAutenticado, tccId: number) {
    const tcc = await this.repo.buscarCompleto(tccId);
    if (!tcc) throw new NotFoundException('TCC não encontrado.');
    if (!podeConsultar(user, tcc)) {
      throw new ForbiddenException('Sem acesso ao histórico deste TCC.');
    }

    return {
      tcc: {
        id: tcc.id,
        titulo: tcc.titulo,
        resumo: tcc.resumo,
        areaPesquisa: tcc.areaPesquisa,
        status: tcc.status,
        dataInicio: paraDataIso(tcc.dataInicio),
        aluno: {
          ...tcc.aluno.pessoa,
          matricula: tcc.aluno.matricula,
          curso: tcc.aluno.curso,
          periodo: tcc.aluno.periodo,
          telefone: tcc.aluno.pessoa.telefone,
        },
      },
      // O atual primeiro, depois os anteriores do mais recente ao mais antigo
      orientacoes: [...tcc.vinculos]
        .sort((a, b) => Number(b.ativo) - Number(a.ativo) || b.id - a.id)
        .map((v) => ({
          id: v.id,
          ativo: v.ativo,
          dataInicio: paraDataIso(v.dataInicio),
          dataFim: v.dataFim ? paraDataIso(v.dataFim) : null,
          motivoEncerramento: v.motivoEncerramento,
          orientador: { id: v.orientadorId, nome: v.orientador.pessoa.nome },
        })),
      // Quem consulta sem ser o orientador atual so le (orientador anterior, coordenacao)
      somenteLeitura: !ehParticipanteAtual(user, tcc),
      eventos: montarLinhaDoTempo({
        ...tcc,
        vinculos: tcc.vinculos.map((v) => ({
          ...v,
          orientador: { nome: v.orientador.pessoa.nome },
        })),
      }),
    };
  }

  async orientacoesAnteriores(orientadorId: number) {
    const tccs = await this.repo.listarOrientacoesAnteriores(orientadorId);
    return tccs.map((t) => {
      const meu = t.vinculos.find((v) => v.orientadorId === orientadorId);
      const atual = t.vinculos.find((v) => v.ativo);
      return {
        id: t.id,
        titulo: t.titulo,
        status: t.status,
        aluno: t.aluno.pessoa,
        orienteiAte: meu?.dataFim ? paraDataIso(meu.dataFim) : null,
        orientadorAtual: atual?.orientador.pessoa.nome ?? null,
      };
    });
  }
}

// Coordenacao, o aluno dono e qualquer orientador que ja passou pelo TCC
function podeConsultar(user: UsuarioAutenticado, tcc: TccCompleto) {
  return (
    user.papel === 'COORDENADOR' ||
    (user.papel === 'ALUNO' && tcc.alunoId === user.id) ||
    (user.papel === 'ORIENTADOR' &&
      tcc.vinculos.some((v) => v.orientadorId === user.id))
  );
}

function ehParticipanteAtual(user: UsuarioAutenticado, tcc: TccCompleto) {
  return (
    (user.papel === 'ALUNO' && tcc.alunoId === user.id) ||
    (user.papel === 'ORIENTADOR' &&
      tcc.vinculos.some((v) => v.ativo && v.orientadorId === user.id))
  );
}
