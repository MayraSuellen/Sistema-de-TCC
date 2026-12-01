import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import type { UsuarioAutenticado } from '../auth/auth.types';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { DisponibilidadeService } from './disponibilidade.service';
import { CriarBloqueioDto } from './dto/criar-bloqueio.dto';
import { SalvarHorariosDto } from './dto/salvar-horarios.dto';

// RF08: horarios de atendimento e bloqueios do orientador
@Controller('disponibilidade')
@UseGuards(JwtAuthGuard, RolesGuard)
export class DisponibilidadeController {
  constructor(private readonly service: DisponibilidadeService) {}

  @Get()
  @Roles('ORIENTADOR')
  minha(@CurrentUser() user: UsuarioAutenticado) {
    return this.service.obter(user.id);
  }

  @Put('horarios')
  @Roles('ORIENTADOR')
  salvarHorarios(
    @CurrentUser() user: UsuarioAutenticado,
    @Body() dto: SalvarHorariosDto,
  ) {
    return this.service.salvarHorarios(user.id, dto);
  }

  @Post('bloqueios')
  @Roles('ORIENTADOR')
  criarBloqueio(
    @CurrentUser() user: UsuarioAutenticado,
    @Body() dto: CriarBloqueioDto,
  ) {
    return this.service.adicionarBloqueio(user.id, dto);
  }

  @Delete('bloqueios/:id')
  @Roles('ORIENTADOR')
  @HttpCode(204)
  removerBloqueio(
    @CurrentUser() user: UsuarioAutenticado,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.service.removerBloqueio(user.id, id);
  }

  @Get('meu-orientador')
  @Roles('ALUNO')
  doMeuOrientador(@CurrentUser() user: UsuarioAutenticado) {
    return this.service.doMeuOrientador(user.id);
  }
}
