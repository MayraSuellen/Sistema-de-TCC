import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { AvisosModule } from './avisos/avisos.module';
import { DisponibilidadeModule } from './disponibilidade/disponibilidade.module';
import { HistoricoModule } from './historico/historico.module';
import { PessoasModule } from './pessoas/pessoas.module';
import { PrazosModule } from './prazos/prazos.module';
import { PrismaModule } from './prisma/prisma.module';
import { ReunioesModule } from './reunioes/reunioes.module';
import { TccModule } from './tcc/tcc.module';
import { VersoesModule } from './versoes/versoes.module';
import { BancaModule } from './banca/banca.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    PessoasModule,
    AuthModule,
    TccModule,
    AvisosModule,
    PrazosModule,
    VersoesModule,
    ReunioesModule,
    HistoricoModule,
    DisponibilidadeModule,
    BancaModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}