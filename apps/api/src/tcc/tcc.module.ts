import { Module } from '@nestjs/common';
import { AvisosModule } from '../avisos/avisos.module';
import { TccController } from './tcc.controller';
import { TccRepository } from './tcc.repository';
import { TccService } from './tcc.service';

@Module({
  imports: [AvisosModule],
  controllers: [TccController],
  providers: [TccService, TccRepository],
  exports: [TccRepository],
})
export class TccModule {}
