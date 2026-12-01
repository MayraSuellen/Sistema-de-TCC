import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import type { UsuarioAutenticado } from '../auth/auth.types';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import type { Papel } from '../generated/prisma/enums';
import { AtualizarContatoDto } from './dto/atualizar-contato.dto';
import { AtualizarSenhaDto } from './dto/atualizar-senha.dto';
import { CriarPessoaDto, PAPEIS_CADASTRAVEIS } from './dto/criar-pessoa.dto';
import { PessoasService } from './pessoas.service';

@Controller('pessoas')
@UseGuards(JwtAuthGuard, RolesGuard)
export class PessoasController {
  constructor(private readonly service: PessoasService) {}

  // Somente o Coordenador cadastra usuarios
  @Post()
  @Roles('COORDENADOR')
  criar(@Body() dto: CriarPessoaDto) {
    return this.service.criar(dto);
  }

  // RF01: usuarios cadastrados, opcionalmente de um papel (?papel=ALUNO)
  @Get()
  @Roles('COORDENADOR')
  listar(@Query('papel') papel?: string) {
    if (papel && !(PAPEIS_CADASTRAVEIS as readonly string[]).includes(papel)) {
      throw new BadRequestException('Papel inválido.');
    }
    return this.service.listar(papel as Papel | undefined);
  }

  // O usuario autenticado consulta e atualiza o proprio contato
  @Get('eu/contato')
  meuContato(@CurrentUser() user: UsuarioAutenticado) {
    return this.service.meuContato(user.id);
  }

  @Patch('eu/contato')
  atualizarContato(
    @CurrentUser() user: UsuarioAutenticado,
    @Body() dto: AtualizarContatoDto,
  ) {
    return this.service.atualizarContato(user.id, dto);
  }

  @Patch('eu/senha')
  atualizarSenha(
    @CurrentUser() user: UsuarioAutenticado,
    @Body() dto: AtualizarSenhaDto,
  ) {
    return this.service.atualizarSenha(user.id, dto.senha);
  }
}
