<p align="center">
  <img src="public/favicon.svg" width="88" alt="" />
</p>

<h1 align="center">open-mouse</h1>

<p align="center">
  Configure seu mouse sem fio direto do navegador.<br />
  Sem instalar nada, sem conta e sem internet depois da primeira visita.
</p>

---

O open-mouse conversa com o mouse pelo navegador (WebHID) e mostra só o que ele realmente
permite configurar. Tudo acontece no seu computador: nada é enviado para servidor nenhum.

## O que dá para fazer

- **DPI por níveis**: até 5 níveis, escolhidos com um clique. Ajuste pela barra ou digitando o valor.
- **Botões**: troque a função de cada botão, com os botões marcados na foto do mouse.
- **Rolagem**: roda com passos ou livre, inverter a direção da roda principal e da lateral.
- **Bateria e conexão**: nível de carga e tipo de conexão.
- **Lembra suas escolhas**: muitos mouses voltam ao padrão quando desligam. O open-mouse
  reaplica suas configurações quando o mouse reconecta com o app aberto.
- Tema claro e escuro.

## Mouses

| Mouse | Conexão | Situação |
|---|---|---|
| Logitech MX Master 3S | Bluetooth | Funciona (DPI, botões, rolagem, bateria) |
| Attack Shark X11 | Dongle 2.4G | Reconhecido, protocolo em estudo |
| Fantech W195R | Bluetooth | Reconhecido, o navegador não expõe a configuração |

Só mouses aparecem no seletor. Teclados e outros dispositivos ficam de fora.

## Como usar

Precisa de um navegador baseado em Chromium (Chrome, Edge, Brave, Opera). Firefox e Safari
não têm WebHID.

```bash
pnpm install
pnpm start
```

Abra `http://localhost:4200`, clique no **+** e escolha seu mouse.

> **Linux:** se o mouse não aparecer, seu usuário pode não ter acesso ao `hidraw`.
> Uma regra do udev com `TAG+="uaccess"` para o fabricante resolve.

## Como funciona

Cada marca é um driver em `src/app/core/drivers/<marca>`. O driver reconhece os modelos,
lê o mouse e descreve cada configuração com controles genéricos (faixa, liga/desliga, escolha,
informação). A tela desenha esses controles sem saber de que marca é o mouse, então uma marca
nova não precisa mexer em nenhuma tela.

```
src/app/core/drivers/
  driver.ts       contrato que toda marca implementa
  registry.ts     lista de marcas
  logitech/       HID++ 2.0
  attack-shark/
  fantech/
```

Para adicionar uma marca: crie a pasta com os modelos e a conexão, depois registre em
`registry.ts`.

## Desenvolvimento

```bash
pnpm build                    # build de produção
pnpm exec ng test --no-watch  # testes
```

Angular 22, TypeScript e three.js (só para o desenho genérico de mouses sem foto).

## Créditos

- [Solaar](https://github.com/pwr-Solaar/Solaar): referência para os comandos HID++ da Logitech.
- [OpenLogi](https://github.com/aprilnea/openlogi): fotos dos produtos e posições dos botões,
  carregadas do catálogo que o projeto hospeda.
- Logitech, MX Master, Attack Shark e Fantech são marcas de seus donos. Este projeto não tem
  ligação com nenhuma delas.
