import { IsIn, IsNotEmpty, IsString, MaxLength } from 'class-validator';

export const PUBLICOS_COMUNICADO = [
  'TODOS',
  'ALUNOS',
  'ORIENTADORES',
  'AVALIADORES',
] as const;
export type PublicoComunicado = (typeof PUBLICOS_COMUNICADO)[number];

export class PublicarComunicadoDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  titulo!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  mensagem!: string;

  @IsIn(PUBLICOS_COMUNICADO)
  publico!: PublicoComunicado;
}
