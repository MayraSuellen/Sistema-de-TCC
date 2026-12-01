import { IsInt, Min } from 'class-validator';

export class AssumirUsuarioDto {
  @IsInt()
  @Min(1)
  usuarioId!: number;
}
