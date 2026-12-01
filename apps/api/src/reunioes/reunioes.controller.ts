import {
  Body,
  Controller,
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
import { MarcarReuniaoDto } from './dto/marcar-reuniao.dto';
import { RegistrarAtaDto } from './dto/registrar-ata.dto';
import { ReunioesService } from './reunioes.service';

// RF06: reunioes de orientacao e atas
@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
export class ReunioesController {
  constructor(private readonly service: ReunioesService) {}

  @Get('tcc/meu/reunioes')
  @Roles('ALUNO')
  minhas(@CurrentUser() user: UsuarioAutenticado) {
    return this.service.listarMinhas(user.id);
  }

  @Get('tcc/:id/reunioes')
  @Roles('ORIENTADOR', 'COORDENADOR')
  doTcc(
    @CurrentUser() user: UsuarioAutenticado,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.service.listarDoTcc(user, id);
  }

  @Post('reunioes')
  @Roles('ALUNO', 'ORIENTADOR')
  marcar(
    @CurrentUser() user: UsuarioAutenticado,
    @Body() dto: MarcarReuniaoDto,
  ) {
    return this.service.marcar(user, dto);
  }

  @Patch('reunioes/:id/ata')
  @Roles('ALUNO', 'ORIENTADOR')
  registrarAta(
    @CurrentUser() user: UsuarioAutenticado,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: RegistrarAtaDto,
  ) {
    return this.service.registrarAta(user, id, dto);
  }

  @Patch('reunioes/:id/cancelamento')
  @Roles('ALUNO', 'ORIENTADOR')
  @HttpCode(204)
  cancelar(
    @CurrentUser() user: UsuarioAutenticado,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.service.cancelar(user, id);
  }
}
