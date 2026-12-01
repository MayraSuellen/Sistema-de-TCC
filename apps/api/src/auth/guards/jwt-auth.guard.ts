import {
  CanActivate,
  ExecutionContext,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PapelUsuario } from '../auth.types';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  private readonly logger = new Logger(JwtAuthGuard.name);

  constructor(private readonly jwt: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const header: string | undefined = request.headers['authorization'];
    const [tipo, token] = header?.split(' ') ?? [];

    if (tipo !== 'Bearer' || !token) {
      throw new UnauthorizedException('Token ausente');
    }

    try {
      const payload = await this.jwt.verifyAsync<{
        sub: number;
        papel: PapelUsuario;
        impersonadorId?: number;
      }>(token);
      request.user = {
        id: payload.sub,
        papel: payload.papel,
        impersonadorId: payload.impersonadorId,
      };
      if (payload.impersonadorId !== undefined && request.method !== 'GET') {
        this.logger.warn(
          `Impersonacao: coordenador=${payload.impersonadorId}, usuario=${payload.sub}, ${request.method} ${request.url}`,
        );
      }
    } catch {
      throw new UnauthorizedException('Token inválido ou expirado.');
    }
    return true;
  }
}
