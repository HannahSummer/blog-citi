import { Module } from '@nestjs/common'
import { AuthModule } from '../auth/auth.module'
import { NewsletterController, NewsletterPainelController } from './newsletter.controller'
import { NewsletterService } from './newsletter.service'
import { criarTransporteSmtp, TRANSPORTE_EMAIL } from './transporte'

@Module({
  imports: [AuthModule],
  controllers: [NewsletterController, NewsletterPainelController],
  // O transporte é trocado por um falso nos testes (api/test/newsletter.spec.ts).
  providers: [NewsletterService, { provide: TRANSPORTE_EMAIL, useFactory: criarTransporteSmtp }],
  exports: [NewsletterService],
})
export class NewsletterModule {}
