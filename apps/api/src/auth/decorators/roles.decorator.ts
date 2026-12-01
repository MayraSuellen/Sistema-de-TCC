import { SetMetadata } from '@nestjs/common';
import { PapelUsuario } from '../auth.types';

export const ROLES_KEY = 'papeis';
export const Roles = (...papeis: PapelUsuario[]) => SetMetadata(ROLES_KEY, papeis);
