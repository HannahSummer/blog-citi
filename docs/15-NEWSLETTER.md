# 15 — Newsletter

Este guia explica como a newsletter do blog funciona: quem recebe, como montar e testar uma edição, como disparar para a lista e o que configurar na primeira vez. Serve para quem cuida do conteúdo e para quem mantém a API.

## Como funciona

```
Inscrição (bloco da Home e das notícias, ou "quero receber" no diagnóstico)
        │
        ▼
Banco: newsletter_inscricoes (e-mail, consentimento, ativo, código para cancelar)
        │
        ▼
Painel → Newsletter: montar a edição → prévia → e-mail de teste → enviar para os inscritos
        │
        ▼
API envia um e-mail por pessoa, por SMTP, cada um com o próprio link "Cancelar inscrição"
        │
        ▼
Leitor clica num artigo (utm_source=newsletter) → aparece em Métricas → Campanhas
```

- **Quem recebe:** só os inscritos **ativos**. Quem cancelou não recebe mais. Se a pessoa se inscrever de novo, pelo blog ou pelo diagnóstico, volta a receber.
- **Envio:** a própria API manda os e-mails por SMTP. Funciona com qualquer provedor, e não é preciso exportar CSV para outra ferramenta.
- **Cancelamento (LGPD):** todo e-mail tem o link **Cancelar inscrição**, que é obrigatório. Ele abre a página `/blog/newsletter/cancelar`, e a pessoa confirma com um clique. O e-mail também leva o cabeçalho `List-Unsubscribe`, que faz o Gmail e o Outlook mostrarem o botão de cancelar ao lado do remetente.
- **Histórico:** cada disparo fica registrado (assunto, quem enviou, quantos receberam, falhas). Os e-mails de teste não entram no histórico.

## Montar e enviar uma edição

No painel, abra **Newsletter** (`/blog/admin/newsletter`).

1. **Modelo base.** A tela já abre com o modelo preenchido: assunto com a data, prévia, um texto de abertura e os artigos e notícias dos últimos 8 dias marcados. Se não houver nada na semana, ela marca os 3 mais recentes. **Voltar ao modelo** descarta o texto atual e recomeça.
2. **Ajuste o texto.** Use um assunto curto e concreto, de até 120 caracteres. Na abertura, deixe uma linha em branco entre os parágrafos. O rascunho fica guardado no navegador, então dá para sair da tela e voltar.
3. **Escolha o conteúdo.** Marque de 1 a 6 artigos e de 0 a 6 notícias. As notícias vêm das publicadas no painel e levam o link e o nome da fonte original.
4. **Confira a prévia** à direita. Ela mostra o e-mail exatamente como vai chegar.
5. **Envie um teste.** Sem preencher o campo, o teste vai para o seu e-mail do painel. O assunto chega com **[Teste]** na frente. Abra no celular e no computador, clique nos links e confira se não caiu no spam.
6. **Envie para os inscritos.** O botão mostra quantas pessoas vão receber e pede confirmação. Se a lista mudar entre abrir a tela e confirmar, a API recusa o envio e pede para confirmar de novo.
7. **Acompanhe** o andamento em **Edições enviadas**, que se atualiza sozinho enquanto o envio acontece.

Não dá para desfazer um disparo. Só uma edição é enviada por vez.

### Boas práticas

- **Frequência:** mantenha uma frequência fixa, por exemplo quinzenal ou semanal, logo depois da publicação dos artigos. Quem assina espera regularidade.
- **Tamanho:** três artigos e duas ou três notícias bastam. E-mail longo demais é lido pela metade.
- **Notícias:** valem as mesmas regras do blog. O resumo é nosso, com a fonte e o link original ([02 — Notícias](02-NOTICIAS.md)).
- **Assunto:** evite tudo em maiúsculas, excesso de pontos de exclamação e palavras como "grátis" ou "promoção", que aumentam a chance de cair no spam.
- **Respostas:** o modelo convida o leitor a responder o e-mail. Configure `NEWSLETTER_RESPONDER_PARA` com uma caixa que alguém leia.

## Testar no computador

O `docker compose up -d --build` sobe junto o **Mailpit**, uma caixa de entrada falsa. Com ele, o painel local envia de verdade, mas os e-mails param ali e **não saem para a internet**.

1. Suba o ambiente e entre no painel em http://localhost:5173/blog/admin/newsletter.
2. Envie um teste ou dispare para a lista local.
3. Abra http://localhost:8025 para ver os e-mails. Lá dá para conferir:
   - a versão HTML e a versão em texto;
   - os cabeçalhos;
   - a aba **HTML Check**, que mostra a compatibilidade com Gmail, Outlook e Apple Mail. O modelo atual tem cerca de 90% de compatibilidade total, e o restante é só cantos arredondados.
4. Para testar o cancelamento, clique em **Cancelar inscrição** no e-mail recebido. O link abre o site local, porque no docker `NEWSLETTER_SITE_URL` aponta para http://localhost:5173.

### Teste chegando num e-mail de verdade

Para ver o e-mail no Gmail ou no Outlook antes de ter o provedor do CITi, aponte o docker local para um SMTP real. Ponha estas linhas no `.env` da raiz, que não vai para o git:

```bash
SMTP_HOST=smtp.gmail.com
SMTP_PORTA=587
SMTP_USUARIO=sua.conta@gmail.com
SMTP_SENHA=senha-de-app-de-16-letras
NEWSLETTER_REMETENTE="Blog CITi <sua.conta@gmail.com>"
NEWSLETTER_SITE_URL=https://blog.citi.org.br
```

