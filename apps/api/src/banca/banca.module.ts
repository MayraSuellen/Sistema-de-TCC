import { Module } from '@nestjs/common';
import { AvisosModule } from '../avisos/avisos.module';
import { BancaController } from './banca.controller';
import { BancaRepository } from './banca.repository';
import { BancaService } from './banca.service';

@Module({
  imports: [AvisosModule],
  controllers: [BancaController],
  providers: [BancaService, BancaRepository],
  exports: [BancaRepository],
})
export class BancaModule {}