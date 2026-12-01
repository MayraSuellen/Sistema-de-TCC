import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import type { UsuarioAutenticado } from '../auth/auth.types';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { AtualizarTccDto } from './dto/atualizar-tcc.dto';
import { CriarTccDto } from './dto/criar-tcc.dto';
import { TransferirTccDto } from './dto/transferir-tcc.dto';
import { TccService } from './tcc.service';

@Controller('tcc')
@UseGuards(JwtAuthGuard, RolesGuard)
export class TccController {
  constructor(private readonly service: TccService) {}

  // Orientadores com vagas, para o aluno escolher no cadastro do TCC
  @Get('orientadores')
  @Roles('ALUNO', 'COORDENADOR')
  listarOrientadores() {
    return this.service.listarOrientadores();
  }

  // TCCs que o orientador logado orienta hoje
  @Get('orientandos')
  @Roles('ORIENTADOR')
  orientandos(@CurrentUser() user: UsuarioAutenticado) {
    return this.service.listarOrientandos(user.id);
  }

  // RF11: visao da coordenacao, historico e transferencia de orientador
  @Get()
  @Roles('COORDENADOR')
  listarTodos() {
    return this.service.listarTodos();
  }

  @Get(':id/orientacoes')
  @Roles('COORDENADOR')
  orientacoes(@Param('id', ParseIntPipe) id: number) {
    return this.service.listarOrientacoes(id);
  }

  @Post(':id/transferencia')
  @Roles('COORDENADOR')
  transferir(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: TransferirTccDto,
  ) {
    return this.service.transferir(id, dto);
  }

  @Post()
  @Roles('ALUNO')
  criar(@CurrentUser() user: UsuarioAutenticado, @Body() dto: CriarTccDto) {
    return this.service.criar(user.id, dto);
  }

  @Get('meu')
  @Roles('ALUNO')
  meu(@CurrentUser() user: UsuarioAutenticado) {
    return this.service.meu(user.id);
  }

  @Patch('meu')
  @Roles('ALUNO')
  atualizar(
    @CurrentUser() user: UsuarioAutenticado,
    @Body() dto: AtualizarTccDto,
  ) {
    return this.service.atualizar(user.id, dto);
  }
}
