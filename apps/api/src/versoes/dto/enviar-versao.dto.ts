import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import type { TipoMaterial } from '../versoes.regras';

export const TIPOS_MATERIAL = [
  'CAPITULO',
  'TCC_COMPLETO',
  'CORRECAO',
  'OUTRO',
] as const;

// ATENCAO: este arquivo e uma PROPOSTA. Eu nao vi o enviar-versao.dto.ts atual.
// Abra o seu e mantenha o estilo dele (biblioteca de validacao, mensagens e o
// limite de tamanho das observacoes). O que muda e o conteudo: sai "etapa" e
// entram tipoMaterial, etapaId e nomeOutro.
export class EnviarVersaoDto {
  @IsIn(TIPOS_MATERIAL)
  tipoMaterial!: TipoMaterial;

  // Para CAPITULO, TCC_COMPLETO e CORRECAO
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  etapaId?: number;

  // Para OUTRO
  @IsOptional()
  @IsString()
  @MaxLength(100)
  nomeOutro?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  observacoes?: string;
}