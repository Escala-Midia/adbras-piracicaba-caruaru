/**
 * ADBRAS Piracicaba Caruaru — Regional 13
 * Arquivo de configuração central, dados iniciais e integração opcional com Supabase.
 *
 * IMPORTANTE:
 * - Senha inicial provisória da Área da Mídia: ADBRAS13
 *   No primeiro acesso, o sistema exige a troca obrigatória para uma senha definitiva.
 * - Para sincronizar alterações entre todos os aparelhos (igreja inteira),
 *   preencha os dados do Supabase abaixo e siga as instruções do arquivo LEIA-ME.md.
 */
(function (global) {
  'use strict';

  global.SITE_CONFIG = {
    appVersion: '2.0.0',
    storageKey: 'adbras_r13_data_v1',
    authStorageKey: 'adbras_r13_auth_v1',
    sessionStorageKey: 'adbras_r13_session_v1',
    lockoutStorageKey: 'adbras_r13_lockout_v1',

    // Senha provisória usada apenas na primeira inicialização (troca obrigatória no 1º acesso).
    initialMediaPassword: 'ADBRAS13',

    // Integração opcional com Supabase (deixe enabled: false para uso local imediato).
    supabase: {
      enabled: false,
      url: '',       // Ex.: 'https://SEU-PROJETO.supabase.co'
      anonKey: '',   // Sua chave pública (anon key) do projeto Supabase
      table: 'site_content',
      rowId: 'regional13'
    },

    // Dados originais oficiais da ADBRAS Piracicaba Caruaru — Regional 13.
    defaultData: {
      links: {
        instagramOfficial: 'https://www.instagram.com/adbraspiracicabacaruaru/',
        calendarUrl: '#proximos-eventos'
      },

      schedule: [
        {
          id: 'sch-seg',
          day: 'Segunda-feira',
          items: [
            '07:00 às 08:00 — Consagração na Igreja (Sede)',
            '19:00 — Círculo de Oração',
            '19:00 — Curso Teológico Básico'
          ]
        },
        {
          id: 'sch-qua',
          day: 'Quarta-feira',
          items: [
            '19:30 — Culto de Ensino',
            '19:00 — Curso Teológico Médio'
          ]
        },
        {
          id: 'sch-dom',
          day: 'Domingo',
          items: [
            '09:00 — Escola Bíblica Dominical',
            '18:30 — Culto da Família'
          ]
        },
        {
          id: 'sch-sab',
          day: 'Sábado',
          items: [
            '07:00 às 08:00 — Consagração na Igreja (Sede)'
          ]
        },
        {
          id: 'sch-1sab',
          day: 'Primeiro sábado do mês',
          items: [
            '14:00 — Reunião Geral de Membros e Obreiros',
            '18:30 — Santa Ceia Geral'
          ]
        }
      ],

      events: [
        {
          id: 'evt-1',
          date: '17 de setembro',
          title: 'Culto de Ação de Graças do Pastor Cleyton Bueno',
          description: 'Alto do Moura'
        },
        {
          id: 'evt-2',
          date: '26 e 27 de setembro',
          title: 'Congresso de Varões',
          description: 'Na Sede'
        },
        {
          id: 'evt-3',
          date: '10 e 11 de outubro',
          title: 'Festividade do Templo',
          description: 'Na Sede, com comemoração do centenário das Assembleias de Deus.'
        }
      ],

      congregations: [
        { id: 'cg-1',  name: 'São João da Escócia',     instagram: 'https://www.instagram.com/admpsjdaescocia/' },
        { id: 'cg-2',  name: 'São Francisco',           instagram: 'https://www.instagram.com/admp.saofrancisco/' },
        { id: 'cg-3',  name: 'Vila Peladas',            instagram: 'https://www.instagram.com/admp.vilapeladas/' },
        { id: 'cg-4',  name: 'Vila Igrejinha',          instagram: 'https://www.instagram.com/vila.igrejinhaadbras/' },
        { id: 'cg-5',  name: 'Vila do Aeroporto',       instagram: 'https://www.instagram.com/admp.viladoaeroporto/' },
        { id: 'cg-6',  name: 'Petrópolis',              instagram: 'https://www.instagram.com/admp.petropolis/' },
        { id: 'cg-7',  name: 'Pesqueira',               instagram: 'https://www.instagram.com/admp.pesqueiracentenario/' },
        { id: 'cg-8',  name: 'Riacho Doce',             instagram: 'https://www.instagram.com/admp.riachodoce/' },
        { id: 'cg-9',  name: 'Sanharó',                 instagram: 'https://www.instagram.com/admp.sanharo/' },
        { id: 'cg-10', name: 'Cachoeirinha Centro',     instagram: 'https://www.instagram.com/admp.cachoeirinhacentro/' },
        { id: 'cg-11', name: 'Cachoeirinha Noemia',     instagram: 'https://www.instagram.com/admp.cachoeirinhanoemia/' },
        { id: 'cg-12', name: 'José Liberato',           instagram: 'https://www.instagram.com/admp.joseliberato/' },
        { id: 'cg-13', name: 'José Carlos de Oliveira', instagram: 'https://www.instagram.com/admp.josecarlosoliv/' }
      ],

      photos: {
        main: {
          kicker: 'Memórias da Regional 13',
          title: 'Álbum oficial de fotos',
          description: 'Confira os registros dos eventos da ADBRAS Piracicaba Caruaru — Regional 13 no álbum oficial do Google Fotos.',
          buttonLabel: 'Acessar álbum de fotos',
          url: 'https://photos.app.goo.gl/DcSBhNesNE8weokJ9'
        },
        extras: [
          {
            id: 'alb-umadp-2026',
            badge: 'Novo álbum',
            title: 'CONGRESSO UMADP 2026',
            buttonLabel: 'Acessar fotos do Congresso UMADP 2026',
            url: 'https://photos.app.goo.gl/QrMfaZ3DdxjT8nzX8'
          }
        ]
      },

      location: {
        heading: 'ADBRÁS PIRACICABA CARUARU REGIONAL 13',
        address: 'Rua da Prosperidade | Salgado | Caruaru',
        note: 'Este é o endereço informado para a nossa sede regional.',
        mapsUrl: 'https://www.google.com/maps/search/?api=1&query=ADBRAS%20Piracicaba%20Caruaru%20Regional%2013%20Rua%20da%20Prosperidade%20Salgado%20Caruaru',
        cardTitle: 'Salgado — Caruaru',
        cardSubtitle: 'Rua da Prosperidade'
      }
    }
  };
})(window);
