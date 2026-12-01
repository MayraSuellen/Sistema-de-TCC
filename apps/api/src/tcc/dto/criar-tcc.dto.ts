import { IsInt, IsNotEmpty, IsString, MaxLength, Min } from 'class-validator';

export class CriarTccDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  titulo!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(5000)
  resumo!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  areaPesquisa!: string;

  @IsInt()
  @Min(1)
  orientadorId!: number;
}
