import {
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class AvaliarBancaDto {
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(10)
  nota: number;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  comentario?: string;
}