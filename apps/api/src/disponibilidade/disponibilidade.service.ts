import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { ArmazenamentoService } from '../armazenamento/armazenamento.service';
import { PrismaService } from '../prisma/prisma.service';
import { CriarBloqueioDto } from './dto/criar-bloqueio.dto';
import { SalvarHorariosDto } from './dto/salvar-horarios.dto';
import {
  Disponibilidade,
  interpretar,
  MAX_BLOQUEIOS,
  problemaNaReuniao,
  problemaNoBloqueio,
  problemaNosHorarios,
} from './disponibilidade.regras';

// RF08: horarios de atendimento e bloqueios do calendario do orientador.
// Guardados num JSON por orientador no armazenamento de arquivos (nao ha tabela
// para isso: o schema do banco nao foi alterado).
@Injectable()
export class DisponibilidadeService {
  constructor(
    private readonly armazenamento: ArmazenamentoService,
    private readonly prisma: PrismaService,
  ) {}

  obter(orientadorId: number): Promise<Disponibilidade> {
    return this.ler(orientadorId);
  }

  async salvarHorarios(orientadorId: number, dto: SalvarHorariosDto) {
    const horarios = dto.horarios.map((h) => ({
      id: randomUUID(),
      diaSemana: h.diaSemana,
      inicio: h.inicio,
      fim: h.fim,
    }));
    const problema = problemaNosHorarios(horarios);
    if (problema) throw new BadRequestException(problema);

    const atual = await this.ler(orientadorId);
    const nova = { ...atual, horarios };
    await this.gravar(orientadorId, nova);
    return nova;
  }

  async adicionarBloqueio(orientadorId: number, dto: CriarBloqueioDto) {
    const inicio = new Date(dto.inicio);
    const fim = new Date(dto.fim);
    const problema = problemaNoBloqueio(inicio, fim);
    if (problema) throw new BadRequestException(problema);

    const atual = await this.ler(orientadorId);
    // Bloqueios que ja terminaram saem da lista, para ela nao crescer sem fim
    const vigentes = atual.bloqueios.filter(
      (b) => new Date(b.fim).getTime() > Date.now(),
    );
    if (vigentes.length >= MAX_BLOQUEIOS) {
      throw new BadRequestException(
        `Você já tem ${MAX_BLOQUEIOS} bloqueios. Remova algum antes de criar outro.`,
      );
    }

    const bloqueio = {
      id: randomUUID(),
      inicio: inicio.toISOString(),
      fim: fim.toISOString(),
      motivo: dto.motivo?.trim() || null,
    };
    const nova = {
      ...atual,
      bloqueios: [...vigentes, bloqueio].sort((a, b) =>
        a.inicio.localeCompare(b.inicio),
      ),
    };
    await this.gravar(orientadorId, nova);
    return bloqueio;
  }

  async removerBloqueio(orientadorId: number, id: string) {
    const atual = await this.ler(orientadorId);
    if (!atual.bloqueios.some((b) => b.id === id)) {
      throw new NotFoundException('Bloqueio não encontrado.');
    }
    await this.gravar(orientadorId, {
      ...atual,
      bloqueios: atual.bloqueios.filter((b) => b.id !== id),
    });
  }

  // O aluno ve os horarios do orientador atual, sem o motivo dos bloqueios
  async doMeuOrientador(alunoId: number) {
    const vinculo = await this.prisma.vinculoOrientacao.findFirst({
      where: { ativo: true, tcc: { alunoId } },
      select: { orientadorId: true },
    });
    if (!vinculo) {
      throw new ForbiddenException('Você ainda não tem orientador.');
    }
    const config = await this.ler(vinculo.orientadorId);
    const agora = Date.now();
    return {
      horarios: config.horarios,
      bloqueios: config.bloqueios
        .filter((b) => new Date(b.fim).getTime() > agora)
        .map(({ id, inicio, fim }) => ({ id, inicio, fim })),
    };
  }

  // Usado ao marcar reuniao: lanca erro se o horario nao cabe na agenda
  async verificarReuniao(
    orientadorId: number,
    inicio: Date,
    duracaoMin: number,
  ) {
    const problema = problemaNaReuniao(
      await this.ler(orientadorId),
      inicio,
      duracaoMin,
    );
    if (problema) throw new BadRequestException(problema);
  }

  private async ler(orientadorId: number) {
    return interpretar(
      await this.armazenamento.lerTexto(caminho(orientadorId)),
    );
  }

  private gravar(orientadorId: number, config: Disponibilidade) {
    return this.armazenamento.gravarTexto(
      caminho(orientadorId),
      JSON.stringify(config),
    );
  }
}

const caminho = (orientadorId: number) =>
  `disponibilidade/orientador-${orientadorId}.json`;
