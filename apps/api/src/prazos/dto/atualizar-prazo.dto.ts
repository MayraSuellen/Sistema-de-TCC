import {
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import { FORMATO_DATA, TIPOS_MARCO } from './criar-prazo.dto';
import type { TipoMarco } from './criar-prazo.dto';

// O TCC do prazo nao muda: para outro aluno, crie outro prazo.
export class AtualizarPrazoDto {
  @IsOptional()
  @IsIn(TIPOS_MARCO)
  tipo?: TipoMarco;

  @IsOptional()
  @Matches(FORMATO_DATA, {
    message: 'dataLimite deve estar no formato AAAA-MM-DD',
  })
  dataLimite?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  descricao?: string;

  // Marcar ou desmarcar o marco individual como cumprido
  @IsOptional()
  @IsBoolean()
  concluido?: boolean;
}
