
import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import type { UsuarioAutenticado } from '../auth/auth.types';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { EnviarBancaDto } from './dto/enviar-banca.dto';
import { BancaService } from './banca.service';
import { AvaliarBancaDto } from './dto/avaliar-banca.dto';

@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
export class BancaController {
  constructor(private readonly service: BancaService) {}

  @Get('tcc/meu/banca')
  @Roles('ALUNO')
  meu(@CurrentUser() user: UsuarioAutenticado) {
    return this.service.doMeuTcc(user.id);
  }

  @Post('tcc/meu/banca')
  @Roles('ALUNO')
  enviarMeu(
    @CurrentUser() user: UsuarioAutenticado,
    @Body() dto: EnviarBancaDto,
  ) {
    return this.service.enviarDoAluno(user.id, dto);
  }

  @Get('banca/avaliadores')
  @Roles('ALUNO', 'COORDENADOR')
  avaliadores() {
    return this.service.listarAvaliadores();
  }

  @Get('banca/minhas')
  @Roles('AVALIADOR')
  minhas(@CurrentUser() user: UsuarioAutenticado) {
    return this.service.doAvaliador(user.id);
  }

  @Post('banca/:id/avaliar')
  @Roles('AVALIADOR')
  avaliar(
    @CurrentUser() user: UsuarioAutenticado,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AvaliarBancaDto,
  ) {
    return this.service.avaliar(user.id, id, dto);
  }

  @Get('tcc/:id/banca/resultado')
  @Roles('ORIENTADOR')
  resultadoDetalhadoOrientador(
    @CurrentUser() user: UsuarioAutenticado,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.service.resultadoDetalhadoOrientador(user, id);
  }

  @Get('tcc/:id/banca')
  @Roles('ORIENTADOR', 'COORDENADOR')
  doTcc(
    @CurrentUser() user: UsuarioAutenticado,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.service.doTcc(user, id);
  }

  @Post('tcc/:id/banca')
  @Roles('COORDENADOR')
  enviarCoordenacao(
    @CurrentUser() user: UsuarioAutenticado,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: EnviarBancaDto,
  ) {
    return this.service.enviarDaCoordenacao(user.id, id, dto);
  }
}
