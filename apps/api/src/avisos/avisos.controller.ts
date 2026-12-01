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
import { AvisosService } from './avisos.service';
import { PublicarComunicadoDto } from './dto/publicar-comunicado.dto';

@Controller('avisos')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AvisosController {
  constructor(private readonly service: AvisosService) {}

  // Avisos da pessoa logada, mais recentes primeiro
  @Get()
  listar(@CurrentUser() user: UsuarioAutenticado) {
    return this.service.listar(user.id);
  }

  @Patch('lidos')
  @HttpCode(204)
  marcarTodosLidos(@CurrentUser() user: UsuarioAutenticado) {
    return this.service.marcarTodosLidos(user.id);
  }

  @Patch(':id/lido')
  @HttpCode(204)
  marcarLido(
    @CurrentUser() user: UsuarioAutenticado,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.service.marcarLido(user.id, id);
  }

  @Post('comunicados')
  @Roles('COORDENADOR')
  publicarComunicado(@Body() dto: PublicarComunicadoDto) {
    return this.service.publicarComunicado(dto);
  }
}
