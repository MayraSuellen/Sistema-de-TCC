import {
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { PessoasRepository } from '../pessoas/pessoas.repository';
import { LoginDto } from './dto/login.dto';
import type { UsuarioAutenticado } from './auth.types';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly pessoas: PessoasRepository,
    private readonly jwt: JwtService,
  ) {}

  async login(dto: LoginDto) {
    const pessoa = await this.pessoas.buscarPorEmail(
      dto.email.trim().toLowerCase(),
    );

    const credenciaisOk =
      pessoa !== null &&
      pessoa.ativo &&
      (await bcrypt.compare(dto.senha, pessoa.senhaHash));

    if (!pessoa || !credenciaisOk) {
      throw new UnauthorizedException('E-mail ou senha inválidos.');
    }

    const accessToken = await this.jwt.signAsync({
      sub: pessoa.id,
      papel: pessoa.papel,
    });

    return {
      accessToken,
      usuario: {
        id: pessoa.id,
        nome: pessoa.nome,
        email: pessoa.email,
        papel: pessoa.papel,
      },
    };
  }

  async perfil(id: number) {
    const pessoa = await this.pessoas.buscarPublicoPorId(id);
    if (!pessoa || !pessoa.ativo) {
      throw new UnauthorizedException('Usuário inativo ou inexistente.');
    }
    return pessoa;
  }

  async assumirComo(usuarioAtual: UsuarioAutenticado, pessoaId: number) {
    if (usuarioAtual.impersonadorId) {
      throw new ForbiddenException('Não é permitido iniciar outra impersonação.');
    }

    const coordenador = await this.pessoas.buscarPublicoPorId(usuarioAtual.id);
    if (!coordenador || !coordenador.ativo || coordenador.papel !== 'COORDENADOR') {
      throw new UnauthorizedException('Acesso da coordenação inválido.');
    }

    if (pessoaId === coordenador.id) {
      throw new ForbiddenException('Não é permitido executar como a própria conta.');
    }

    const pessoa = await this.pessoas.buscarPublicoPorId(pessoaId);
    if (!pessoa || !pessoa.ativo) {
      throw new NotFoundException('Usuário inexistente ou inativo.');
    }

    const accessToken = await this.jwt.signAsync(
      {
        sub: pessoa.id,
        papel: pessoa.papel,
        impersonadorId: coordenador.id,
      },
      { expiresIn: '15m' },
    );

    this.logger.warn(
      `Coordenador ${coordenador.id} iniciou acesso como usuario ${pessoa.id}`,
    );

    return {
      accessToken,
      usuario: {
        id: pessoa.id,
        nome: pessoa.nome,
        email: pessoa.email,
        papel: pessoa.papel,
      },
    };
  }
}
