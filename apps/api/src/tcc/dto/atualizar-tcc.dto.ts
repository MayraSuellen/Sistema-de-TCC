import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

// O orientador nao pode ser trocado aqui (transferencia e o RF11).
export class AtualizarTccDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  titulo?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(5000)
  resumo?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  areaPesquisa?: string;
}