- **Senha de app:** no Gmail, não é a senha normal. Ela é criada em myaccount.google.com/apppasswords e exige a verificação em duas etapas ligada.
- **Remetente:** no Gmail, precisa ser a própria conta.
- **Endereço do blog:** com `NEWSLETTER_SITE_URL` apontando para o blog no ar, o logo e os links funcionam no e-mail recebido.

Depois rode `docker compose up -d api`. No painel local, use **Enviar teste** com o seu e-mail no campo **Enviar o teste para**. **Não** use **Enviar para N inscritos** nesse modo: a lista local tem e-mails de teste, e eles receberiam de verdade. Ao terminar, apague essas linhas do `.env` e rode `docker compose up -d api` de novo, para voltar ao Mailpit.

Os testes automáticos estão em `api/test/newsletter.spec.ts` (inscrição, cancelamento, teste e disparo com falhas) e em `src/lib/newsletter-email.test.ts` (modelo do e-mail). Eles rodam no `npm run check` ([14 — Testes](14-TESTES.md)).

## Configurar em produção (primeira vez)

1. **Escolha o provedor SMTP**, numa conta do CITi. Qualquer um que dê SMTP serve. Opções com plano gratuito para começar:
   - **Brevo:** 300 e-mails por dia no plano gratuito.
   - **Resend:** 3 mil e-mails por mês e 100 por dia no plano gratuito.
   - **Amazon SES:** pago por uso, muito barato em volume.
   - **Google Workspace:** só para listas pequenas, porque tem limite diário de envio por conta.

   Confira os limites atuais no site do provedor antes de decidir.
2. **Autentique o domínio** `citi.org.br` no provedor. Ele mostra os registros de **SPF**, **DKIM** e, se possível, **DMARC** para criar no DNS. Sem isso, os e-mails caem no spam, e o Gmail pode recusar.
3. **Cadastre as variáveis na API**, no Coolify, e faça o redeploy:

   | Variável | Exemplo | Para quê |
   |---|---|---|
   | `SMTP_HOST` | `smtp-relay.brevo.com` | Servidor SMTP do provedor |
   | `SMTP_PORTA` | `587` | `587` (STARTTLS) ou `465` (TLS direto) |
   | `SMTP_USUARIO`, `SMTP_SENHA` | (do provedor) | Login do SMTP. Nunca commite |
   | `NEWSLETTER_REMETENTE` | `Blog CITi <newsletter@citi.org.br>` | Remetente. Precisa ser do domínio autenticado |
   | `NEWSLETTER_RESPONDER_PARA` | `contato@citi.org.br` | Opcional. Para onde vão as respostas |
   | `NEWSLETTER_SITE_URL` | `https://blog.citi.org.br` | Opcional. Endereço do blog nos links (este é o padrão) |
   | `NEWSLETTER_INTERVALO_MS` | `300` | Opcional. Pausa entre e-mails, para respeitar o limite por segundo do provedor |

4. **Rode a migração.** O deploy da API roda `prisma migrate deploy`, que aplica `20261214000000_newsletter_envio`. Ela só acrescenta: dá um código de cancelamento a cada inscrito que já existe e cria a tabela do histórico. Nenhum dado é apagado.
5. **Teste no painel de produção.** Envie um teste para você e confira a chegada no Gmail e no Outlook, a pasta de spam e o link de cancelar. Só depois faça o primeiro disparo.
6. **Anote o provedor e a conta** na tabela de acessos de [13 — Rotina e repasse](13-ROTINA-E-REPASSE.md).

Sem `SMTP_HOST` e `NEWSLETTER_REMETENTE`, a API sobe normalmente e o painel avisa que falta configurar. Dá para montar e ver a prévia, mas não dá para enviar.

## Onde está cada coisa

| Preciso mudar… | Arquivo |
|---|---|
| Visual e textos fixos do e-mail (cabeçalho, convite do diagnóstico, rodapé) | `src/lib/newsletter-email.ts` (`montarEmail`) |
| Texto de abertura e assunto do modelo base | `src/lib/newsletter-email.ts` (`ABERTURA_MODELO`, `edicaoModelo`) |
| Tela do painel | `src/pages/admin/AdminNewsletter.tsx` |
| Página de cancelamento | `src/pages/NewsletterCancelar.tsx` |
| Envio, histórico e cancelamento na API | `api/src/newsletter/` |
| Tabelas | `newsletter_inscricoes` e `newsletter_edicoes` (`api/prisma/schema.prisma`) |

O modelo do e-mail é compartilhado: o painel usa para a prévia e a API para o envio. Ao mudar esse arquivo, rode os testes do site e da API.

## Limites conhecidos

- **Tamanho da lista:** o envio é um e-mail por vez, com pausa entre eles. Com 300 ms de pausa, mil inscritos levam cerca de 5 minutos. Para listas de dezenas de milhares, vale passar para a API de envio em lote do provedor.
- **Reinício da API:** se a API reiniciar no meio de um disparo (por exemplo, num deploy), a edição fica como **Interrompida** no histórico, com o número de quem já recebeu. Não há retomada automática. Evite fazer deploy durante um envio.
- **Aberturas e cliques:** a API não mede quem abriu o e-mail. Os cliques nos artigos aparecem em **Métricas → Campanhas** (`newsletter-AAAA-MM-DD`), de forma anônima. Se quiser taxa de abertura, o painel do provedor SMTP costuma mostrar.
- **Cancelar com um clique pelo Gmail:** o cabeçalho `List-Unsubscribe` aponta para a página do site, onde a pessoa confirma. O cancelamento direto, sem abrir página (RFC 8058), só é exigido pelo Gmail para quem envia mais de 5 mil e-mails por dia.
