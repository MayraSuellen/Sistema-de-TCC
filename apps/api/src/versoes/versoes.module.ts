import { Module } from '@nestjs/common';
import { ArmazenamentoModule } from '../armazenamento/armazenamento.module';
import { AvisosModule } from '../avisos/avisos.module';
import { BancaModule } from '../banca/banca.module';
import { VersoesController } from './versoes.controller';
import { VersoesRepository } from './versoes.repository';
import { VersoesService } from './versoes.service';

@Module({
  imports: [ArmazenamentoModule, AvisosModule, BancaModule],
  controllers: [VersoesController],
  providers: [VersoesService, VersoesRepository],
})
export class VersoesModule {}