import { IsString, Matches, MinLength } from 'class-validator';

export class AtualizarSenhaDto {
  @IsString()
  @MinLength(8, { message: 'A senha precisa de pelo menos 8 caracteres.' })
  @Matches(/\p{Lu}/u, {
    message: 'A senha precisa ter pelo menos uma letra maiúscula.',
  })
  @Matches(/[^\p{L}\p{N}]/u, {
    message: 'A senha precisa ter pelo menos um caractere especial.',
  })
  senha!: string;
}
