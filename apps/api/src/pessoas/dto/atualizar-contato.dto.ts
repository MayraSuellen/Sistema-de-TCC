import { IsString } from 'class-validator';

// RF10: o aluno mantem o proprio telefone/WhatsApp; vazio apaga
export class AtualizarContatoDto {
  @IsString()
  telefone!: string;
}
