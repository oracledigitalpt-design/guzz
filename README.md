# GUZZ — LIVEON Fashion Experience

Demonstração pública de streetwear, com cinco cores, quatro perspetivas por cor e finalização local com LIVEON Receipt. Preço e especificações são ilustrativos. A finalização não processa pagamentos nem envia encomendas.

## Projeto

`dist/` contém o site estático. Para executar localmente, usa `python3 -m http.server 8765 --directory dist`. `originals/` guarda as cinco folhas compostas pelo ImageGen e a imagem de campanha. `./optimize-assets.sh` gera as vinte fotografias individuais com alpha e duas versões da capa em WebP. As vinte imagens representam a mesma proposta de modelagem. Os originais não são fotografias de peças físicas.

`dist/catalog.js` é a configuração de cores, tamanhos e preço em cêntimos. `dist/liveon/` guarda os componentes reutilizáveis de calha, SoundMotion, carrinho e talão.

## Proveniência LIVEON

- [Fábrica e acervo LIVEON](https://github.com/oracledigitalpt-design/liveon-engine-test./tree/f854a6a158196a79bf402845ca63fa99d1767798). Composição por camadas e interpolação criticamente amortecida adaptadas ao expositor.
- [True Munchies V4](https://github.com/oracledigitalpt-design/true-munchies-preview/tree/6df878e58900bfeddf6fddec1b5911609cb24442). SoundMotion de 240 ms, indicador de gesto e fontes.
- [LIVEON Receipt v1](https://github.com/oracledigitalpt-design/liveon-engine-test./tree/f854a6a158196a79bf402845ca63fa99d1767798/previews/crave-pizza). Renderização e animação reutilizadas, com finalização local da GUZZ.
- [Take A Break LIVEON](https://github.com/oracledigitalpt-design/take-a-break-liveon/tree/b38c4f4778504837708bcc949b24fe9b414896e2). Carrinho local e cálculo em cêntimos adaptados à chave cor/tamanho.

## Retoma e verificação

Publicação em GitHub Pages pela raiz do ramo `gh-pages`, gerada exclusivamente a partir da árvore `main:dist`. Faz alterações em `main` e sincroniza `gh-pages` com essa árvore. Os projetos de referência são apenas fontes de leitura.

O teste `qa/verify.cjs` usa Playwright em Chromium e WebKit. Com Playwright e os navegadores instalados, executa-o passando o endereço do servidor estático. A suite testa o expositor, perspetivas, as 25 variantes, persistência, totais e emissão do talão em desktop e em perfis móveis. Os testes não contactam serviços comerciais.
