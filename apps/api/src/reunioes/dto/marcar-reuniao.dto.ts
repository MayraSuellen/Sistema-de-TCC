import {
  IsDateString,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import { DURACOES_MIN } from '../reunioes.regras';

export const FORMATOS = ['PRESENCIAL', 'ONLINE'] as const;

export class MarcarReuniaoDto {
  // Obrigatorio para o orientador; o aluno sempre usa o proprio TCC
  @IsOptional()
  @IsInt()
  @Min(1)
  tccId?: number;

  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  pauta!: string;

  // Data e hora com fuso (ISO 8601), ex.: 2026-10-08T17:00:00.000Z
  @IsDateString({ strict: true })
  inicio!: string;

  @IsIn(DURACOES_MIN)
  duracaoMin!: number;

  @IsIn(FORMATOS)
  formato!: (typeof FORMATOS)[number];

  // Sala ou link da chamada
  @IsOptional()
  @IsString()
  @MaxLength(200)
  local?: string;

  // Ao registrar uma reuniao que ja aconteceu, a ata pode vir junto
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  ata?: string;
}
