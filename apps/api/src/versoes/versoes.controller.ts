import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  StreamableFile,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { UsuarioAutenticado } from '../auth/auth.types';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { AvaliarVersaoDto } from './dto/avaliar-versao.dto';
import { EnviarVersaoDto } from './dto/enviar-versao.dto';
import { TAMANHO_MAXIMO } from './versoes.regras';
import type { ArquivoEnviado } from './versoes.service';
import { VersoesService } from './versoes.service';

// RF04: entregas com historico de versoes
@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
export class VersoesController {
  constructor(private readonly service: VersoesService) {}

  @Post('tcc/meu/versoes')
  @Roles('ALUNO')
  @UseInterceptors(
    FileInterceptor('arquivo', {
      limits: { fileSize: TAMANHO_MAXIMO, files: 1 },
      // Nomes com acento ("Capítulo 2.pdf") chegam em UTF-8
      defParamCharset: 'utf8',
    }),
  )
  enviar(
    @CurrentUser() user: UsuarioAutenticado,
    @Body() dto: EnviarVersaoDto,
    @UploadedFile() arquivo?: ArquivoEnviado,
  ) {
    return this.service.enviar(user.id, dto, arquivo);
  }

  // Marca a etapa como "em andamento" (so vale para etapa pendente)
  @Post('tcc/meu/etapas/:id/iniciar')
  @Roles('ALUNO')
  iniciarEtapa(
    @CurrentUser() user: UsuarioAutenticado,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.service.iniciarEtapa(user.id, id);
  }

  @Get('tcc/meu/versoes')
  @Roles('ALUNO')
  minhas(@CurrentUser() user: UsuarioAutenticado) {
    return this.service.listarMinhas(user.id);
  }

  @Get('tcc/:id/versoes')
  @Roles('ORIENTADOR', 'COORDENADOR')
  doTcc(
    @CurrentUser() user: UsuarioAutenticado,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.service.listarDoTcc(user, id);
  }

  @Get('versoes/:id/arquivo')
  @Roles('ALUNO', 'ORIENTADOR', 'COORDENADOR', 'AVALIADOR')
  async arquivo(
    @CurrentUser() user: UsuarioAutenticado,
    @Param('id', ParseIntPipe) id: number,
  ) {
    const { nome, tipo, tamanho, conteudo } = await this.service.abrirArquivo(
      user,
      id,
    );
    return new StreamableFile(conteudo, {
      type: tipo,
      length: tamanho,
      disposition: `attachment; filename="versao${/\.\w+$/.exec(nome)?.[0] ?? ''}"; filename*=UTF-8''${encodeURIComponent(nome)}`,
    });
  }

  @Patch('versoes/:id/avaliacao')
  @Roles('ORIENTADOR')
  avaliar(
    @CurrentUser() user: UsuarioAutenticado,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AvaliarVersaoDto,
  ) {
    return this.service.avaliar(user, id, dto);
  }
}