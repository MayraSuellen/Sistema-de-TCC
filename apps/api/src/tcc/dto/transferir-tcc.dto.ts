import {
  IsInt,
  IsNotEmpty,
  IsString,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

// RF11: a coordenacao troca o orientador do TCC, registrando o motivo
export class TransferirTccDto {
  @IsInt()
  @Min(1)
  novoOrientadorId!: number;

  @IsString()
  @IsNotEmpty()
  @MinLength(5)
  @MaxLength(500)
  motivo!: string;
}
