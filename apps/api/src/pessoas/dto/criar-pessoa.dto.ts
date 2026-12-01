import {
  IsEmail,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Min,
  MinLength,
  Matches,
  ValidateIf,
} from 'class-validator';

export const PAPEIS_CADASTRAVEIS = [
  'ALUNO',
  'ORIENTADOR',
  'AVALIADOR',
  'COORDENADOR',
] as const;
export type PapelCadastravel = (typeof PAPEIS_CADASTRAVEIS)[number];

export class CriarPessoaDto {
  @IsString()
  @IsNotEmpty()
  nome!: string;

  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(8)
  @Matches(/\p{Lu}/u, {
    message: 'A senha precisa ter pelo menos uma letra maiúscula.',
  })
  @Matches(/[^\p{L}\p{N}]/u, {
    message: 'A senha precisa ter pelo menos um caractere especial.',
  })
  senha!: string;

  @IsIn(PAPEIS_CADASTRAVEIS)
  papel!: PapelCadastravel;

  // Aluno
  @ValidateIf((o: CriarPessoaDto) => o.papel === 'ALUNO')
  @IsString()
  @IsNotEmpty()
  matricula?: string;

  @ValidateIf((o: CriarPessoaDto) => o.papel === 'ALUNO')
  @IsString()
  @IsNotEmpty()
  curso?: string;

  @ValidateIf((o: CriarPessoaDto) => o.papel === 'ALUNO')
  @IsInt()
  @Min(1)
  periodo?: number;

  // Telefone/WhatsApp do perfil (opcional)
  @IsOptional()
  @IsString()
  telefone?: string;

  // Orientador e Avaliador
  @ValidateIf(
    (o: CriarPessoaDto) => o.papel === 'ORIENTADOR' || o.papel === 'AVALIADOR',
  )
  @IsString()
  @IsNotEmpty()
  areaAtuacao?: string;

  // Orientador
  @IsOptional()
  @IsInt()
  @Min(1)
  limiteOrientandos?: number;

  // Avaliador
  @ValidateIf((o: CriarPessoaDto) => o.papel === 'AVALIADOR')
  @IsString()
  @IsNotEmpty()
  instituicao?: string;

  // Coordenador
  @ValidateIf((o: CriarPessoaDto) => o.papel === 'COORDENADOR')
  @IsString()
  @IsNotEmpty()
  departamento?: string;
}
