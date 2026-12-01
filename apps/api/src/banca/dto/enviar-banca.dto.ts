
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsInt,
  IsPositive,
} from 'class-validator';

export class EnviarBancaDto {
  @IsInt()
  @IsPositive()
  versaoId!: number;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(3)
  @ArrayUnique()
  @IsInt({ each: true })
  @IsPositive({ each: true })
  avaliadorIds!: number[];
}
