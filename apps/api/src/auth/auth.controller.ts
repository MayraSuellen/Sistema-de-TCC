import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  UseGuards,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import type { UsuarioAutenticado } from './auth.types';
import { CurrentUser } from './decorators/current-user.decorator';
import { Roles as Papeis } from './decorators/roles.decorator';
import { AssumirUsuarioDto } from './dto/assumir-usuario.dto';
import { RolesGuard } from './guards/roles.guard';
import { LoginDto } from './dto/login.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';

@Controller('auth')
export class AuthController {
  constructor(private readonly service: AuthService) {}

  @Post('login')
  @HttpCode(200)
  login(@Body() dto: LoginDto) {
    return this.service.login(dto);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  me(@CurrentUser() user: UsuarioAutenticado) {
    return this.service.perfil(user.id);
  }

  @Post('assumir')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Papeis('COORDENADOR')
  assumir(
    @CurrentUser() user: UsuarioAutenticado,
    @Body() dto: AssumirUsuarioDto,
  ) {
    return this.service.assumirComo(user, dto.usuarioId);
  }
}
