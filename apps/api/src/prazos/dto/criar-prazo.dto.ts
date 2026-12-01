import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
} from 'class-validator';

export const TIPOS_MARCO = [
  'QUALIFICACAO',
  'ENTREGA_PARCIAL',
  'DEFESA',
] as const;
export type TipoMarco = (typeof TIPOS_MARCO)[number];

export const FORMATO_DATA = /^\d{4}-\d{2}-\d{2}$/;

export class CriarPrazoDto {
  @IsIn(TIPOS_MARCO)
  tipo!: TipoMarco;

  @Matches(FORMATO_DATA, {
    message: 'dataLimite deve estar no formato AAAA-MM-DD',
  })
  dataLimite!: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  descricao?: string;

  // Sem tccId o prazo e geral (so a coordenacao cria)
  @IsOptional()
  @IsInt()
  @Min(1)
  tccId?: number;
}
