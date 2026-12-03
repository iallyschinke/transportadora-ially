# Transportadora — Ially & Agnelo

Sistema independente da lanchonete. Interface azul-marinho e turquesa em HTML, CSS e JavaScript; Node.js + Express no backend. Dados fictícios armazenados somente em array na memória do Web Service. Reiniciar apaga as entregas.

## Executar no PC 2 (transportadora)

Requer Node.js 20 ou superior e acesso ao registro npm para instalar Express. No Git Bash, na raiz:

```bash
npm install
npm test
npm start
```

Abra http://localhost:3002. A API inicia junto na porta 3000 (0.0.0.0). Não precisa abrir outro terminal para o Web Service. O npm install gera package-lock.json; ele não foi gerado na preparação devido à indisponibilidade do registro npm.

## Conectar o PC 1 (lanchonete)

1. Conecte os dois PCs à mesma rede privada. No PC 2, execute `ipconfig` e identifique o IPv4 do adaptador em uso.
2. No PC 1, altere somente `frontend/config.js` da lanchonete para `const URL_API = "http://192.168.1.50:3000";` (substitua pelo IPv4 real). Inicie a lanchonete com `npm start` e abra http://localhost:3001.
3. No PC 1, teste `curl -i http://192.168.1.50:3000/entregas` com o IP real. Deve retornar HTTP 200 e um array JSON.
4. Se houver bloqueio, confira o firewall do PC 2: permita entrada TCP 3000 apenas no perfil privado e rede local. Não desative o firewall nem redirecione portas no roteador. Redes escolares podem isolar dispositivos.
5. O CORS aceita localhost e 127.0.0.1 nas portas 3001/3002. Se abrir a interface por outro endereço, configure a origem exata via `ORIGENS_PERMITIDAS="http://IP:3001" npm start` (não necessário no fluxo padrão).

## Demonstração

Na lanchonete, solicite pedido fictício 101, cliente Teste, endereço Rua Central, 150. Na transportadora, clique Atualizar lista, selecione o ID, registre a coleta e depois conclua a entrega. Na lanchonete, clique Atualizar lista após cada mudança. A API rejeita pedidos duplicados e transições fora da ordem. Não há exclusão, pois não consta no contrato.

## Organização

- frontend: HTML, CSS, JS, configuração e logo SVG.
- backend/server.js: inicializa os dois servidores HTTP.
- backend/web-service.js: rotas Express e CORS.
- backend/entregas.js: validação, regras de negócio e array.
- testes: regras de negócio e integração HTTP (requer Express).
- contrato-api.md: contrato atualizado para porta 3000; copie a documentação para a lanchonete se desejar, sem compartilhar dados de execução.

Uso didático: HTTP sem autenticação ou TLS, somente dados fictícios e rede privada. CORS não substitui autenticação. Painel mostra as requisições feitas pela própria interface; não é um log global da API.
