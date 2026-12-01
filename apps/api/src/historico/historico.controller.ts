import {
  Controller,
  Get,
  Param,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';
import type { UsuarioAutenticado } from '../auth/auth.types';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { HistoricoService } from './historico.service';

// RF08: historico completo do TCC (orientacoes, entregas, prazos e reunioes)
@Controller('tcc')
@UseGuards(JwtAuthGuard, RolesGuard)
export class HistoricoController {
  constructor(private readonly service: HistoricoService) {}

  @Get('meu/historico')
  @Roles('ALUNO')
  meu(@CurrentUser() user: UsuarioAutenticado) {
    return this.service.doAluno(user.id);
  }

  // TCCs que o orientador logado ja orientou e passaram para outro professor
  @Get('orientacoes-anteriores')
  @Roles('ORIENTADOR')
  anteriores(@CurrentUser() user: UsuarioAutenticado) {
    return this.service.orientacoesAnteriores(user.id);
  }

  @Get(':id/historico')
  @Roles('ORIENTADOR', 'COORDENADOR')
  doTcc(
    @CurrentUser() user: UsuarioAutenticado,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.service.doTcc(user, id);
  }
}
