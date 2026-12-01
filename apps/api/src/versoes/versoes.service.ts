import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { UsuarioAutenticado } from '../auth/auth.types';
import { ArmazenamentoService } from '../armazenamento/armazenamento.service';
import { AvisosService } from '../avisos/avisos.service';
import { AvaliarVersaoDto } from './dto/avaliar-versao.dto';
import { EnviarVersaoDto } from './dto/enviar-versao.dto';
import { limparNomeArquivo, validarArquivo } from './versoes.regras';
import {
  DestinoDaVersao,
  TccParticipantes,
  VersoesRepository,
} from './versoes.repository';
import { BancaRepository } from '../banca/banca.repository';

export interface ArquivoEnviado {
  originalname: string;
  buffer: Buffer;
}

@Injectable()
export class VersoesService {
  constructor(
    private readonly repo: VersoesRepository,
    private readonly armazenamento: ArmazenamentoService,
    private readonly avisos: AvisosService,
    private readonly bancaRepo: BancaRepository,
  ) {}

  async enviar(
    alunoId: number,
    dto: EnviarVersaoDto,
    arquivo: ArquivoEnviado | undefined,
  ) {
    if (!arquivo) throw new BadRequestException('Envie o arquivo da versão.');
    const tcc = await this.repo.buscarTccDoAluno(alunoId);
    if (!tcc) throw new NotFoundException('Você ainda não cadastrou o TCC.');

    const banca = await this.bancaRepo.buscarBanca(tcc.id);
    if (banca && !banca.encerradaEm) {
      throw new ConflictException(
        'Aguarde a avaliação de todos os avaliadores da banca antes de enviar uma nova versão.',
      );
    }

    const destino = this.escolherDestino(dto);
    const { extensao, tipo } = validarArquivo(
      arquivo.originalname,
      arquivo.buffer,
    );
    const caminho = await this.armazenamento.salvar(
      `tcc-${tcc.id}`,
      arquivo.buffer,
      extensao,
    );

    let resultado: Awaited<ReturnType<VersoesRepository['criar']>>;
    try {
      resultado = await this.repo.criar({
        tccId: tcc.id,
        tipoMaterial: dto.tipoMaterial,
        destino,
        observacoes: dto.observacoes?.trim() || null,
        arquivoNome: limparNomeArquivo(arquivo.originalname),
        arquivoTipo: tipo,
        arquivoTamanho: arquivo.buffer.length,
        arquivoCaminho: caminho,
      });
    } catch (erro) {
      // Sem registro no banco, o arquivo nao serve para nada
      await this.armazenamento.remover(caminho);
      if ((erro as { code?: string }).code === 'P2002') {
        throw new ConflictException(
          'Outra versão foi enviada ao mesmo tempo. Tente novamente.',
        );
      }
      throw erro;
    }

    if (resultado.resultado !== 'OK') {
      // A etapa nao aceitou o envio: o arquivo tambem nao serve para nada
      await this.armazenamento.remover(caminho);
      if (resultado.resultado === 'ETAPA_NAO_ENCONTRADA') {
        throw new NotFoundException('Etapa não encontrada.');
      }
      throw new BadRequestException(resultado.motivo);
    }

    const { versao } = resultado;
    const orientadorId = tcc.vinculos[0]?.orientadorId;
    if (orientadorId) {
      await this.avisos.notificar([orientadorId], {
        tipo: 'ENTREGA_ENVIADA',
        titulo: `${tcc.aluno.pessoa.nome} enviou a versão ${versao.numero} — ${versao.etapa.nome}`,
        mensagem: versao.observacoes ?? undefined,
        link: `/orientador/avaliar?tcc=${tcc.id}`,
      });
    }
    return versao;
  }

  // Aluno marca que comecou a trabalhar numa etapa pendente
  async iniciarEtapa(alunoId: number, etapaId: number) {
    const tcc = await this.repo.buscarTccDoAluno(alunoId);
    if (!tcc) throw new NotFoundException('Você ainda não cadastrou o TCC.');
    if (!(await this.repo.iniciarEtapa(tcc.id, etapaId))) {
      throw new ConflictException('Só é possível iniciar uma etapa pendente.');
    }
    return this.comVersoes(tcc);
  }

