import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class RegistrarAtaDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(5000)
  ata!: string;
}
