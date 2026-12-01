import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export const DECISOES = ['APROVADA', 'CORRECAO_SOLICITADA'] as const;
export type Decisao = (typeof DECISOES)[number];

export class AvaliarVersaoDto {
  @IsIn(DECISOES)
  decisao!: Decisao;

  // Obrigatorio ao pedir correcao (o aluno precisa saber o que mudar)
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  parecer?: string;
}
