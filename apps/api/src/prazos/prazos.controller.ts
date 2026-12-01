import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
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
import { AtualizarPrazoDto } from './dto/atualizar-prazo.dto';
import { CriarPrazoDto } from './dto/criar-prazo.dto';
import { PrazosService } from './prazos.service';

@Controller('prazos')
@UseGuards(JwtAuthGuard, RolesGuard)
export class PrazosController {
  constructor(private readonly service: PrazosService) {}

  @Get()
  @Roles('ALUNO', 'ORIENTADOR', 'AVALIADOR', 'COORDENADOR')
  listar(@CurrentUser() user: UsuarioAutenticado) {
    return this.service.listar(user);
  }

  @Post()
  @Roles('ORIENTADOR', 'COORDENADOR')
  criar(@CurrentUser() user: UsuarioAutenticado, @Body() dto: CriarPrazoDto) {
    return this.service.criar(user, dto);
  }

  @Patch(':id')
  @Roles('ORIENTADOR', 'COORDENADOR')
  atualizar(
    @CurrentUser() user: UsuarioAutenticado,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AtualizarPrazoDto,
  ) {
    return this.service.atualizar(user, id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  @Roles('ORIENTADOR', 'COORDENADOR')
  remover(
    @CurrentUser() user: UsuarioAutenticado,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.service.remover(user, id);
  }
}
