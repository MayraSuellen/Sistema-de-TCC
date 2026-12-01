import { Module } from '@nestjs/common';
import { AvisosModule } from '../avisos/avisos.module';
import { TccModule } from '../tcc/tcc.module';
import { PrazosController } from './prazos.controller';
import { PrazosRepository } from './prazos.repository';
import { PrazosService } from './prazos.service';

@Module({
  imports: [TccModule, AvisosModule],
  controllers: [PrazosController],
  providers: [PrazosService, PrazosRepository],
})
export class PrazosModule {}