  async listarMinhas(alunoId: number) {
    const tcc = await this.repo.buscarTccDoAluno(alunoId);
    if (!tcc) throw new NotFoundException('Você ainda não cadastrou o TCC.');
    return this.comVersoes(tcc);
  }

  async listarDoTcc(user: UsuarioAutenticado, tccId: number) {
    const tcc = await this.repo.buscarTcc(tccId);
    if (!tcc) throw new NotFoundException('TCC não encontrado.');
    this.garantirPodeVer(user, tcc);
    return this.comVersoes(tcc);
  }

  async abrirArquivo(user: UsuarioAutenticado, id: number) {
    const versao = await this.repo.buscarComTcc(id);
    if (!versao) throw new NotFoundException('Versão não encontrada.');

    if (user.papel === 'AVALIADOR') {
      const autorizado = await this.bancaRepo.avaliadorPodeAbrir(
        versao.id,
        user.id,
      );

      if (!autorizado) {
        throw new ForbiddenException(
          'Você não tem acesso a esta versão do TCC.',
        );
      }
    } else {
      this.garantirPodeVer(user, versao.tcc);
    }

    return {
      nome: versao.arquivoNome,
      tipo: versao.arquivoTipo,
      tamanho: versao.arquivoTamanho,
      conteudo: await this.armazenamento.abrir(versao.arquivoCaminho),
    };
  }

  async avaliar(user: UsuarioAutenticado, id: number, dto: AvaliarVersaoDto) {
    const versao = await this.repo.buscarComTcc(id);
    if (!versao) throw new NotFoundException('Versão não encontrada.');
    if (versao.tcc.vinculos[0]?.orientadorId !== user.id) {
      throw new ForbiddenException('Você não é o orientador atual deste TCC.');
    }

    const parecer = dto.parecer?.trim() || null;
    if (dto.decisao === 'CORRECAO_SOLICITADA' && !parecer) {
      throw new BadRequestException('Escreva o que o aluno precisa corrigir.');
    }

    const avaliada = await this.repo.avaliar(
      id,
      versao.tcc.id,
      user.id,
      dto.decisao,
      parecer,
    );
    if (!avaliada) {
      throw new ConflictException(
        'Esta versão já foi avaliada ou foi substituída por uma mais nova.',
      );
    }

    const nome = avaliada.avaliador?.nome ?? 'O orientador';
    await this.avisos.notificar([versao.tcc.alunoId], {
      tipo: 'ENTREGA_AVALIADA',
      titulo:
        dto.decisao === 'APROVADA'
          ? `${nome} aprovou a versão ${avaliada.numero} — ${avaliada.etapa.nome}`
          : `${nome} pediu correções na versão ${avaliada.numero} — ${avaliada.etapa.nome}`,
      mensagem: parecer ?? undefined,
      link: '/aluno/entregas',
    });
    return avaliada;
  }

  // "Outro material" vai por nome; os demais tipos, por etapa
  private escolherDestino(dto: EnviarVersaoDto): DestinoDaVersao {
    if (dto.tipoMaterial === 'OUTRO') {
      const nomeOutro = dto.nomeOutro?.trim().slice(0, 100);
      if (!nomeOutro) {
        throw new BadRequestException('Informe o nome do material.');
      }
      return { nomeOutro };
    }
    // Em formulario com arquivo o numero chega como texto
    const etapaId = Number(dto.etapaId);
    if (!Number.isInteger(etapaId) || etapaId < 1) {
      throw new BadRequestException('Escolha a etapa.');
    }
    return { etapaId };
  }

  // Coordenacao ve tudo; aluno so o proprio TCC; orientador so o atual
  private garantirPodeVer(user: UsuarioAutenticado, tcc: TccParticipantes) {
    const permitido =
      user.papel === 'COORDENADOR' ||
      (user.papel === 'ALUNO' && tcc.alunoId === user.id) ||
      (user.papel === 'ORIENTADOR' &&
        tcc.vinculos[0]?.orientadorId === user.id);
    if (!permitido) {
      throw new ForbiddenException('Sem acesso as entregas deste TCC');
    }
  }

  private async comVersoes(tcc: TccParticipantes) {
    return {
      tcc: {
        id: tcc.id,
        titulo: tcc.titulo,
        status: tcc.status,
        aluno: tcc.aluno.pessoa,
      },
      etapas: await this.repo.listarEtapas(tcc.id),
      versoes: await this.repo.listarDoTcc(tcc.id),
    };
  }
}
