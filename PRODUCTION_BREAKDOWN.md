# PRODUCTION BREAKDOWN — *Brilhante: A Fundação de Mineiros (GO)*

> **Fase 2 — Engenharia Reversa & Guia Mestre de Produção (3D / Híbrido)**
> - **Referência Visual:** [*Brilhante — Curta Metragem de Animação (2021)*](https://www.youtube.com/watch?v=21mDekTZwsw) (Happy Kappy | `1920×1080` | `24 fps` | `02:50`)
> - **Tema Adaptado:** História da fundação de **Mineiros, Goiás** — narrado automaticamente em **PT-BR (Gemini TTS)**
> - **Formato Confirmado:** `9:16` Vertical Shorts/Reels (`1080×1920`, `24 fps`, composição vertical com safe zones de UI/legendas)
> - **Skills Ativas nesta Fase:** `watch` (`gemini-3.5-flash-lite`, 14.561 tokens) + `shot-director` + pesquisa histórica oficial (IBGE / registros de Mineiros)
> - **Nota de Evidência (`rea-video`):** A análise visual e sonora completa da referência foi realizada diretamente via `watch --engine gemini` (URL processada pelos servidores do Google). O download direto via `yt-dlp` retornou `HTTP 403` no IP de datacenter; caso queira rodar a perícia local adicional de stems/OCR no `rea-video`, basta subir um `.mp4` local em `out/ref_source/ref.mp4`.

---

## 1. Engenharia Reversa da Referência (*Brilhante*, 2021)

### 1.1 Mapa Cronológico (Observações Gemini via `watch`)

| Timecode | Ato na Referência | Direção de Arte, Cor & Luz | Câmera & Movimento | Áudio & Ritmo |
|---|---|---|---|---|
| `00:00–00:11` | **Exterior da Escola & Título** | 2D desenhado à mão com texturas de aquarela pastel; prédio amarelo-pastel, telhados roxo-acinzentados; quadro verde com ícones de giz e título cursivo branco **"Brilhante"** com estrelinhas. | Crane alto descendo e fazendo pan para a direita até a janela, seguido de push suave para dentro da sala. | Violão indie/lo-fi suave, melancólico e acolhedor; sem falas; murmúrio leve de ambiente. |
| `00:12–00:33` | **Desânimo & Caminhada ao Entardecer** | Personagem com cabeça de lâmpada apagada vs colegas levemente iluminados; céu de crepúsculo em gradiente magenta, roxo e laranja suave. | Plano médio fechado na carteira → *tracking shot* frontal recuando no nível dos olhos na rua do bairro. | Passos suaves na calçada, ambiência distante, violão + pads de cordas. |
| `00:35–00:40` | **Jantar & Pressão** | Sala com luz quente incandescente; pais com filamentos acesos e ícones simbólicos flutuantes (capelo, cifrão, livro vermelho). | Plano médio estático lateral reto sobre a mesa. | Música contida; narrativa puramente visual pelos ícones flutuantes. |
| `00:41–01:24` | **Noite no Quarto & Clímax (Estilhaço)** | Azuis/roxos noturnos frios em contraste com abajur amarelo forte; tomada elétrica → sobrecarga e vidro estilhaçando em faíscas. | Plano médio → *rack focus* para close-up no espelho → corte seco para close nas mãos e na tomada. | Zumbido elétrico agudo → **CRACK/SHATTER** alto → cacos no chão → **silêncio dramático**. |
| `01:25–01:46` | **Consequência & Guia Luminoso** | Quarto escuro; cabeça rachada com fita; espírito-lâmpada brilhante surge do armário trazendo acolhimento. | Enquadramentos íntimos e calmos → flash branco-dourado ofuscante (`01:46`). | Silêncio quebrado por harmônicos suaves; transição luminosa. |
| `01:48–02:04` | **Plano Onírico de Aceitação** | Cenário minimalista de chão verde-sálvia (*sage green*) fundindo-se em céu gradiente quente; comunidade diversa de personagens-lâmpada. | Planos médios e abertos com pan lento revelando a coletividade. | Crescendo caloroso de violão e cordas; sensação de pertencimento. |
| `02:06–02:43` | **Retorno em Golden Hour & Epílogo** | Luz dourada quente; adesivos de estrelas/corações nas rachaduras projetam bokeh colorido mágico nas paredes; créditos brancos no preto + cartela final **"Todos quebram às vezes"**. | Close-up íntimo → abertura suave para o quarto iluminado → corte para preto. | Resolução musical emotiva + *tail* suave no fim. |

### 1.2 DNA de Estilo (O Que Replicaremos em 3D / Híbrido)

1. **Estética Storybook Cel-Shaded + Aquarela:** Geometria 3D estilizada com sombreamento em degraus (*toon shading*), contornos finos de nanquim digital (*inverted-hull outline* em roxo-carvão `#2A2438`, nunca preto puro) e textura sutil de papel aquarelado sobreposta.
2. **Metáfora Central de Luz (*Brilho*):** Todo o arco emocional é contado pelo contraste entre **tons crepusculares/frios** (lavanda, roxo empoeirado, azul-noite) e **pontos motivados de luz quente/prismática** (lanternas, fogueira, diamante no rio, vitrais, bioluminescência).
3. **Ícones Simbólicos Flutuantes:** Pequenos símbolos desenhados a giz/nanquim (bússola, livro, picareta, diamantes, cruz da capela, datas cursivas com estrelinhas) flutuando delicadamente junto às cenas para reforçar a narrativa sem poluir o quadro.
4. **Câmera Contemplativa e Disciplinada:** Um movimento principal por plano, sempre selado com início, fim e respiro (*hold*). Sem movimentos frenéticos.
5. **Trilha Acústica + Narração Calma:** Mantemos o tapete musical intimista (violão dedilhado + cordas leves a `80 BPM`) e adicionamos **narração PT-BR calorosa e pausada** (com *ducking* automático de `-10 dB` na trilha durante a voz) + 1 silêncio retido no momento da descoberta do diamante no Rio Verde.

---

## 2. Base Histórica Verificada — Fundação de Mineiros (GO)

*Fontes: IBGE — Enciclopédia dos Municípios Brasileiros (1958, Vol. 36, pp. 278–282); registros históricos do Sudoeste Goiano (Prof. Martiniano J. Silva); dados IBGE/Censo 2022.*

- **Cenário Geográfico:** Extremo Sudoeste Goiano, na **Serra dos Caiapós** (`700 m` a `1.100 m` de altitude), berço de nascentes importantes como o **Rio Araguaia**, **Rio Verde**, **Rio Formoso** e o **Córrego Moita Redonda** (hoje **Córrego Mineiros**).
- **Meados de 1873 — Os Pioneiros:** A região era sertão de Cerrado praticamente desabitado. As primeiras famílias a fixar residência foram os **Carrijo de Rezende** e outras famílias vindas do **Triângulo Mineiro (Minas Gerais)**, desbravando o oeste em busca de ouro e diamantes (movimento também marcado pelo imaginário da região retratada no romance *Inocência*, de Visconde de Taunay).
- **A Descoberta dos Diamantes (O "Brilhante" Real):** Pouco depois da chegada, descobriram ricas jazidas de **diamantes** às margens do **Rio Verde**, a cerca de **6 km** da atual cidade. A notícia atraiu garimpeiros e famílias de toda parte, originando o povoado chamado **"Mineiros"** — em homenagem à origem dos primeiros desbravadores — próximo à **Vila do Cedro** e ao **Córrego Moita Redonda**.
- **Fé & Raízes:** Com o crescimento do arraial, ergueu-se a primeira capela, que deu origem à **Igreja Matriz do Divino Espírito Santo**, coração simbólico da cidade.
- **Marcos Administrativos Oficiais:**
  - **24 de maio de 1905 (Lei Estadual nº 257):** Criação/elevação oficial (desmembrada de Jataí, instalada em **25 de agosto de 1905**; também registrada localmente como consolidação do povoado/vila).
  - **31 de outubro de 1938:** Emancipação política definitiva celebrada todos os anos como o **aniversário oficial do Município de Mineiros**.
- **Mineiros Hoje & Espelho Poético de *Brilhante*:** Hoje com mais de **70 mil habitantes**, referência no agronegócio, saúde e educação, guardiã da Comunidade quilombola do **Cedro**, do **Morro da Pedra Aparada**, de mais de **100 cachoeiras** e da maior área do **Parque Nacional das Emas** — onde, ao anoitecer na estação chuvosa, os famosos **cupinzeiros bioluminescentes** acendem o Cerrado como milhares de pequenas estrelas vivas *(espelho visual perfeito do epílogo luminoso de Brilhante)*.

---

## 3. Direção de Tempo e Espaço (`shot-director`)

### Os 3 Relógios
- **Story Time (Tempo da História):** ~150 anos (`1873` → `1905` → `1938` → `Hoje`).
- **Screen Time (Tempo de Tela):** `02:40` (`160 s` — 12 planos fechados + cartela final).
- **Rhythm (Grade Musical):** `80 BPM` (`1 beat = 0,75 s`, `1 compasso 4/4 = 3,0 s`). Todos os cortes e transições caem em compassos exatos ou meios-compassos (`12 s`, `15 s`, `12 s`, `12 s`, `15 s`, `9 s`, `15 s`, `15 s`, `12 s`, `15 s`, `18 s`, `10 s`).

### Regras Espaciais Fixas
- **Direção de Tela (Regra dos 180°):** A jornada dos pioneiros e a passagem do tempo sempre avançam da **esquerda para a direita** (de Minas Gerais rumo ao Sudoeste Goiano).
- **Escala com Régua:** Todo plano aberto inclui referência humana ou natural reconhecível (caravana pequena diante da Serra dos Caiapós; garimpeiro ajoelhado diante do leito do Rio Verde; silhueta da Matriz diante do casario).
- **Profundidade em 3 Camadas:** Todos os planos 3D são montados com **Primeiro Plano** (capim dourado do Cerrado, folhas, pedras, moldura de janela), **Plano Médio** (caravana, pioneiro, diamante, igreja, cidade) e **Fundo** (Serra dos Caiapós, Pedra Aparada, céu gradiente aquarelado).
- **Frame 0 = Pôster:** O vídeo nunca abre no preto — inicia direto no amanhecer pastel da Serra dos Caiapós com o título cursivo luminoso.

---

## 4. Roteiro Completo de Narração (PT-BR)

*Ritmo calibrado para ~125 palavras/minuto (voz masculina ou feminina acolhedora, tom documental-poético, pausas naturais de 1–2 s entre blocos para a música respirar).*

| Bloco | Timecode | Narração (PT-BR) | Intenção Sonora |
|---|---|---|---|
| **N1 — Abertura** | `00:02–00:11` | *"Antes das avenidas, das praças e das luzes acesas… havia apenas o silêncio dourado do Cerrado goiano."* | Violão suave entrando; vento leve no capim. |
| **N2 — A Travessia (1873)** | `00:13–00:26` | *"Em meados de 1873, no alto da Serra dos Caiapós, onde brotam as nascentes que alimentam o Brasil, famílias inteiras partiram do Triângulo Mineiro rumo ao desconhecido."* | Passos de carro de boi, estalo suave de madeira. |
| **N3 — Os Pioneiros** | `00:28–00:39` | *"Entre os primeiros a cruzar o sertão estavam os Carrijo de Rezende — carregando coragem, fé… e o sonho antigo de encontrar ouro e pedras preciosas no Sudoeste de Goiás."* | Pads de cordas sobem sutilmente; som de lampião. |
| **N4 — O Acampamento** | `00:41–00:51` | *"As noites eram frias e distantes de tudo. Em volta do fogo, cada família guardava a mesma pergunta: valeria a pena ficar nesta terra?"* | Crepitar baixo da fogueira; violão dedilhado íntimo. |
| **N5 — O Brilho no Rio Verde** | `00:53–01:06` | *"A resposta veio às margens do Rio Verde, a apenas seis quilômetros de onde hoje pulsa a cidade… quando uma pequena pedra captou a luz na água."* | Som de água corrente → **corte para quase silêncio** antes do brilho. |
| **N6 — O Clímax Luminoso** | `01:07–01:14` | *"Eram diamantes. Um brilho puro no coração do Cerrado… que mudou para sempre o destino daquele lugar."* | **Sino cristalino + clarão branco-dourado**; cordas florescem. |
| **N7 — Nasce o Povoado** | `01:17–01:30` | *"A notícia correu longe. Aventureiros e novas famílias chegaram perto do Córrego Moita Redonda e da Vila do Cedro — e chamaram aquele lugar simplesmente de… Mineiros."* | Música abre em tom maior (verde-sálvia); sons sutis de construção. |
| **N8 — A Fé & 1905** | `01:32–01:45` | *"Ali, a fé ergueu a primeira capela — hoje a Igreja Matriz do Divino Espírito Santo. E em 24 de maio de 1905, pela Lei 257, o povoado ganhou força própria e se desmembrou de Jataí."* | Sino suave de igreja; calor de vitrais acesos. |
| **N9 — 31 de Outubro de 1938** | `01:47–01:58` | *"Até que, em 31 de outubro de 1938, veio a emancipação definitiva que a cidade celebra até hoje: nascia oficialmente o município de Mineiros."* | Crescendo emocional pleno da trilha acústica. |
| **N10 — Terra de Águas e Luz** | `02:00–02:14` | *"Os diamantes abriram o caminho, mas a verdadeira riqueza sempre esteve viva ao redor: na Pedra Aparada, nas mais de cem cachoeiras, na força do campo e no povo mineirense."* | Voo amplo em golden hour; som distante de cachoeira. |
| **N11 — Emas Bioluminescente** | `02:16–02:29` | *"E quando a noite cai sobre o Parque Nacional das Emas, até a própria terra acende em milhares de pontos de luz — lembrando que algumas histórias nascem para brilhar."* | Clímax mágico silencioso com cintilações suaves (*sparkles*). |
| **N12 — Fechamento** | `02:31–02:38` | *(Sem narração — apenas acorde final do violão + cartela poética na tela)* | Acorde final ressoando em *fade-out* limpo. |

---

## 5. Shot List Técnica de 6 Camadas (`shot-director`)

| # | In (tc) | Beat / Purpose | Size · Angle · Lens | Subject Action | Move (type, direction, speed) | Start → End Frame | Holds | Sound / Cut Cue | Dur |
|---|---|---|---|---|---|---|---|---|---|
| **S01** | `00:00` | Abertura + Título *"Mineiros"* (espelha `00:00` de *Brilhante*) | Extreme Wide → Wide · High angle · 35mm | Bruma dourada corre sobre a Serra dos Caiapós e árvores tortuosas do Cerrado; título cursivo branco **"Mineiros"** se escreve no céu com estrelinhas. | **Crane down + pan right**, lento e contínuo | Topo das nuvens pastel → vale do Cerrado aberto com linha do horizonte à direita | Escala: um ipê-amarelo isolado e aves ao fundo; sem zoom digital | Violão entra no beat 1 (`00:00`); título assenta em `00:08` | `12 s` |
| **S02** | `00:12` | Travessia dos pioneiros (1873) — jornada de MG → GO | Medium Wide · Eye level · 35mm | Silhuetas estilizadas das famílias **Carrijo de Rezende** e carro de boi avançam da **esquerda para a direita** no crepúsculo roxo-magenta, segurando lampiões dourados. | **Truck right (lateral tracking)** acompanhando o carro de boi em distância constante | Caravana entrando pelo terço esquerdo → cruza o primeiro feixe de luz do pôr do sol | Direção fixa L→R; capim em primeiro plano dando paralaxe real | Narração N2; passos e rangido suave de madeira | `15 s` |
| **S03** | `00:27` | Sonho e motivação (espelha ícones flutuantes de *Brilhante*) | Medium Close-Up · Eye level · 50mm, shallow DoF | Pioneiro estilizado olha para o horizonte oeste; ao redor de sua silhueta flutuam ícones desenhados a giz branco (bússola, livro *Inocência*, picareta, cristal). | **Slow push in**, muito suave | Plano médio peito → close nos olhos iluminados pelo lampião | Fundo desfocado em bokeh lavanda; ícones orbitam devagar sem poluir o rosto | Narração N3; entrada suave das cordas | `12 s` |
| **S04** | `00:39` | Fogueira noturna — dúvida e resistência (espelha cena da mesa) | Medium · Straight-on eye level · 50mm | Família reunida ao redor da fogueira sob céu índigo noturno; luz quente alaranjada recorta os rostos em *cel-shading* contra sombras frias violetas. | **Static** (câmera imóvel; apenas chamas e faíscas sobem) | Quadro simétrico equilibrado mantido do início ao fim | Enquadramento travado; peso emocional na quietude da noite | Narração N4; crepitar baixo de lenha | `12 s` |
| **S05** | `00:51` | Descoberta no Rio Verde (6 km da cidade) | Medium → Extreme Close-Up · Low angle → Overhead · 85mm | Mão com bateia mergulha no raso do **Rio Verde**; água cristalina escorre revelando um **diamante bruto** que capta a luz da lanterna. | **Rack focus** da superfície da água para o diamante no fundo da bateia + leve push | Bateia borrada em 1º plano → diamante nítido cintilando no centro | Reflexos calmos; **1,5 s de pausa dramática** antes do clarão | Água corrente cai para quase silêncio em `01:03` | `15 s` |
| **S06** | `01:06` | Clímax luminoso & transição (espelha flash `01:46` de *Brilhante*) | Extreme Close-Up → White-Out · 85mm | Facetas do diamante disparam raios prismáticos dourados e ciano que preenchem toda a tela num flash quente e suave (sem estrobo). | **Slow zoom-in óptico** no núcleo de luz até branco-dourado | Diamante central → tela inteira em brilho branco-creme quente | Brilho suave crescente (nunca piscante); transição direta para S07 | Sino cristalino + florescimento das cordas em `01:08` | `9 s` |
| **S07** | `01:15` | Nascimento do povoado (*Córrego Moita Redonda / Vila do Cedro*) | Wide · Elevated 3/4 · 35mm | Do branco-dourado surge um vale minimalista **verde-sálvia** (*sage green*) cortado pelo córrego; casinhas de adobe e telha colonial brotam em *time-lapse* suave da esq. → dir. | **Slow pan right + leve pull-out** | Margem do córrego com 2 casas → pequeno arraial vivo com fumaça nas chaminés | Escala: moradores minúsculos caminhando pelas ruas; data cursiva **"1873"** discreta | Narração N7; trilha em tom maior alegre | `15 s` |
| **S08** | `01:30` | A Capela → Matriz do Divino Espírito Santo & Marco `1905` | Medium Wide · Low angle · 35mm | A capela simples se transforma suavemente na silhueta neogótica estilizada da **Igreja Matriz do Divino Espírito Santo**; vitrais acendem em âmbar quente; selo cursivo **"24 de Maio de 1905 — Lei nº 257"**. | **Pedestal up + leve tilt up** revelando a torre contra o céu crepuscular | Base da praça e degraus → torre e cruz dourada emolduradas por estrelas | Base da praça firme; luz quente saindo pelos arcos da igreja | Narração N8; toque distante de sino | `15 s` |
| **S09** | `01:45` | Emancipação definitiva (`31 de Outubro de 1938`) | Wide · Overhead-to-3/4 · 35mm | Traçado urbano de Mineiros se ilumina quarteirão por quarteirão como filamentos dourados se conectando; tipografia elegante **"31 de Outubro de 1938 — Emancipação"** surge em arco suave. | **Quarter orbit (30°) lento** ao redor da Praça da Matriz | Vista 3/4 sudoeste → vista 3/4 sudeste revelando a cidade crescendo | Praça central ancorada no eixo; ritmo constante sem aceleração brusca | Narração N9; crescendo musical pleno | `12 s` |
| **S10** | `01:57` | Mineiros Hoje — Natureza & Riqueza | Extreme Wide · Aerial crane · 28mm | Voo em *golden hour* sobre o **Morro da Pedra Aparada**, uma cachoeira em aquarela cintilante e lavouras douradas sob céu pêssego e violeta. | **Crane forward + leve rise** sobre a crista do morro | Cachoeira em 1º plano → horizonte vasto do Sudoeste Goiano | Escala: bandos de aves cruzando o vale; luz solar baixa dourando as bordas | Narração N10; som sutil de água e brisa | `15 s` |
| **S11** | `02:12` | Final Mágico — Cupinzeiros Bioluminescentes (Parque Nacional das Emas) | Wide → Medium Wide · Low eye level · 35mm | O pôr do sol escurece para azul-índigo; centenas de **cupinzeiros do Parque Nacional das Emas** acendem em luz verde-esmeralda, dourada e estrelinhas bokeh que sobem ao céu (espelho exato do final de *Brilhante*). | **Slow pull-out + tilt up** para o céu estrelado | Cupinzeiros brilhando no campo → céu inteiro refletindo luzes coloridas de bokeh | Campo escuro em primeiro plano; luzes respirando em ritmo calmo (sem flash) | Narração N11; violão solo e sinos suaves | `18 s` |
| **S12** | `02:30` | Cartela Poética Final & Créditos | Static Graphic · Centered | Fade suave para preto profundo; tipografia branca limpa centrada: **"De um brilho no rio, nasceu uma cidade inteira."** seguido de *"Mineiros — Goiás · Desde 1873"*. | **Static** | Texto aparece em fade `1,5 s`, segura `5,5 s`, fade-out `3 s` | Sem movimento; respiro emocional completo | Acorde final do violão morrendo em silêncio (`02:40`) | `10 s` |

---

## 6. Especificação Técnica para a Fase 3 (Three.js + Híbrido)

### 6.1 Arquitetura da Cena 3D (`threejs-fundamentals`, `threejs-materials`, `threejs-shaders`, `threejs-postprocessing`)
- **Renderer:** `THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })`, `1920×1080`, `ACESFilmicToneMapping`, `SRGBColorSpace`.
- **Cel-Shading Storybook (`MeshToonMaterial`):**
  - `gradientMap` de 4 tons (`NearestFilter`, `generateMipmaps = false`) gerando sombras limpas de animação 2D/3D.
  - **Contorno Nanquim (*Inverted-Hull Outline*):** malha duplicada com `side: THREE.BackSide`, shader simples deslocando vértices pela normal em `#2A2438` (roxo-carvão) para reproduzir o traço desenhado de *Brilhante*.
  - **Textura Aquarelada Procedural:** `<canvas>` 2D gerado em runtime com ruído de papel frio + pinceladas pastel suaves aplicado como `map` / overlay CSS (`mix-blend-mode: multiply; opacity: 0.10`).
- **Céu & Atmosfera:** Sky dome com shader GLSL interpolando gradientes por cena (amanhecer pastel → crepúsculo magenta/roxo → noite índigo → vale verde-sálvia → golden hour → noite estrelada Emas).
- **Post-Processing (`EffectComposer`):**
  1. `RenderPass`
  2. `UnrealBloomPass` (`strength: 0.45–0.85` animado por cena — dá o glow de *Brilhante* nos lampiões, diamante, vitrais e cupinzeiros)
  3. `OutputPass` (conversão sRGB + tone mapping)
- **Timeline Determinística (`window.__renderAt(t)`):**
  - Toda posição de câmera, luz, partícula (semente fixa), ícones SVG/Canvas 2D e textos cursivos são funções puras do tempo `t ∈ [0, 160]` em segundos.
  - Isso permite tanto **preview interativo em tempo real** no navegador quanto **captura determinística frame a frame (24 fps)** via Playwright (`webapp-testing`) + montagem final com `ffmpeg` + trilha + narração PT-BR!

### 6.2 Paleta de Cores Oficial (Hex)

| Ato / Clima | Céu / Fundo | Meio-Tom / Terreno | Destaque Luminoso (*Brilho*) | Traço / Sombra |
|---|---|---|---|---|
| **Ato 1 — Amanhecer & Travessia** | `#4C3B6E` → `#B56576` → `#F4C095` | `#6D597A` / `#C99E7A` | `#FFD166` (lampiões / sol) | `#2A2438` |
| **Ato 2 — Noite & Rio Verde** | `#1B1B3A` → `#372B5E` | `#2E3A59` / `#4A6FA5` | `#FFBE55` (fogo) + `#8AF3FF` (diamante) | `#141226` |
| **Ato 3 — Povoado, Matriz & 1938** | `#D8E2DC` → `#F7E1C6` | `#88A98E` (sage green) / `#D4A373` | `#FFF3B0` (vitrais / ruas acesas) | `#3B3447` |
| **Ato 4 — Golden Hour & Emas** | `#241B4B` → `#9D5C63` → `#F2B880` | `#3A5A40` / `#7F5539` | `#52FFB8` (cupinzeiros) + `#FFD166` + `#FF8FAB` | `#19152E` |

### 6.3 Pipeline de Áudio & Narração (Fases 3–5)
1. **Voz PT-BR:** Gerar a narração em blocos sincronizados (`N1`–`N11`) usando Gemini TTS (`gemini-2.5-flash-preview-tts` / `gemini-3.8-flash-tts`, já disponível na sua chave `GEMINI_API_KEY`!) ou voz gravada pelo usuário.
2. **Trilha & SFX:** Trilha acústica dedilhada (`80 BPM`) com *sidechain ducking* automático (`-10 dB` sob a narração via `ffmpeg sidechaincompress`) + SFX pontuais (vento, carro de boi, fogueira, água, sino cristalino do diamante, sino da Matriz).
3. **Auditoria Fase 4 (`webapp-testing` + `watch`):** Captura de keyframes dos 12 planos no Chromium headless → inspeção de composição, legibilidade tipográfica, contraste e zero artefatos WebGL → render final `1920×1080` `24 fps` `H.264 + AAC`.

---

## 7. Checklist de Prontidão para a Fase 3

- [x] Engenharia reversa completa da referência (*Brilhante*, 2021) via `watch` (`gemini-3.5-flash-lite`)
- [x] Fatos históricos verificados no IBGE e fontes regionais de Mineiros (GO)
- [x] Roteiro de narração PT-BR cronometrado (`N1`–`N12`)
- [x] Shot list cinematográfica de 6 camadas (`S01`–`S12`) seguindo `shot-director`
- [x] Arquitetura Three.js cel-shaded + paleta + timeline determinística especificada
- [ ] **Próximo Passo (Fase 3):** Prototipar a cena interativa Three.js (com todos os 12 atos/planos navegáveis, shader toon+nanquim+aquarela, ícones flutuantes, narração PT-BR e player de timeline) e validar visualmente com `webapp-testing`!
