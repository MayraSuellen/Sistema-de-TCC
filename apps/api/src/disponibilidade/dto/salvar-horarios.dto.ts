import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsInt,
  Matches,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { MAX_HORARIOS } from '../disponibilidade.regras';

export class HorarioDto {
  @IsInt()
  @Min(0)
  @Max(6)
  diaSemana!: number;

  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, { message: 'Use o formato HH:mm' })
  inicio!: string;

  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, { message: 'Use o formato HH:mm' })
  fim!: string;
}

export class SalvarHorariosDto {
  @IsArray()
  @ArrayMaxSize(MAX_HORARIOS)
  @ValidateNested({ each: true })
  @Type(() => HorarioDto)
  horarios!: HorarioDto[];
}
