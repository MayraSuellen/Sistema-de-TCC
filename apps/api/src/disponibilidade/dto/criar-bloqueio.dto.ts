import { IsDateString, IsOptional, IsString, MaxLength } from 'class-validator';

export class CriarBloqueioDto {
  // Data e hora com fuso (ISO 8601)
  @IsDateString({ strict: true })
  inicio!: string;

  @IsDateString({ strict: true })
  fim!: string;

  // Ex.: ferias, congresso, aula
  @IsOptional()
  @IsString()
  @MaxLength(120)
  motivo?: string;
}
