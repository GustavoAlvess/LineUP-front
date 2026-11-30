# LineUP — Front-end

Front-end do [LineUP-back](https://github.com/GustavoAlvess/LineUP-back): eventos, ingressos, programação, check-in NFC e relatórios.
Feito em HTML, CSS e JavaScript puro — não precisa instalar nada nem rodar build.

## Como rodar

1. Suba o backend (`npm run dev` no LineUP-back) — por padrão em `http://localhost:3000`.
2. Se a API estiver em outro endereço, altere `API_URL` em `js/config.js`.
3. Abra o `index.html` no navegador (ou use a extensão **Live Server** do VS Code).

### Modo demonstração (sem backend)
Abra `index.html?demo` — usa dados fictícios em memória, com as mesmas regras da API.
Contas de teste (senha `12345678`): `participante@lineup.com`, `organizador@lineup.com`, `equipe@lineup.com`.

## Telas

| Rota | Quem acessa | O que faz |
|---|---|---|
| `#/` | todos | Lista de eventos publicados/ao vivo, busca e filtro por categoria |
| `#/evento/:id` | todos | Detalhes, lotes (compra) e programação (filtro por palco, favoritos ★) |
| `#/login`, `#/cadastro` | visitantes | Autenticação (JWT salvo no localStorage) |
| `#/ingressos` | PARTICIPANTE | Ingressos com código NFC, copiar código e gravar em tag NFC (Android) |
| `#/painel` | ORGANIZADOR | Meus eventos |
| `#/painel/novo` | ORGANIZADOR | Criar evento (nasce como rascunho) |
| `#/painel/evento/:id/{geral,lotes,programacao,relatorio}` | ORGANIZADOR | Editar/publicar/excluir, criar lotes e atrações, relatório |
| `#/checkin` | ORGANIZADOR, EQUIPE | Validação de ingresso digitando o token ou lendo NFC (Web NFC) |

## Estrutura

```
index.html
css/style.css          tema (cores no :root)
js/config.js           URL da API e modo demo
js/api.js              todas as chamadas HTTP
js/auth.js             sessão e favoritos
js/mock.js             API falsa do modo demo
js/ui.js               utilitários (formatação, modal, toast)
js/app.js              rotas e menu
js/pages/*.js          uma página por arquivo
```

## Observações sobre a API
- `GET /ingressos/eventos/:id/lotes` e `GET /programacao/eventos/:id` só funcionam para eventos publicados,
  então no painel os lotes/atrações de um **rascunho** só aparecem depois de publicar.
- Não existe rota para listar favoritos; o front guarda localmente quais itens o usuário marcou.
- Web NFC só funciona no Chrome para Android e em HTTPS (ou localhost).
