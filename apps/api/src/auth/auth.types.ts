export type PapelUsuario = 'ALUNO' | 'ORIENTADOR' | 'AVALIADOR' | 'COORDENADOR';

export interface UsuarioAutenticado {
  id: number;
  papel: PapelUsuario;
  impersonadorId?: number;
}
