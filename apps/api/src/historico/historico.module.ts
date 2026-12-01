import { Module } from '@nestjs/common';
import { HistoricoController } from './historico.controller';
import { HistoricoRepository } from './historico.repository';
import { HistoricoService } from './historico.service';

@Module({
  controllers: [HistoricoController],
  providers: [HistoricoService, HistoricoRepository],
})
export class HistoricoModule {}
