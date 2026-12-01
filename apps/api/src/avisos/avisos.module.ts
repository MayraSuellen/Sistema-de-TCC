import { Module } from '@nestjs/common';
import { EmailModule } from '../email/email.module';
import { AvisosController } from './avisos.controller';
import { AvisosRepository } from './avisos.repository';
import { AvisosService } from './avisos.service';

@Module({
  imports: [EmailModule],
  controllers: [AvisosController],
  providers: [AvisosService, AvisosRepository],
  exports: [AvisosService],
})
export class AvisosModule {}
