import { Module } from '@nestjs/common';
import { AvisosModule } from '../avisos/avisos.module';
import { DisponibilidadeModule } from '../disponibilidade/disponibilidade.module';
import { ReunioesController } from './reunioes.controller';
import { ReunioesRepository } from './reunioes.repository';
import { ReunioesService } from './reunioes.service';

@Module({
  imports: [AvisosModule, DisponibilidadeModule],
  controllers: [ReunioesController],
  providers: [ReunioesService, ReunioesRepository],
})
export class ReunioesModule {}
